import React, { useEffect, useRef } from 'react';
import { AudioConfig, ColorPalette, ParamValues, StorySettings } from '../types/studio';
import { liveAudio } from '../engine/audioSynth';
import { CompiledDrawFn, deterministicRand, executeFrame, resetStateBag } from '../engine/runner';
import { renderStoryFrame } from '../engine/storyRenderer';
import { AlertTriangle, Heart, MessageCircle, Share2, Music2, Repeat2 } from 'lucide-react';

interface StudioCanvasProps {
  mode: 'story' | 'visual';
  story: StorySettings | null;
  drawFn: CompiledDrawFn | null;
  compileError: string | null;
  runtimeError: string | null;
  onRuntimeError: (err: string | null) => void;
  params: ParamValues;
  palette: ColorPalette;
  audioConfig: AudioConfig;
  duration: number;
  isPlaying: boolean;
  loop: boolean;
  speed: number;
  showSafeZone: boolean;
  timeRef: React.MutableRefObject<number>;
  resetSignal: number;
  onTimeUpdate: (time: number) => void;
  onPlaybackEnd: () => void;
}

const INTERNAL_W = 540;
const INTERNAL_H = 960;

export const StudioCanvas: React.FC<StudioCanvasProps> = ({
  mode,
  story,
  drawFn,
  compileError,
  runtimeError,
  onRuntimeError,
  params,
  palette,
  audioConfig,
  duration,
  isPlaying,
  loop,
  speed,
  showSafeZone,
  timeRef,
  resetSignal,
  onTimeUpdate,
  onPlaybackEnd,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<Record<string, any>>({});
  const frameRef = useRef<number>(0);
  const lastUiSyncRef = useRef<number>(0);
  const lastBeatRef = useRef<number>(-1);
  const propsRef = useRef({
    mode,
    story,
    drawFn,
    params,
    palette,
    audioConfig,
    duration,
    isPlaying,
    loop,
    speed,
    onTimeUpdate,
    onPlaybackEnd,
    onRuntimeError,
  });

  propsRef.current = {
    mode,
    story,
    drawFn,
    params,
    palette,
    audioConfig,
    duration,
    isPlaying,
    loop,
    speed,
    onTimeUpdate,
    onPlaybackEnd,
    onRuntimeError,
  };

  const renderSingleMoment = (targetTime: number, allowAudio: boolean) => {
    const canvas = canvasRef.current;
    const {
      mode: curMode,
      story: curStory,
      drawFn: fn,
      params: p,
      palette: pal,
      audioConfig: ac,
      duration: dur,
      onRuntimeError: setErr,
    } = propsRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const safeTarget = Math.max(0, Math.min(dur, targetTime));

    if (curMode === 'story' && curStory) {
      resetStateBag(stateRef.current);
      renderStoryFrame(
        ctx,
        INTERNAL_W,
        INTERNAL_H,
        safeTarget,
        curStory,
        pal,
        stateRef.current,
        allowAudio
          ? (noteIdx, vel, noteDur, kind) => liveAudio.playNote(ac, noteIdx, vel, noteDur, kind)
          : undefined
      );
      setErr(null);
      return;
    }

    if (!fn) return;
    const fixedDt = 1 / 60;

    if (safeTarget < frameRef.current * fixedDt - 0.001 || safeTarget === 0) {
      resetStateBag(stateRef.current);
      frameRef.current = 0;
      lastBeatRef.current = -1;
      const steps = Math.min(900, Math.floor(safeTarget / fixedDt));
      for (let i = 0; i < steps; i++) {
        const simT = i * fixedDt;
        const err = executeFrame(fn, ctx, {
          w: INTERNAL_W,
          h: INTERNAL_H,
          t: simT,
          dt: fixedDt,
          frame: i,
          duration: dur,
          progress: dur > 0 ? simT / dur : 0,
          params: p,
          palette: pal,
          state: stateRef.current,
          rand: deterministicRand,
          playNote: () => {},
        });
        if (err) {
          setErr(err);
          return;
        }
        frameRef.current = i + 1;
      }
    }

    const err = executeFrame(fn, ctx, {
      w: INTERNAL_W,
      h: INTERNAL_H,
      t: safeTarget,
      dt: fixedDt,
      frame: frameRef.current,
      duration: dur,
      progress: dur > 0 ? Math.min(1, safeTarget / dur) : 0,
      params: p,
      palette: pal,
      state: stateRef.current,
      rand: deterministicRand,
      playNote: (noteIdx, vel = 0.7, noteDur = 0.34, kind = 'note') => {
        if (allowAudio) liveAudio.playNote(ac, noteIdx, vel, noteDur, kind);
      },
    });
    frameRef.current += 1;
    setErr(err);
  };

  useEffect(() => {
    resetStateBag(stateRef.current);
    frameRef.current = 0;
    lastBeatRef.current = -1;
    renderSingleMoment(timeRef.current, false);
  }, [resetSignal, mode, story, drawFn, palette, params]);

  useEffect(() => {
    if (!isPlaying) {
      renderSingleMoment(timeRef.current, false);
    }
  }, [isPlaying, duration]);

  useEffect(() => {
    let rafId = 0;
    let lastPerf = performance.now();

    const tick = (now: number) => {
      const {
        mode: curMode,
        story: curStory,
        drawFn: fn,
        params: p,
        palette: pal,
        audioConfig: ac,
        duration: dur,
        isPlaying: playing,
        loop: shouldLoop,
        speed: spd,
        onTimeUpdate: syncTime,
        onPlaybackEnd: endCb,
        onRuntimeError: setErr,
      } = propsRef.current;

      const rawDt = Math.min(0.05, Math.max(0.001, (now - lastPerf) / 1000));
      lastPerf = now;

      if (playing && (curMode === 'story' ? Boolean(curStory) : Boolean(fn))) {
        const dt = rawDt * spd;
        let nextT = timeRef.current + dt;

        if (nextT >= dur) {
          if (shouldLoop) {
            nextT = 0;
            resetStateBag(stateRef.current);
            frameRef.current = 0;
            lastBeatRef.current = -1;
          } else {
            nextT = dur;
            timeRef.current = dur;
            syncTime(dur);
            endCb();
            return;
          }
        }

        timeRef.current = nextT;

        if (ac.enabled && ac.subtleBeat) {
          const beatLen = 60 / Math.max(60, Math.min(180, ac.bpm || 120));
          const beatIdx = Math.floor(nextT / beatLen);
          if (beatIdx !== lastBeatRef.current) {
            lastBeatRef.current = beatIdx;
            liveAudio.playBeat(ac, beatIdx % 4 === 0);
          }
        }

        const canvas = canvasRef.current;
        if (canvas) {
          const ctx = canvas.getContext('2d', { alpha: false });
          if (ctx) {
            if (curMode === 'story' && curStory) {
              renderStoryFrame(
                ctx,
                INTERNAL_W,
                INTERNAL_H,
                nextT,
                curStory,
                pal,
                stateRef.current,
                (noteIdx, vel = 0.6, noteDur = 0.25, kind = 'note') =>
                  liveAudio.playNote(ac, noteIdx, vel, noteDur, kind)
              );
              setErr(null);
            } else if (fn) {
              const err = executeFrame(fn, ctx, {
                w: INTERNAL_W,
                h: INTERNAL_H,
                t: nextT,
                dt,
                frame: frameRef.current,
                duration: dur,
                progress: dur > 0 ? Math.min(1, nextT / dur) : 0,
                params: p,
                palette: pal,
                state: stateRef.current,
                rand: deterministicRand,
                playNote: (noteIdx, vel = 0.7, noteDur = 0.34, kind = 'note') =>
                  liveAudio.playNote(ac, noteIdx, vel, noteDur, kind),
              });
              frameRef.current += 1;
              setErr(err);
            }
          }
        }

        if (now - lastUiSyncRef.current > 45) {
          lastUiSyncRef.current = now;
          syncTime(nextT);
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  useEffect(() => {
    const onScrub = (ev: Event) => {
      const detail = (ev as CustomEvent<number>).detail;
      if (typeof detail === 'number') {
        timeRef.current = detail;
        renderSingleMoment(detail, false);
      }
    };
    window.addEventListener('trazo9:scrub', onScrub);
    return () => window.removeEventListener('trazo9:scrub', onScrub);
  }, []);

  const activeError = mode === 'visual' ? compileError || runtimeError : runtimeError;

  return (
    <div className="relative flex items-center justify-center w-full h-full min-h-0 p-4 select-none">
      <div
        className="relative h-full max-h-[760px] aspect-[9/16] rounded-[18px] overflow-hidden bg-black border border-white/[0.12] shadow-[0_24px_80px_rgba(0,0,0,0.65)]"
        style={{ maxWidth: '100%' }}
      >
        <canvas
          ref={canvasRef}
          width={INTERNAL_W}
          height={INTERNAL_H}
          className="w-full h-full block object-contain"
        />

        {showSafeZone && (
          <div className="pointer-events-none absolute inset-0 flex flex-col justify-between">
            <div className="h-[11%] border-b border-dashed border-white/35 bg-black/25 flex items-end justify-center pb-1.5">
              <span className="text-[10px] font-medium tracking-wide text-white/75">
                Zona superior (UI Shorts)
              </span>
            </div>

            <div className="flex-1 relative">
              <div className="absolute right-2 bottom-4 flex flex-col items-center gap-4 text-white/60">
                <div className="flex flex-col items-center gap-0.5">
                  <Heart className="w-5 h-5" />
                  <span className="text-[9px] tabular-nums">24k</span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <MessageCircle className="w-5 h-5" />
                  <span className="text-[9px] tabular-nums">412</span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <Share2 className="w-5 h-5" />
                  <span className="text-[9px]">Comp.</span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <Repeat2 className="w-5 h-5" />
                  <span className="text-[9px]">Remix</span>
                </div>
              </div>
              <div className="absolute inset-y-2 left-[5%] right-[16%] border border-dashed border-emerald-300/35 rounded-md" />
            </div>

            <div className="h-[17%] border-t border-dashed border-white/35 bg-black/30 px-3 pt-2.5 flex flex-col justify-start gap-1">
              <div className="flex items-center gap-1.5 text-[10px] text-white/75">
                <span className="font-semibold">@tu_canal</span>
                <span className="text-white/40">·</span>
                <span>Suscribirse</span>
              </div>
              <p className="text-[10px] text-white/60 truncate max-w-[78%]">
                Título de tu Short hecho con código…
              </p>
              <div className="flex items-center gap-1 text-[9px] text-white/50">
                <Music2 className="w-3 h-3" />
                <span>Audio original</span>
              </div>
            </div>
          </div>
        )}

        {activeError && (
          <div className="absolute inset-x-3 bottom-3 rounded-lg bg-[#1C1214]/95 border border-[#FF4D4D]/45 p-3 backdrop-blur-md">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-[#FF6B6B] shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#FFD5D5]">
                  {compileError ? 'Error de sintaxis' : 'Error en ejecución'}
                </p>
                <p className="text-[11px] font-mono-code text-[#FFB0B0] break-words mt-0.5 leading-relaxed">
                  {activeError}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
