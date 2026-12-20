import { RenderContextInfo } from '../types/studio';

export type CompiledDrawFn = (ctx: CanvasRenderingContext2D, info: RenderContextInfo) => void;

export interface CompileResult {
  fn: CompiledDrawFn | null;
  error: string | null;
}

/**
 * Deterministic fast hash PRNG so scrubbing and MP4 export stay reproducible.
 */
export function deterministicRand(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Compiles user JavaScript animation code into a safe draw(ctx, info) function.
 */
export function compileAnimationCode(code: string): CompileResult {
  try {
    const fn = new Function(
      'ctx',
      'info',
      `"use strict";
      const { w, h, t, dt, frame, duration, progress, params, palette, state, rand, playNote } = info;
      ${code}`
    ) as CompiledDrawFn;

    return { fn, error: null };
  } catch (err) {
    return {
      fn: null,
      error: err instanceof Error ? err.message : 'Error de sintaxis al compilar el código.',
    };
  }
}

/**
 * Executes a single frame inside a protective canvas state wrapper.
 */
export function executeFrame(
  fn: CompiledDrawFn,
  ctx: CanvasRenderingContext2D,
  info: RenderContextInfo
): string | null {
  ctx.save();
  try {
    fn(ctx, info);
    return null;
  } catch (err) {
    return err instanceof Error ? err.message : 'Error en tiempo de ejecución.';
  } finally {
    ctx.restore();
  }
}

/**
 * Resets a mutable state bag in place so templates re-initialize cleanly.
 */
export function resetStateBag(state: Record<string, any>) {
  for (const key of Object.keys(state)) {
    delete state[key];
  }
}
