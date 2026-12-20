import { StoryScene } from '../types/studio';
import { extractWaveformPeaks } from './audioSynth';

export interface LocalTrimResult {
  buffer: AudioBuffer;
  blob: Blob;
  objectUrl: string;
  peaks: number[];
  originalDuration: number;
  trimmedDuration: number;
  trimmedSeconds: number;
}

function encodeAudioBufferToWav(buffer: AudioBuffer): Blob {
  const numChannels = Math.min(2, buffer.numberOfChannels);
  const sampleRate = buffer.sampleRate;
  const numFrames = buffer.length;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const dataSize = numFrames * blockAlign;
  const arrayBuffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(arrayBuffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  const channels: Float32Array[] = [];
  for (let c = 0; c < numChannels; c++) {
    channels.push(buffer.getChannelData(c));
  }

  let offset = 44;
  for (let i = 0; i < numFrames; i++) {
    for (let c = 0; c < numChannels; c++) {
      const s = Math.max(-1, Math.min(1, channels[c][i]));
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      offset += 2;
    }
  }

  return new Blob([arrayBuffer], { type: 'audio/wav' });
}

/**
 * Recorta silencios muertos largos en el navegador (0 cuota IA)
 * preservando velocidad natural 1.00× y márgenes respirables de ~50 ms.
 */
export function trimSilenceAndBuildWav(
  input: AudioBuffer,
  options?: { thresholdDb?: number; minSilenceSec?: number; marginSec?: number }
): LocalTrimResult {
  const sampleRate = input.sampleRate;
  const numChannels = Math.min(2, input.numberOfChannels);
  const length = input.length;
  const thresholdAmp = Math.pow(10, (options?.thresholdDb ?? -36) / 20);
  const winSize = Math.max(128, Math.floor(sampleRate * 0.015)); // 15 ms windows
  const minSilenceWindows = Math.max(6, Math.round((options?.minSilenceSec ?? 0.24) / 0.015));
  const marginSamples = Math.floor(sampleRate * (options?.marginSec ?? 0.055));
  const fadeSamples = Math.floor(sampleRate * 0.004); // 4 ms anti-click micro-fade

  // Compute RMS loudness across mono sum
  const numWins = Math.ceil(length / winSize);
  const isSilent = new Uint8Array(numWins);
  const ch0 = input.getChannelData(0);
  const ch1 = numChannels > 1 ? input.getChannelData(1) : null;

  for (let w = 0; w < numWins; w++) {
    const start = w * winSize;
    const end = Math.min(length, start + winSize);
    let sumSq = 0;
    for (let i = start; i < end; i++) {
      const v = ch1 ? 0.5 * (ch0[i] + ch1[i]) : ch0[i];
      sumSq += v * v;
    }
    const rms = Math.sqrt(sumSq / Math.max(1, end - start));
    isSilent[w] = rms < thresholdAmp ? 1 : 0;
  }

  // Keep voiced spans plus margins; shorten long silent runs
  const keepSpans: [number, number][] = [];
  let inSilentRun = false;
  let silentStartWin = 0;
  let cursorSample = 0;

  for (let w = 0; w < numWins; w++) {
    if (isSilent[w] && !inSilentRun) {
      inSilentRun = true;
      silentStartWin = w;
    } else if (!isSilent[w] && inSilentRun) {
      inSilentRun = false;
      const runLen = w - silentStartWin;
      if (runLen >= minSilenceWindows) {
        const cutStart = Math.min(length, silentStartWin * winSize + marginSamples);
        const cutEnd = Math.max(cutStart, w * winSize - marginSamples);
        if (cutEnd > cutStart) {
          if (cutStart > cursorSample) keepSpans.push([cursorSample, cutStart]);
          cursorSample = cutEnd;
        }
      }
    }
  }

  // Trim trailing silence
  if (inSilentRun) {
    const runLen = numWins - silentStartWin;
    if (runLen >= minSilenceWindows) {
      const cutStart = Math.min(length, silentStartWin * winSize + marginSamples);
      if (cutStart > cursorSample) keepSpans.push([cursorSample, cutStart]);
      cursorSample = length;
    }
  }
  if (cursorSample < length) {
    keepSpans.push([cursorSample, length]);
  }

  // Guard: if trimming removed everything or almost nothing (<0.25 s), keep original buffer
  const totalOut = keepSpans.reduce((acc, [a, b]) => acc + (b - a), 0);
  const removedSec = (length - totalOut) / sampleRate;
  if (keepSpans.length === 0 || totalOut < sampleRate * 0.5 || removedSec < 0.25) {
    const blob = encodeAudioBufferToWav(input);
    return {
      buffer: input,
      blob,
      objectUrl: URL.createObjectURL(blob),
      peaks: extractWaveformPeaks(input, 140),
      originalDuration: input.duration,
      trimmedDuration: input.duration,
      trimmedSeconds: 0,
    };
  }

  // Create trimmed AudioBuffer with 4 ms micro-fades
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const tmpCtx = new AudioCtx();
  const outBuffer = tmpCtx.createBuffer(numChannels, totalOut, sampleRate);
  tmpCtx.close().catch(() => {});

  for (let c = 0; c < numChannels; c++) {
    const src = input.getChannelData(c);
    const dst = outBuffer.getChannelData(c);
    let dstPos = 0;
    for (const [sA, sB] of keepSpans) {
      const spanLen = sB - sA;
      dst.set(src.subarray(sA, sB), dstPos);
      const fade = Math.min(fadeSamples, Math.floor(spanLen / 4));
      for (let f = 0; f < fade; f++) {
        const g = f / Math.max(1, fade);
        dst[dstPos + f] *= g;
        dst[dstPos + spanLen - 1 - f] *= g;
      }
      dstPos += spanLen;
    }
  }

  const blob = encodeAudioBufferToWav(outBuffer);
  return {
    buffer: outBuffer,
    blob,
    objectUrl: URL.createObjectURL(blob),
    peaks: extractWaveformPeaks(outBuffer, 140),
    originalDuration: input.duration,
    trimmedDuration: outBuffer.duration,
    trimmedSeconds: Math.max(0, Math.round(removedSec * 100) / 100),
  };
}

function estimateWordSyllableWeight(word: string): number {
  const clean = word.toLowerCase().replace(/[^a-záéíóúüñ0-9]/g, '');
  if (!clean) return 1;
  const vowels = clean.match(/[aeiouáéíóúü]+/g);
  const syl = vowels ? vowels.length : 1;
  const punctBonus = /[.,;:!?¿¡]/.test(word) ? 0.55 : 0;
  return Math.max(0.8, syl * 0.85 + clean.length * 0.12 + punctBonus);
}

/**
 * Alinea la duración de cada escena y calcula wordTimings locales exactos
 * ponderados por sílabas y ajustados al envelope de voz (0 cuota IA).
 */
export function alignScenesToAudioBuffer(
  scenes: StoryScene[],
  audioBuffer: AudioBuffer
): StoryScene[] {
  if (scenes.length === 0) return scenes;
  const totalSec = Math.max(1, audioBuffer.duration);

  const wordCounts = scenes.map((sc) => {
    const txt = (sc.narration || sc.headline || '').replace(/\*/g, '').trim();
    const words = txt.split(/\s+/).filter(Boolean);
    return Math.max(1, words.length);
  });
  const totalWords = wordCounts.reduce((a, b) => a + b, 0) || 1;

  // Scale scene durations precisely to totalSec
  const durations = wordCounts.map((wc) =>
    Math.max(1.0, Math.round((wc / totalWords) * totalSec * 100) / 100)
  );
  const sumDurs = durations.reduce((a, b) => a + b, 0);
  const diff = Math.round((totalSec - sumDurs) * 100) / 100;
  durations[durations.length - 1] = Math.max(
    0.8,
    Math.round((durations[durations.length - 1] + diff) * 100) / 100
  );

  // Build local wordTimings inside each scene respecting lead-in/lead-out voice energy
  const ch0 = audioBuffer.getChannelData(0);
  const sr = audioBuffer.sampleRate;
  let cursor = 0;

  return scenes.map((sc, idx) => {
    const dur = durations[idx];
    const startSec = cursor;
    const endSec = Math.min(totalSec, startSec + dur);
    cursor = endSec;

    // Detect slight lead-in silence inside this scene slice
    const sampleStart = Math.floor(startSec * sr);
    const sampleEnd = Math.min(ch0.length, Math.floor(endSec * sr));
    const step = Math.max(64, Math.floor(sr * 0.01));
    let leadIn = 0.04;
    for (let s = sampleStart; s < Math.min(sampleEnd, sampleStart + sr * 0.35); s += step) {
      let peak = 0;
      for (let k = s; k < Math.min(sampleEnd, s + step); k++) {
        const av = Math.abs(ch0[k]);
        if (av > peak) peak = av;
      }
      if (peak > 0.028) {
        leadIn = Math.max(0.02, Math.min(0.22, (s - sampleStart) / sr));
        break;
      }
    }

    const rawText = (sc.narration || sc.headline || '').replace(/\*/g, '').trim();
    const words = rawText.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      return { ...sc, startTime: Math.round(startSec * 100) / 100, duration: dur, wordTimings: [] };
    }

    const weights = words.map(estimateWordSyllableWeight);
    const totalW = weights.reduce((a, b) => a + b, 0) || 1;
    const usableSpan = Math.max(0.4, dur - leadIn - 0.06);
    let localT = leadIn;

    const wordTimings: [number, number][] = words.map((_, wi) => {
      const wDur = (weights[wi] / totalW) * usableSpan;
      const t0 = Math.round(localT * 100) / 100;
      localT += wDur;
      const t1 = Math.round(Math.min(dur - 0.02, localT) * 100) / 100;
      return [t0, Math.max(t0 + 0.05, t1)];
    });

    return {
      ...sc,
      startTime: Math.round(startSec * 100) / 100,
      duration: dur,
      wordTimings,
    };
  });
}
