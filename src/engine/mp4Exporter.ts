import { ArrayBufferTarget, Muxer } from 'mp4-muxer';
import {
  AudioConfig,
  ColorPalette,
  ExportOptions,
  ExportProgress,
  ExportResult,
  NoteEvent,
  ParamValues,
  StorySettings,
} from '../types/studio';
import { renderOfflineAudioBuffer } from './audioSynth';
import { CompiledDrawFn, deterministicRand, executeFrame, resetStateBag } from './runner';
import { renderStoryFrame } from './storyRenderer';

export function getExportDimensions(resolution: ExportOptions['resolution']): { width: number; height: number } {
  if (resolution === '1080p') return { width: 1080, height: 1920 };
  return { width: 720, height: 1280 };
}

export function canUseWebCodecsMp4(): boolean {
  return typeof VideoEncoder !== 'undefined' && typeof VideoFrame !== 'undefined';
}

async function pickSupportedVideoCodec(width: number, height: number, fps: number, bitrate: number): Promise<string | null> {
  if (typeof VideoEncoder === 'undefined') return null;
  const candidates = [
    'avc1.640033',
    'avc1.64002a',
    'avc1.4d002a',
    'avc1.4d0028',
    'avc1.420028',
    'avc1.42001f',
  ];
  for (const codec of candidates) {
    try {
      const support = await VideoEncoder.isConfigSupported({
        codec,
        width,
        height,
        bitrate,
        framerate: fps,
      });
      if (support.supported) return codec;
    } catch {
      // try next
    }
  }
  return null;
}

async function pickSupportedAudioCodec(sampleRate = 48000, numberOfChannels = 2): Promise<boolean> {
  if (typeof AudioEncoder === 'undefined' || typeof AudioData === 'undefined') return false;
  try {
    const support = await AudioEncoder.isConfigSupported({
      codec: 'mp4a.40.2',
      sampleRate,
      numberOfChannels,
      bitrate: 128_000,
    });
    return Boolean(support.supported);
  } catch {
    return false;
  }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function estimateFileSizeMb(options: ExportOptions): number {
  const { width } = getExportDimensions(options.resolution);
  const baseMbps =
    width >= 1080
      ? options.quality === 'alta'
        ? options.fps === 60
          ? 12
          : 8
        : options.fps === 60
        ? 7
        : 4.8
      : options.quality === 'alta'
      ? options.fps === 60
        ? 6
        : 4
      : options.fps === 60
      ? 3.6
      : 2.6;
  const audioMbps = options.includeAudio ? 0.13 : 0;
  return ((baseMbps + audioMbps) * options.duration) / 8;
}

interface ExportJobInput {
  mode: 'story' | 'visual';
  story?: StorySettings | null;
  drawFn: CompiledDrawFn | null;
  params: ParamValues;
  palette: ColorPalette;
  audioConfig: AudioConfig;
  voiceoverBuffer?: AudioBuffer | null;
  options: ExportOptions;
  signal: AbortSignal;
  onProgress: (p: ExportProgress) => void;
}

export async function exportAnimationToMp4(job: ExportJobInput): Promise<ExportResult> {
  const { mode, story, drawFn, params, palette, audioConfig, voiceoverBuffer, options, signal, onProgress } = job;
  const { width, height } = getExportDimensions(options.resolution);
  const totalFrames = Math.max(1, Math.round(options.duration * options.fps));
  const bitrate =
    width >= 1080
      ? options.quality === 'alta'
        ? options.fps === 60
          ? 12_000_000
          : 8_000_000
        : options.fps === 60
        ? 7_000_000
        : 5_000_000
      : options.quality === 'alta'
      ? options.fps === 60
        ? 6_000_000
        : 4_000_000
      : options.fps === 60
      ? 3_600_000
      : 2_600_000;

  const startTime = performance.now();
  const codec = await pickSupportedVideoCodec(width, height, options.fps, bitrate);

  if (!codec) {
    return exportWithMediaRecorderFallback(job, width, height, totalFrames, bitrate, startTime);
  }

  const wantsAudio =
    options.includeAudio &&
    (Boolean(voiceoverBuffer) || (audioConfig.enabled && audioConfig.volume > 0.01));
  const canEncodeAudio = wantsAudio ? await pickSupportedAudioCodec(48000, 2) : false;

  onProgress({
    phase: 'preparing',
    percent: 2,
    currentFrame: 0,
    totalFrames,
    message: canEncodeAudio
      ? voiceoverBuffer
        ? 'Preparando MP4 con voz en off y efectos…'
        : 'Preparando codificador MP4 con audio AAC…'
      : 'Preparando codificador MP4 H.264…',
    formatLabel: 'MP4 (H.264)',
    elapsedSec: 0,
    etaSec: 0,
  });

  const target = new ArrayBufferTarget();
  const muxer = new Muxer({
    target,
    video: { codec: 'avc', width, height },
    audio: canEncodeAudio
      ? { codec: 'aac', numberOfChannels: 2, sampleRate: 48000 }
      : undefined,
    fastStart: 'in-memory',
  });

  let encodeError: Error | null = null;

  const videoEncoder = new VideoEncoder({
    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
    error: (err) => {
      encodeError = err instanceof Error ? err : new Error(String(err));
    },
  });

  videoEncoder.configure({
    codec,
    width,
    height,
    bitrate,
    framerate: options.fps,
    latencyMode: 'quality',
  });

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('No se pudo crear el lienzo de exportación.');

  const state: Record<string, any> = {};
  resetStateBag(state);
  const noteEvents: NoteEvent[] = [];
  const dt = 1 / options.fps;
  const frameDurationUs = Math.round(1_000_000 / options.fps);

  const reportFrameProgress = (frameIdx: number) => {
    const elapsedSec = (performance.now() - startTime) / 1000;
    const rate = frameIdx > 0 ? elapsedSec / frameIdx : 0.02;
    const etaSec = Math.max(0, rate * (totalFrames - frameIdx));
    const maxPct = canEncodeAudio ? 82 : 95;
    onProgress({
      phase: 'rendering',
      percent: Math.min(maxPct, Math.round((frameIdx / totalFrames) * maxPct)),
      currentFrame: frameIdx,
      totalFrames,
      message: `Renderizando cuadro ${frameIdx} de ${totalFrames}…`,
      formatLabel: 'MP4 (H.264)',
      elapsedSec,
      etaSec,
    });
  };

  for (let i = 0; i < totalFrames; i++) {
    if (signal.aborted) {
      try {
        videoEncoder.close();
      } catch {
        // ignore
      }
      throw new Error('Exportación cancelada.');
    }
    if (encodeError) throw encodeError;

    const t = i * dt;

    if (mode === 'story' && story) {
      renderStoryFrame(
        ctx,
        width,
        height,
        t,
        story,
        palette,
        state,
        (noteIndex, velocity = 0.6, noteDur = 0.25, kind = 'note') => {
          if (canEncodeAudio) {
            noteEvents.push({ time: t, noteIndex, velocity, duration: noteDur, kind });
          }
        }
      );
    } else if (drawFn) {
      const runtimeErr = executeFrame(drawFn, ctx, {
        w: width,
        h: height,
        t,
        dt,
        frame: i,
        duration: options.duration,
        progress: totalFrames > 1 ? i / (totalFrames - 1) : 1,
        params,
        palette,
        state,
        rand: deterministicRand,
        playNote: (noteIndex, velocity = 0.7, noteDur = 0.36, kind = 'note') => {
          if (canEncodeAudio) {
            noteEvents.push({ time: t, noteIndex, velocity, duration: noteDur, kind });
          }
        },
      });
      if (runtimeErr) {
        try {
          videoEncoder.close();
        } catch {
          // ignore
        }
        throw new Error(`Error en la animación (cuadro ${i}): ${runtimeErr}`);
      }
    }

    const timestampUs = Math.round(i * frameDurationUs);
    const frame = new VideoFrame(canvas, {
      timestamp: timestampUs,
      duration: frameDurationUs,
    });
    videoEncoder.encode(frame, { keyFrame: i % options.fps === 0 });
    frame.close();

    if (videoEncoder.encodeQueueSize > 8) {
      await new Promise<void>((resolve) => {
        const check = () => {
          if (videoEncoder.encodeQueueSize <= 4 || signal.aborted) resolve();
          else setTimeout(check, 6);
        };
        check();
      });
    } else if (i % 4 === 0) {
      await new Promise((r) => setTimeout(r, 0));
    }

    if (i % 2 === 0 || i === totalFrames - 1) {
      reportFrameProgress(i + 1);
    }
  }

  onProgress({
    phase: 'encoding',
    percent: canEncodeAudio ? 84 : 96,
    currentFrame: totalFrames,
    totalFrames,
    message: 'Finalizando flujo de video H.264…',
    formatLabel: 'MP4 (H.264)',
    elapsedSec: (performance.now() - startTime) / 1000,
    etaSec: 1,
  });

  await videoEncoder.flush();
  videoEncoder.close();

  if (encodeError) throw encodeError;

  let audioIncluded = false;
  if (canEncodeAudio && !signal.aborted) {
    onProgress({
      phase: 'audio',
      percent: 88,
      currentFrame: totalFrames,
      totalFrames,
      message: voiceoverBuffer
        ? 'Mezclando voz en off y efectos en AAC…'
        : 'Sintetizando e integrando pista de audio AAC…',
      formatLabel: 'MP4 (H.264)',
      elapsedSec: (performance.now() - startTime) / 1000,
      etaSec: 1,
    });

    try {
      const audioBuffer = await renderOfflineAudioBuffer(
        noteEvents,
        options.duration,
        audioConfig,
        48000,
        voiceoverBuffer
      );
      const audioEncoder = new AudioEncoder({
        output: (chunk, meta) => muxer.addAudioChunk(chunk, meta),
        error: (err) => console.warn('AudioEncoder error:', err),
      });

      audioEncoder.configure({
        codec: 'mp4a.40.2',
        sampleRate: audioBuffer.sampleRate,
        numberOfChannels: 2,
        bitrate: 128_000,
      });

      const left = audioBuffer.getChannelData(0);
      const right = audioBuffer.numberOfChannels > 1 ? audioBuffer.getChannelData(1) : left;
      const chunkSize = 1024;
      const totalSamples = audioBuffer.length;

      for (let offset = 0; offset < totalSamples; offset += chunkSize) {
        if (signal.aborted) break;
        const frames = Math.min(chunkSize, totalSamples - offset);
        const planar = new Float32Array(frames * 2);
        planar.set(left.subarray(offset, offset + frames), 0);
        planar.set(right.subarray(offset, offset + frames), frames);

        const audioData = new AudioData({
          format: 'f32-planar',
          sampleRate: audioBuffer.sampleRate,
          numberOfFrames: frames,
          numberOfChannels: 2,
          timestamp: Math.round((offset / audioBuffer.sampleRate) * 1_000_000),
          data: planar,
        });
        audioEncoder.encode(audioData);
        audioData.close();
      }

      await audioEncoder.flush();
      audioEncoder.close();
      audioIncluded = true;
    } catch (err) {
      console.warn('Audio mux skipped:', err);
    }
  }

  muxer.finalize();
  const buffer = target.buffer;
  const blob = new Blob([buffer], { type: 'video/mp4' });
  const safeName =
    options.filename.replace(/[^a-zA-Z0-9_-]+/g, '_').replace(/^_+|_+$/g, '') || 'trazo9_short';
  const filename = `${safeName}_${width}x${height}_${options.fps}fps.mp4`;
  const url = URL.createObjectURL(blob);

  onProgress({
    phase: 'done',
    percent: 100,
    currentFrame: totalFrames,
    totalFrames,
    message: 'Video MP4 listo para subir a YouTube Shorts.',
    formatLabel: 'MP4 (H.264)',
    elapsedSec: (performance.now() - startTime) / 1000,
    etaSec: 0,
  });

  return {
    blob,
    url,
    filename,
    mimeType: 'video/mp4',
    extension: 'mp4',
    hasAudio: audioIncluded,
    sizeBytes: blob.size,
    width,
    height,
    fps: options.fps,
    duration: options.duration,
  };
}

async function exportWithMediaRecorderFallback(
  job: ExportJobInput,
  width: number,
  height: number,
  totalFrames: number,
  bitrate: number,
  startTime: number
): Promise<ExportResult> {
  const { mode, story, drawFn, params, palette, options, signal, onProgress } = job;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('No se pudo inicializar el lienzo.');

  const mimeCandidates = ['video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
  const mimeType =
    mimeCandidates.find((m) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(m)) ||
    'video/webm';
  const extension: 'mp4' | 'webm' = mimeType.includes('mp4') ? 'mp4' : 'webm';
  const formatLabel = extension === 'mp4' ? 'MP4 (MediaRecorder)' : 'WebM';

  const stream = canvas.captureStream(options.fps);
  const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: bitrate });
  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  const donePromise = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
    recorder.onerror = () => reject(new Error('Error durante la grabación.'));
  });

  recorder.start(150);

  const state: Record<string, any> = {};
  resetStateBag(state);
  const dt = 1 / options.fps;
  let lastT = 0;
  let frameCount = 0;

  await new Promise<void>((resolve, reject) => {
    const startPerf = performance.now();
    const tick = () => {
      if (signal.aborted) {
        recorder.stop();
        reject(new Error('Exportación cancelada.'));
        return;
      }
      const elapsed = (performance.now() - startPerf) / 1000;
      const stepDt = Math.min(0.05, Math.max(dt * 0.5, elapsed - lastT));
      lastT = elapsed;

      if (mode === 'story' && story) {
        renderStoryFrame(ctx, width, height, elapsed, story, palette, state);
      } else if (drawFn) {
        executeFrame(drawFn, ctx, {
          w: width,
          h: height,
          t: elapsed,
          dt: stepDt,
          frame: frameCount,
          duration: options.duration,
          progress: Math.min(1, elapsed / options.duration),
          params,
          palette,
          state,
          rand: deterministicRand,
          playNote: () => {},
        });
      }

      frameCount++;
      onProgress({
        phase: 'rendering',
        percent: Math.min(99, Math.round((elapsed / options.duration) * 100)),
        currentFrame: Math.min(totalFrames, Math.round(elapsed * options.fps)),
        totalFrames,
        message: `Grabando en tiempo real (${elapsed.toFixed(1)}s / ${options.duration}s)…`,
        formatLabel,
        elapsedSec: (performance.now() - startTime) / 1000,
        etaSec: Math.max(0, options.duration - elapsed),
      });

      if (elapsed >= options.duration) {
        recorder.stop();
        resolve();
        return;
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });

  const blob = await donePromise;
  const safeName =
    options.filename.replace(/[^a-zA-Z0-9_-]+/g, '_').replace(/^_+|_+$/g, '') || 'trazo9_short';
  const filename = `${safeName}_${width}x${height}.${extension}`;
  const url = URL.createObjectURL(blob);

  onProgress({
    phase: 'done',
    percent: 100,
    currentFrame: totalFrames,
    totalFrames,
    message: `Video ${extension.toUpperCase()} listo para descargar.`,
    formatLabel,
    elapsedSec: (performance.now() - startTime) / 1000,
    etaSec: 0,
  });

  return {
    blob,
    url,
    filename,
    mimeType,
    extension,
    hasAudio: false,
    sizeBytes: blob.size,
    width,
    height,
    fps: options.fps,
    duration: options.duration,
  };
}
