import { AudioConfig, MusicalScaleId, NoteEvent, SynthTimbreId } from '../types/studio';

export const MUSICAL_SCALES: Record<MusicalScaleId, { label: string; freqs: number[] }> = {
  pentatonica: {
    label: 'Pentatónica (Viral)',
    freqs: [
      261.63, 293.66, 329.63, 392.0, 440.0,
      523.25, 587.33, 659.25, 783.99, 880.0,
      1046.5, 1174.66, 1318.51,
    ],
  },
  mayor: {
    label: 'Mayor brillante',
    freqs: [
      261.63, 293.66, 329.63, 349.23, 392.0, 440.0, 493.88,
      523.25, 587.33, 659.25, 698.46, 783.99, 880.0,
    ],
  },
  menor: {
    label: 'Menor cinematográfica',
    freqs: [
      220.0, 246.94, 261.63, 293.66, 329.63, 349.23, 392.0,
      440.0, 493.88, 523.25, 587.33, 659.25, 698.46,
    ],
  },
  kalimba: {
    label: 'Kalimba cálida',
    freqs: [
      293.66, 329.63, 369.99, 440.0, 493.88,
      587.33, 659.25, 739.99, 880.0, 987.77,
      1174.66,
    ],
  },
  espacial: {
    label: 'Espacial (Lidia)',
    freqs: [
      220.0, 246.94, 277.18, 311.13, 329.63, 369.99, 415.3,
      440.0, 493.88, 554.37, 622.25, 659.25, 739.99,
    ],
  },
};

export const SYNTH_TIMBRES: { id: 'marimba' | 'cristal' | 'pulso' | 'campana'; label: string }[] = [
  { id: 'marimba', label: 'Marimba' },
  { id: 'cristal', label: 'Cristal' },
  { id: 'pulso', label: 'Pulso suave' },
  { id: 'campana', label: 'Campana' },
];

export function getFrequencyForNote(scale: MusicalScaleId, noteIndex: number): number {
  const freqs = MUSICAL_SCALES[scale]?.freqs ?? MUSICAL_SCALES.pentatonica.freqs;
  const safeIndex = Math.abs(Math.floor(noteIndex)) % freqs.length;
  return freqs[safeIndex];
}

function scheduleTone(
  ctx: BaseAudioContext,
  destination: AudioNode,
  freq: number,
  startTime: number,
  velocity: number,
  duration: number,
  timbre: SynthTimbreId,
  masterGain: number
) {
  const clampedVel = Math.max(0.05, Math.min(1, velocity));
  const peak = clampedVel * masterGain * 0.28;
  const dur = Math.max(0.08, Math.min(1.4, duration));

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, startTime);

  const osc = ctx.createOscillator();

  if (timbre === 'marimba') {
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);
    env.gain.exponentialRampToValueAtTime(peak, startTime + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + dur * 0.9);
  } else if (timbre === 'cristal') {
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);
    env.gain.exponentialRampToValueAtTime(peak * 0.85, startTime + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + dur * 1.15);
  } else if (timbre === 'pulso') {
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq * 0.995, startTime);
    osc.frequency.exponentialRampToValueAtTime(freq, startTime + 0.02);
    env.gain.exponentialRampToValueAtTime(peak * 0.8, startTime + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);
  } else {
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);
    env.gain.exponentialRampToValueAtTime(peak * 0.8, startTime + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + dur * 1.35);
  }

  osc.connect(env);
  env.connect(destination);
  osc.start(startTime);
  osc.stop(startTime + dur * 1.4 + 0.05);
}

function scheduleWhoosh(
  ctx: BaseAudioContext,
  destination: AudioNode,
  startTime: number,
  volume: number
) {
  const dur = 0.24;
  const bufSize = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufSize; i++) {
    data[i] = Math.random() * 2 - 1;
  }

  const src = ctx.createBufferSource();
  src.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(320, startTime);
  filter.frequency.exponentialRampToValueAtTime(1600, startTime + dur * 0.55);
  filter.frequency.exponentialRampToValueAtTime(420, startTime + dur);
  filter.Q.value = 1.6;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume * 0.16), startTime + dur * 0.35);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(destination);
  src.start(startTime);
  src.stop(startTime + dur + 0.02);
}

function schedulePop(
  ctx: BaseAudioContext,
  destination: AudioNode,
  startTime: number,
  volume: number
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(360, startTime);
  osc.frequency.exponentialRampToValueAtTime(760, startTime + 0.06);
  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume * 0.18), startTime + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.11);
  osc.connect(gain);
  gain.connect(destination);
  osc.start(startTime);
  osc.stop(startTime + 0.12);
}

function scheduleBeatPulse(
  ctx: BaseAudioContext,
  destination: AudioNode,
  startTime: number,
  volume: number,
  isDownbeat: boolean
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(isDownbeat ? 118 : 88, startTime);
  osc.frequency.exponentialRampToValueAtTime(38, startTime + 0.14);

  const peak = volume * (isDownbeat ? 0.2 : 0.1);
  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), startTime + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.17);

  osc.connect(gain);
  gain.connect(destination);
  osc.start(startTime);
  osc.stop(startTime + 0.19);
}

class LiveAudioEngine {
  private ctx: AudioContext | null = null;
  private lastNoteTime = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock() {
    this.ensureContext();
  }

  public playNote(
    config: AudioConfig,
    noteIndex: number,
    velocity = 0.7,
    duration = 0.34,
    kind: NoteEvent['kind'] = 'note'
  ) {
    if (!config.enabled || config.volume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    if (kind === 'whoosh') {
      if (config.sfxEnabled === false) return;
      scheduleWhoosh(ctx, ctx.destination, now, config.volume);
      return;
    }
    if (kind === 'pop') {
      if (config.sfxEnabled === false) return;
      schedulePop(ctx, ctx.destination, now, config.volume);
      return;
    }

    if (now - this.lastNoteTime < 0.018) return;
    this.lastNoteTime = now;

    const freq = getFrequencyForNote(config.scale, noteIndex);
    scheduleTone(ctx, ctx.destination, freq, now, velocity, duration, config.timbre, config.volume);
  }

  public playBeat(config: AudioConfig, isDownbeat: boolean) {
    if (!config.enabled || !config.subtleBeat || config.volume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    scheduleBeatPulse(ctx, ctx.destination, ctx.currentTime, config.volume, isDownbeat);
  }

  public playPreviewChord(config: AudioConfig) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const vol = Math.max(0.35, config.volume);
    [0, 2, 4, 5].forEach((idx, i) => {
      const freq = getFrequencyForNote(config.scale, idx);
      scheduleTone(ctx, ctx.destination, freq, now + i * 0.09, 0.75, 0.55, config.timbre, vol);
    });
  }

  public async decodeAudioFile(file: File): Promise<AudioBuffer> {
    const ctx = this.ensureContext() ?? new OfflineAudioContext(2, 48000, 48000);
    const arrayBuf = await file.arrayBuffer();
    return ctx.decodeAudioData(arrayBuf);
  }
}

export const liveAudio = new LiveAudioEngine();

/**
 * Extracts normalized waveform peak bars (0.06..1) from an AudioBuffer
 * so the timeline displays the real speech rhythm behind scene cuts.
 */
export function extractWaveformPeaks(buffer: AudioBuffer, bars = 140): number[] {
  const count = Math.max(16, Math.min(260, bars));
  const channels = buffer.numberOfChannels;
  const totalSamples = buffer.length;
  if (totalSamples === 0 || channels === 0) return Array(count).fill(0.1);

  const left = buffer.getChannelData(0);
  const right = channels > 1 ? buffer.getChannelData(1) : null;
  const blockSize = Math.max(1, Math.floor(totalSamples / count));
  const raw: number[] = [];
  let maxPeak = 0.0001;

  for (let i = 0; i < count; i++) {
    const start = i * blockSize;
    const end = Math.min(totalSamples, start + blockSize);
    const step = Math.max(1, Math.floor((end - start) / 64));
    let sumSq = 0;
    let n = 0;
    for (let s = start; s < end; s += step) {
      const sample = right ? (Math.abs(left[s]) + Math.abs(right[s])) * 0.5 : Math.abs(left[s]);
      sumSq += sample * sample;
      n += 1;
    }
    const rms = n > 0 ? Math.sqrt(sumSq / n) : 0;
    raw.push(rms);
    if (rms > maxPeak) maxPeak = rms;
  }

  return raw.map((v) => Math.max(0.08, Math.min(1, Math.pow(v / maxPeak, 0.78))));
}

export async function renderOfflineAudioBuffer(
  events: NoteEvent[],
  duration: number,
  config: AudioConfig,
  sampleRate = 48000,
  voiceoverBuffer?: AudioBuffer | null
): Promise<AudioBuffer> {
  const frameCount = Math.max(1, Math.ceil(duration * sampleRate));
  const offline = new OfflineAudioContext(2, frameCount, sampleRate);

  const limiter = offline.createDynamicsCompressor();
  limiter.threshold.value = -8;
  limiter.knee.value = 12;
  limiter.ratio.value = 6;
  limiter.attack.value = 0.005;
  limiter.release.value = 0.12;
  limiter.connect(offline.destination);

  // Mix uploaded voiceover track cleanly if provided
  if (voiceoverBuffer) {
    const voiceSrc = offline.createBufferSource();
    voiceSrc.buffer = voiceoverBuffer;
    const voiceGain = offline.createGain();
    voiceGain.gain.value = Math.max(0, Math.min(1.5, config.voiceVolume ?? 1));
    voiceSrc.connect(voiceGain);
    voiceGain.connect(limiter);
    voiceSrc.start(0);
  }

  if (config.enabled && config.volume > 0.01) {
    const sorted = [...events].sort((a, b) => a.time - b.time);
    let lastScheduled = -1;
    let simultaneous = 0;

    for (const ev of sorted) {
      if (ev.time < 0 || ev.time >= duration) continue;
      if (ev.kind === 'whoosh') {
        if (config.sfxEnabled !== false) scheduleWhoosh(offline, limiter, ev.time, config.volume);
        continue;
      }
      if (ev.kind === 'pop') {
        if (config.sfxEnabled !== false) schedulePop(offline, limiter, ev.time, config.volume);
        continue;
      }

      if (ev.time - lastScheduled < 0.014) {
        simultaneous += 1;
        if (simultaneous > 2) continue;
      } else {
        simultaneous = 0;
        lastScheduled = ev.time;
      }

      const freq = getFrequencyForNote(config.scale, ev.noteIndex);
      scheduleTone(
        offline,
        limiter,
        freq,
        ev.time,
        ev.velocity ?? 0.7,
        ev.duration ?? 0.36,
        config.timbre,
        voiceoverBuffer ? config.volume * 0.45 : config.volume
      );
    }

    if (config.subtleBeat) {
      const beatInterval = 60 / Math.max(60, Math.min(180, config.bpm || 120));
      let beatIdx = 0;
      for (let t = 0; t < duration; t += beatInterval) {
        scheduleBeatPulse(
          offline,
          limiter,
          t,
          voiceoverBuffer ? config.volume * 0.4 : config.volume,
          beatIdx % 4 === 0
        );
        beatIdx += 1;
      }
    }
  }

  return offline.startRendering();
}
