import {
  OutfitArchetype,
  SceneProp,
  StoryBackdrop,
  StoryScene,
  StorySettings,
} from '../../types/studio';

export interface ScenePackGhostPalette {
  solidHex: string;
  glowRgba: string;
  coreRgba: string;
}

export interface ScenePackRenderContext {
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
  s: number;
  t: number;
  localT: number;
  localProgress: number;
  scene: StoryScene;
  story: StorySettings;
  shot: StoryBackdrop;
  topA: string;
  topB: string;
  skinA: string;
  hairA: string;
  outfit: OutfitArchetype;
  pantsMain: string;
  activeHeldProp: SceneProp;
  ghostPal: ScenePackGhostPalette;
  drawMainCharacter: (opt: {
    x: number;
    y: number;
    scale: number;
    facing: 1 | -1;
    emotion: StoryScene['emotionA'];
    pose: NonNullable<StoryScene['poseA']>;
    heldProp?: SceneProp;
    isGhost?: boolean;
  }) => void;
  drawTrophy: (x: number, y: number, scaleFactor: number, glowAlpha?: number) => void;
}

export interface ScenePackOption {
  id: StoryBackdrop;
  label: string;
}

export function packRr(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export function drawSoftMotes(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  color: string,
  count = 16
) {
  ctx.save();
  ctx.fillStyle = color;
  for (let i = 0; i < count; i++) {
    const px = ((i * 109.3 + Math.sin(t * 0.42 + i * 1.9) * 24) % w + w) % w;
    const py = ((i * 137.1 - t * (9 + (i % 5) * 3.5)) % h + h) % h;
    const r = 1.1 + (i % 3) * 0.85;
    ctx.globalAlpha = 0.18 + 0.38 * (0.5 + 0.5 * Math.sin(t * 1.4 + i * 2.3));
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
