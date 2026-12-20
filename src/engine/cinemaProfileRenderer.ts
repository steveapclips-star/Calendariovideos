import {
  CharacterEmotion,
  CharacterPose,
  CineAtmosphereId,
  ColorPalette,
  GhostColorId,
  OutfitArchetype,
  SceneProp,
  StoryScene,
  StorySettings,
} from '../types/studio';
import { renderCustomScenePackFrame } from './scenePacks';

function mapScenePoseToProfilePose(
  pose?: CharacterPose
): ProfileCharOptions['pose'] {
  if (pose === 'caminar') return 'walk';
  if (pose === 'celebrar') return 'celebrate';
  if (pose === 'pensar') return 'slouch';
  if (pose === 'entregar' || pose === 'senalar') return 'reach';
  return 'stand';
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function easeOutCubic(x: number): number {
  const t = clamp(x, 0, 1);
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutQuad(x: number): number {
  const t = clamp(x, 0, 1);
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

function rr(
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

function shadeHex(hex: string, amt: number): string {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return hex;
  const r = clamp(((num >> 16) & 255) + amt, 0, 255);
  const g = clamp(((num >> 8) & 255) + amt, 0, 255);
  const b = clamp((num & 255) + amt, 0, 255);
  return `rgb(${r},${g},${b})`;
}

interface AtmosphereTheme {
  id: CineAtmosphereId;
  bgTop: string;
  bgMid: string;
  bgBot: string;
  lightRgb: string;
  accentHex: string;
  accentRgb: string;
  rimRgba: string;
  floorHex: string;
  wallTint: string;
  captionPill: string;
  particleRgba: string;
  vignetteRgba: string;
}

const ATMOSPHERE_THEMES: Record<CineAtmosphereId, AtmosphereTheme> = {
  melancolico: {
    id: 'melancolico',
    bgTop: '#161124',
    bgMid: '#261E3A',
    bgBot: '#0F0A18',
    lightRgb: '186, 198, 255',
    accentHex: '#9E8CFF',
    accentRgb: '158, 140, 255',
    rimRgba: 'rgba(218, 226, 255, 0.36)',
    floorHex: '#181424',
    wallTint: '#2B3568',
    captionPill: 'rgba(139, 118, 255, 0.38)',
    particleRgba: 'rgba(205, 200, 255, 0.24)',
    vignetteRgba: 'rgba(7, 5, 14, 0.5)',
  },
  hollywood: {
    id: 'hollywood',
    bgTop: '#1A110C',
    bgMid: '#362318',
    bgBot: '#110A07',
    lightRgb: '255, 218, 138',
    accentHex: '#F4BE5E',
    accentRgb: '244, 190, 94',
    rimRgba: 'rgba(255, 232, 168, 0.48)',
    floorHex: '#1D120E',
    wallTint: '#593A22',
    captionPill: 'rgba(224, 162, 54, 0.42)',
    particleRgba: 'rgba(255, 224, 150, 0.34)',
    vignetteRgba: 'rgba(12, 6, 4, 0.48)',
  },
  ciencia: {
    id: 'ciencia',
    bgTop: '#081520',
    bgMid: '#122B3E',
    bgBot: '#060F17',
    lightRgb: '126, 224, 255',
    accentHex: '#4CD6F5',
    accentRgb: '76, 214, 245',
    rimRgba: 'rgba(162, 238, 255, 0.42)',
    floorHex: '#0A1925',
    wallTint: '#163D57',
    captionPill: 'rgba(42, 182, 218, 0.4)',
    particleRgba: 'rgba(130, 232, 255, 0.3)',
    vignetteRgba: 'rgba(3, 10, 16, 0.5)',
  },
  tension: {
    id: 'tension',
    bgTop: '#17090D',
    bgMid: '#33121A',
    bgBot: '#0D0507',
    lightRgb: '255, 118, 118',
    accentHex: '#F05B63',
    accentRgb: '240, 91, 99',
    rimRgba: 'rgba(255, 168, 160, 0.42)',
    floorHex: '#1A0B0F',
    wallTint: '#4F1B26',
    captionPill: 'rgba(218, 62, 74, 0.44)',
    particleRgba: 'rgba(255, 140, 130, 0.25)',
    vignetteRgba: 'rgba(12, 2, 5, 0.56)',
  },
  amanecer: {
    id: 'amanecer',
    bgTop: '#2E233A',
    bgMid: '#7C4F59',
    bgBot: '#201522',
    lightRgb: '255, 210, 152',
    accentHex: '#FFAE6B',
    accentRgb: '255, 174, 107',
    rimRgba: 'rgba(255, 232, 198, 0.48)',
    floorHex: '#2B202C',
    wallTint: '#A6665C',
    captionPill: 'rgba(244, 146, 78, 0.42)',
    particleRgba: 'rgba(255, 224, 176, 0.32)',
    vignetteRgba: 'rgba(18, 10, 16, 0.42)',
  },
};

interface GhostPalette {
  core: string;
  mid: string;
  edge: string;
  aura0: string;
  aura1: string;
  solidHex: string;
  limbTop: string;
  limbMid: string;
  limbBot: string;
}

const GHOST_PALETTES: Record<GhostColorId, GhostPalette> = {
  violeta: {
    core: 'rgba(235, 228, 255, 0.96)',
    mid: 'rgba(155, 134, 245, 0.85)',
    edge: 'rgba(95, 76, 178, 0.62)',
    aura0: 'rgba(155, 132, 255, 0.42)',
    aura1: 'rgba(130, 102, 240, 0.14)',
    solidHex: '#9E8CFF',
    limbTop: 'rgba(205, 192, 255, 0.92)',
    limbMid: 'rgba(138, 118, 224, 0.72)',
    limbBot: 'rgba(92, 76, 170, 0.55)',
  },
  dorado: {
    core: 'rgba(255, 248, 224, 0.88)',
    mid: 'rgba(248, 206, 122, 0.56)',
    edge: 'rgba(214, 148, 56, 0.16)',
    aura0: 'rgba(255, 214, 128, 0.34)',
    aura1: 'rgba(240, 166, 62, 0.08)',
    solidHex: '#F5C468',
    limbTop: 'rgba(255, 240, 192, 0.72)',
    limbMid: 'rgba(244, 192, 98, 0.42)',
    limbBot: 'rgba(214, 142, 48, 0.14)',
  },
  cian: {
    core: 'rgba(220, 250, 255, 0.96)',
    mid: 'rgba(78, 212, 245, 0.86)',
    edge: 'rgba(28, 122, 158, 0.62)',
    aura0: 'rgba(90, 224, 255, 0.42)',
    aura1: 'rgba(38, 164, 214, 0.14)',
    solidHex: '#4CD6F5',
    limbTop: 'rgba(196, 244, 255, 0.92)',
    limbMid: 'rgba(74, 202, 238, 0.74)',
    limbBot: 'rgba(28, 118, 150, 0.55)',
  },
};

function drawAmbientMotes(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  color: string,
  count = 18
) {
  ctx.save();
  ctx.fillStyle = color;
  for (let i = 0; i < count; i++) {
    const px = ((i * 97.3 + Math.sin(t * 0.45 + i * 1.7) * 26) % w + w) % w;
    const py = ((i * 141.7 - t * (10 + (i % 5) * 4)) % h + h) % h;
    const r = 1.2 + (i % 4) * 0.95;
    ctx.globalAlpha = 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(t * 1.6 + i * 2.1));
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function resolveSceneHeldProp(scene: StoryScene): SceneProp {
  const shot = scene.backdrop;
  const text = `${scene.narration || ''} ${scene.headline || ''}`.toLowerCase();
  const explicit = scene.prop;

  if (shot === 'ventana_lluvia' || shot === 'rueda_prensa' || shot === 'oficina') {
    return 'ninguno';
  }
  if (shot === 'cama_telefono') return 'telefono';

  const holdable: SceneProp[] = [
    'maletin',
    'telefono',
    'trofeo',
    'balon',
    'microfono',
    'llave',
    'dinero',
    'contrato',
  ];

  // Respect explicit choices strictly so non-holdable props (like 'fuego', 'reloj', 'estrella')
  // or explicit 'ninguno' are NEVER overridden by incidental words in narration (e.g. "cuando tienes trofeos").
  if (explicit) {
    if (explicit === 'ninguno') return 'ninguno';
    // Avoid carrying a suitcase while seated at dinner, staring in a mirror, or in a mansion
    if (explicit === 'maletin' && (shot === 'mesa_cena' || shot === 'espejo_noche' || shot === 'mansion')) {
      return 'ninguno';
    }
    // Avoid carrying a soccer ball when standing in a stadium/court that already shows one on the ground
    if (explicit === 'balon' && (shot === 'estadio' || shot === 'cancha_noche')) {
      return 'ninguno';
    }
    // Avoid holding a phone at dinner table when ceramic cups are in front of the character
    if (explicit === 'telefono' && shot === 'mesa_cena') {
      return 'ninguno';
    }
    return holdable.includes(explicit) ? explicit : 'ninguno';
  }

  // Fallback keyword matching only when scene.prop is omitted/undefined
  if (
    (shot === 'calle' || shot === 'puerta_luz' || shot === 'mochila_peso') &&
    (text.includes('maleta') || text.includes('equipaje') || text.includes('mudar'))
  ) {
    return 'maletin';
  }
  if (text.includes('teléfono') || text.includes('telefono') || text.includes('celular') || text.includes('llamaba')) {
    return shot === 'mesa_cena' ? 'ninguno' : 'telefono';
  }
  if (
    shot === 'podio' &&
    (text.includes('trofeo') || text.includes('balón de oro') || text.includes('balon de oro'))
  ) {
    return 'trofeo';
  }
  if (shot === 'escenario' && (text.includes('micrófono') || text.includes('microfono') || text.includes('cantar'))) {
    return 'microfono';
  }
  if (text.includes('llave')) return 'llave';
  if (text.includes('contrato')) return 'contrato';

  return 'ninguno';
}

/**
 * Shared detailed championship trophy used BOTH in-hand and on the podium pedestal
 * so trophies always match visually with zero style drift or duplication.
 */
function drawDetailedTrophy(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scaleFactor: number,
  t: number,
  glowAlpha = 0.45
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scaleFactor, scaleFactor);

  // Soft golden aura halo
  if (glowAlpha > 0.02) {
    const aura = ctx.createRadialGradient(0, -28, 3, 0, -28, 56);
    aura.addColorStop(0, `rgba(255, 224, 130, ${glowAlpha})`);
    aura.addColorStop(0.5, `rgba(245, 184, 72, ${glowAlpha * 0.28})`);
    aura.addColorStop(1, 'transparent');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -28, 56, 0, Math.PI * 2);
    ctx.fill();
  }

  // Stepped obsidian/marble plinth base with gold trim & engraved plaque
  ctx.fillStyle = '#1E1A24';
  ctx.strokeStyle = 'rgba(255, 220, 140, 0.35)';
  ctx.lineWidth = 1.2;
  rr(ctx, -14, -1, 28, 8, 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#F5C45E';
  rr(ctx, -8.5, 1.5, 17, 3.6, 1);
  ctx.fill();

  const goldBase = ctx.createLinearGradient(-11, -7, 11, -7);
  goldBase.addColorStop(0, '#9E6818');
  goldBase.addColorStop(0.35, '#FFE89E');
  goldBase.addColorStop(0.7, '#E0A43B');
  goldBase.addColorStop(1, '#7A4C0E');
  ctx.fillStyle = goldBase;
  rr(ctx, -11, -6.5, 22, 5.5, 2);
  ctx.fill();

  // Stem & decorative collar ring
  const stemGrad = ctx.createLinearGradient(-4.5, -20, 4.5, -20);
  stemGrad.addColorStop(0, '#8E5C14');
  stemGrad.addColorStop(0.4, '#FFF0B8');
  stemGrad.addColorStop(0.78, '#D79830');
  stemGrad.addColorStop(1, '#6E440C');
  ctx.fillStyle = stemGrad;
  ctx.fillRect(-3.6, -21, 7.2, 15.5);
  rr(ctx, -6.5, -16, 13, 3.8, 1.8);
  ctx.fill();

  // Curved championship handles (left & right)
  ctx.strokeStyle = '#E5AF44';
  ctx.lineWidth = 3.1;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-13, -41);
  ctx.bezierCurveTo(-24, -40, -23, -24, -9.5, -23);
  ctx.moveTo(13, -41);
  ctx.bezierCurveTo(24, -40, 23, -24, 9.5, -23);
  ctx.stroke();

  // Handle inner specular glint
  ctx.strokeStyle = 'rgba(255, 245, 200, 0.55)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(-14.5, -39.5);
  ctx.bezierCurveTo(-21, -38.5, -20.5, -27, -11, -25);
  ctx.stroke();

  // Flared chalice cup with rich metallic gold gradient
  const cupGrad = ctx.createLinearGradient(-16, -44, 16, -22);
  cupGrad.addColorStop(0, '#FFEBA6');
  cupGrad.addColorStop(0.28, '#F6C65B');
  cupGrad.addColorStop(0.68, '#C88722');
  cupGrad.addColorStop(1, '#75470B');
  ctx.fillStyle = cupGrad;
  ctx.strokeStyle = 'rgba(58, 34, 6, 0.52)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-16, -45);
  ctx.lineTo(16, -45);
  ctx.quadraticCurveTo(15, -22, 0, -19.5);
  ctx.quadraticCurveTo(-15, -22, -16, -45);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Crisp glossy vertical highlight strip on cup
  ctx.fillStyle = 'rgba(255, 252, 230, 0.52)';
  ctx.beginPath();
  ctx.moveTo(-9.5, -43);
  ctx.lineTo(-4.8, -43);
  ctx.quadraticCurveTo(-5, -27, -2.2, -22);
  ctx.lineTo(-5.5, -22.5);
  ctx.quadraticCurveTo(-8.8, -28, -9.5, -43);
  ctx.closePath();
  ctx.fill();

  // Inner dark metallic rim lip at top
  ctx.fillStyle = '#9C6919';
  ctx.beginPath();
  ctx.ellipse(0, -45, 16, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#FFF2BE';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(0, -45, 15.6, 2.8, 0, Math.PI, Math.PI * 2);
  ctx.stroke();

  // Subtle animated 4-point star sparkle on rim
  const glint = Math.max(0, Math.sin(t * 2.8 + x * 0.05));
  if (glint > 0.25) {
    const gr = (5 + glint * 6);
    ctx.save();
    ctx.translate(10, -44);
    ctx.globalAlpha = glint * 0.92;
    ctx.fillStyle = '#FFFDF0';
    ctx.beginPath();
    ctx.moveTo(0, -gr);
    ctx.lineTo(gr * 0.24, -gr * 0.24);
    ctx.lineTo(gr, 0);
    ctx.lineTo(gr * 0.24, gr * 0.24);
    ctx.lineTo(0, gr);
    ctx.lineTo(-gr * 0.24, gr * 0.24);
    ctx.lineTo(-gr, 0);
    ctx.lineTo(-gr * 0.24, -gr * 0.24);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

function drawContextualStoryProps(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  s: number,
  t: number,
  localProgress: number,
  scene: StoryScene,
  theme: AtmosphereTheme
) {
  const shot = scene.backdrop;
  const text = `${scene.narration || ''} ${scene.headline || ''}`.toLowerCase();
  const explicit = scene.prop && scene.prop !== 'ninguno' ? scene.prop : null;
  const enter = easeOutCubic(clamp(localProgress / 0.28, 0, 1));

  if (shot === 'ventana_lluvia' || shot === 'rueda_prensa' || shot === 'oficina') return;

  const has = (...words: string[]) => words.some((kw) => text.includes(kw));

  // Pure atmospheric / background light cues ONLY (physical objects are held in the character's hand!)
  const showReloj =
    explicit === 'reloj' || has('reloj', 'atrasado', 'tarde', 'carrera', 'minuto', 'prisa', 'tiempo');
  const showFuego =
    explicit === 'fuego' ||
    has('fuego', 'llama', 'rabia', 'no quiso tirar la toalla', 'nunca se rinde', 'ganas reales');
  const showEstrella =
    explicit === 'estrella' || has('sueño', 'estrella', 'brillar', 'futuro', 'destino');

  ctx.save();
  ctx.globalAlpha = enter;

  // 1. Faint translucent architectural clock face in background light
  if (showReloj) {
    const cx = w * 0.74;
    const cy = h * 0.36 + Math.sin(t * 1.4) * 4 * s;
    const r = 42 * s;
    ctx.save();
    ctx.globalAlpha = enter * 0.36;
    ctx.strokeStyle = `rgba(${theme.lightRgb}, 0.85)`;
    ctx.lineWidth = 2.4 * s;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r * 0.8, cy + Math.sin(a) * r * 0.8);
      ctx.lineTo(cx + Math.cos(a) * r * 0.94, cy + Math.sin(a) * r * 0.94);
      ctx.stroke();
    }
    const minAng = t * 2.4 - Math.PI / 2;
    const hrAng = t * 0.35 - Math.PI / 2;
    ctx.lineWidth = 2.8 * s;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(hrAng) * r * 0.5, cy + Math.sin(hrAng) * r * 0.5);
    ctx.stroke();
    ctx.strokeStyle = theme.accentHex;
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(minAng) * r * 0.74, cy + Math.sin(minAng) * r * 0.74);
    ctx.stroke();
    ctx.restore();
  }

  // 2. Warm rising ember sparks (passion, grit, inner fire)
  if (showFuego) {
    ctx.save();
    for (let i = 0; i < 16; i++) {
      const phase = (t * (0.45 + (i % 4) * 0.14) + i * 0.21) % 1;
      const ex = w * (0.14 + ((i * 0.053) % 0.72)) + Math.sin(t * 2.6 + i * 1.8) * 14 * s;
      const ey = h * (0.86 - phase * 0.52);
      const alpha = Math.sin(phase * Math.PI) * 0.82;
      const er = (2.2 + (i % 3) * 1.6) * s * (1 - phase * 0.45);
      ctx.fillStyle =
        i % 2 === 0
          ? `rgba(255, 198, 92, ${alpha})`
          : `rgba(255, 118, 72, ${alpha * 0.88})`;
      ctx.beginPath();
      ctx.arc(ex, ey, er, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 3. Twinkling warm sky star flare (dreams / future)
  if (showEstrella) {
    const sx = w * 0.76;
    const sy = h * 0.31;
    const pulse = (0.7 + 0.3 * Math.sin(t * 3.1)) * 16 * s;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.fillStyle = 'rgba(255, 240, 186, 0.9)';
    ctx.shadowColor = 'rgba(255, 224, 140, 0.8)';
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.moveTo(0, -pulse);
    ctx.lineTo(pulse * 0.22, -pulse * 0.22);
    ctx.lineTo(pulse, 0);
    ctx.lineTo(pulse * 0.22, pulse * 0.22);
    ctx.lineTo(0, pulse);
    ctx.lineTo(-pulse * 0.22, pulse * 0.22);
    ctx.lineTo(-pulse, 0);
    ctx.lineTo(-pulse * 0.22, -pulse * 0.22);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

/**
 * Draw a smooth rounded capsule limb with perpendicular soft-3D gradient shading.
 */
function drawShadedLimb(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  thickness: number,
  baseColor: string,
  isGhost: boolean,
  ghostPal: GhostPalette,
  alpha = 1
) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * (thickness * 0.5);
  const ny = (dx / len) * (thickness * 0.5);

  ctx.save();
  ctx.globalAlpha *= alpha;
  const grad = ctx.createLinearGradient(
    (x1 + x2) * 0.5 - nx,
    (y1 + y2) * 0.5 - ny,
    (x1 + x2) * 0.5 + nx,
    (y1 + y2) * 0.5 + ny
  );
  if (isGhost) {
    grad.addColorStop(0, ghostPal.limbTop);
    grad.addColorStop(0.55, ghostPal.limbMid);
    grad.addColorStop(1, ghostPal.limbBot);
  } else {
    grad.addColorStop(0, shadeHex(baseColor, 34));
    grad.addColorStop(0.52, baseColor);
    grad.addColorStop(1, shadeHex(baseColor, -42));
  }
  ctx.strokeStyle = grad;
  ctx.lineWidth = thickness;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}

export interface ProfileCharOptions {
  ctx: CanvasRenderingContext2D;
  x: number;
  y: number;
  scale: number;
  facing: 1 | -1;
  topColor: string;
  pantsColor: string;
  skinColor: string;
  hairColor: string;
  pose:
    | 'stand'
    | 'walk'
    | 'sit_bed'
    | 'sit_couch'
    | 'reach'
    | 'slouch'
    | 'hold_phone'
    | 'celebrate';
  hairStyle?: 'short' | 'long' | 'swept';
  outfit?: OutfitArchetype;
  isGhost?: boolean;
  ghostAlpha?: number;
  ghostColor?: GhostColorId;
  rimRgba?: string;
  t: number;
  blurPx?: number;
  jerseyNumber?: string;
  emotion?: CharacterEmotion;
  heldProp?: SceneProp;
}

/**
 * Draw an expressive minimal 3/4 editorial face ("carita") reacting dynamically to emotion.
 */
function drawEditorialFace(
  ctx: CanvasRenderingContext2D,
  emotion: CharacterEmotion,
  t: number,
  skinColor: string,
  hairColor: string
) {
  const blinkCycle = Math.sin(t * 0.82) * Math.sin(t * 1.9);
  const isBlinking = blinkCycle > 0.96 && emotion !== 'sorprendido';

  // Soft warm cheek planes for unmistakable human warmth
  ctx.fillStyle = 'rgba(235, 128, 124, 0.22)';
  ctx.beginPath();
  ctx.ellipse(-6, 8, 5.2, 3.2, 0, 0, Math.PI * 2);
  ctx.ellipse(16, 8, 4.6, 2.9, 0, 0, Math.PI * 2);
  ctx.fill();

  // ---- EYES (facing slightly right in 3/4 view) ----
  const drawEye = (ex: number, ey: number, ew: number, eh: number) => {
    if (isBlinking) {
      ctx.strokeStyle = '#1B1A24';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ex - ew, ey);
      ctx.lineTo(ex + ew, ey);
      ctx.stroke();
      return;
    }
    if (emotion === 'feliz') {
      // Warm smiling arc eyes
      ctx.fillStyle = '#1B1A24';
      ctx.beginPath();
      ctx.ellipse(ex, ey, ew * 0.92, eh * 0.95, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex + 1.4, ey - 1.6, 1.8, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    // Crisp dark rounded editorial eye + soft white specular dot
    ctx.fillStyle = '#191822';
    ctx.beginPath();
    ctx.ellipse(
      ex,
      ey,
      ew * (emotion === 'sorprendido' ? 1.15 : 1),
      eh * (emotion === 'sorprendido' ? 1.2 : 1),
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(ex + 1.4, ey - 1.8, emotion === 'sorprendido' ? 2.1 : 1.5, 0, Math.PI * 2);
    ctx.fill();
  };

  drawEye(-2, -1, 3.8, 4.8);
  drawEye(13.5, -1, 3.5, 4.6);

  // Subtle glistening tear bead on cheek if sad
  if (emotion === 'triste') {
    const drop = (t * 0.55) % 1;
    ctx.fillStyle = `rgba(186, 224, 255, ${(1 - drop) * 0.85})`;
    ctx.beginPath();
    ctx.ellipse(14.5, 6 + drop * 11, 1.7, 3.1, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // ---- EXPRESSIVE EYEBROWS ----
  ctx.strokeStyle = shadeHex(hairColor, -8);
  ctx.lineWidth = 2.8;
  ctx.lineCap = 'round';
  const drawBrow = (x1: number, y1: number, x2: number, y2: number) => {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  };
  if (emotion === 'enojado') {
    drawBrow(-7, -11, 3, -7);
    drawBrow(9, -7.5, 18.5, -11.5);
  } else if (emotion === 'triste') {
    drawBrow(-7, -7, 3, -10.5);
    drawBrow(9, -10.5, 18.5, -7);
  } else if (emotion === 'sorprendido') {
    drawBrow(-7, -13, 3, -14.5);
    drawBrow(9, -14.5, 18.5, -12.5);
  } else if (emotion === 'pensando') {
    drawBrow(-7, -9.5, 3, -9.5);
    drawBrow(9, -12.5, 18.5, -10);
  } else if (emotion === 'feliz') {
    drawBrow(-7, -10.5, 3, -11.5);
    drawBrow(9, -11.5, 18.5, -10);
  } else {
    drawBrow(-7, -9.5, 3, -9.8);
    drawBrow(9, -9.8, 18.5, -9.2);
  }

  // ---- MINIMAL SCULPTED NOSE ----
  ctx.strokeStyle = shadeHex(skinColor, -42);
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.moveTo(6.5, 1.5);
  ctx.quadraticCurveTo(9.2, 6.2, 5.2, 7.6);
  ctx.stroke();

  // ---- EXPRESSIVE MOUTH ----
  ctx.strokeStyle = '#3B2326';
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  if (emotion === 'feliz') {
    ctx.beginPath();
    ctx.moveTo(-1, 14);
    ctx.quadraticCurveTo(6.5, 20.5, 14, 13.5);
    ctx.stroke();
  } else if (emotion === 'triste') {
    ctx.beginPath();
    ctx.moveTo(-0.5, 18);
    ctx.quadraticCurveTo(6.5, 13, 13.5, 17.5);
    ctx.stroke();
  } else if (emotion === 'enojado') {
    ctx.beginPath();
    ctx.moveTo(0, 17.2);
    ctx.lineTo(13, 14.8);
    ctx.stroke();
  } else if (emotion === 'sorprendido') {
    ctx.fillStyle = '#3B2326';
    ctx.beginPath();
    ctx.ellipse(6.5, 16, 4.2, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (emotion === 'pensando') {
    ctx.beginPath();
    ctx.moveTo(2, 16.5);
    ctx.quadraticCurveTo(7, 15.2, 12.5, 16.2);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(1, 15.5);
    ctx.quadraticCurveTo(6.5, 17.5, 12.2, 15.3);
    ctx.stroke();
  }
}

/**
 * Draw an in-hand prop anchored directly to hand coordinates (hx, hy) so NOTHING ever floats.
 */
function drawHeldPropInHand(
  ctx: CanvasRenderingContext2D,
  prop: SceneProp,
  hx: number,
  hy: number,
  isGhost: boolean,
  t: number
) {
  if (isGhost || prop === 'ninguno') return;

  ctx.save();
  ctx.translate(hx, hy);

  if (prop === 'maletin') {
    // Handle gripped directly by the hand at (0, 0)
    const swing = Math.sin(t * 2.6) * 0.04;
    ctx.rotate(swing);
    ctx.strokeStyle = '#3E251A';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.arc(0, 7, 10, Math.PI, 0);
    ctx.stroke();
    // Leather suitcase body hanging straight below hand
    const bg = ctx.createLinearGradient(-26, 8, 26, 44);
    bg.addColorStop(0, '#8A5438');
    bg.addColorStop(1, '#4A2B1D');
    ctx.fillStyle = bg;
    ctx.strokeStyle = 'rgba(18, 12, 10, 0.55)';
    ctx.lineWidth = 2;
    rr(ctx, -28, 8, 56, 38, 6);
    ctx.fill();
    ctx.stroke();
    // Leather straps + brass latches
    ctx.fillStyle = '#331D14';
    ctx.fillRect(-16, 8, 5.5, 38);
    ctx.fillRect(10.5, 8, 5.5, 38);
    ctx.fillStyle = '#F2C96B';
    rr(ctx, -17.5, 21, 8.5, 7, 2);
    ctx.fill();
    rr(ctx, 9, 21, 8.5, 7, 2);
    ctx.fill();
  } else if (prop === 'telefono') {
    const pGlow = ctx.createRadialGradient(-2, -10, 3, -2, -10, 62);
    pGlow.addColorStop(0, 'rgba(255, 232, 175, 0.58)');
    pGlow.addColorStop(1, 'transparent');
    ctx.fillStyle = pGlow;
    ctx.beginPath();
    ctx.arc(-2, -10, 62, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#181C26';
    rr(ctx, -7, -22, 14, 26, 3.5);
    ctx.fill();
    ctx.fillStyle = '#FFF7DA';
    rr(ctx, -5, -19, 10, 20, 2);
    ctx.fill();
  } else if (prop === 'trofeo') {
    drawDetailedTrophy(ctx, 0, -4, 0.96, t, 0.48);
  } else if (prop === 'microfono') {
    ctx.rotate(-0.35);
    ctx.fillStyle = '#1E2430';
    rr(ctx, -3.5, -24, 7, 30, 3);
    ctx.fill();
    ctx.fillStyle = '#CBD5E1';
    ctx.beginPath();
    ctx.arc(0, -27, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-7, -27);
    ctx.lineTo(7, -27);
    ctx.stroke();
  } else if (prop === 'balon') {
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = 'rgba(15,23,42,0.5)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(6, 4, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.arc(4, 1, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(13, 9, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (prop === 'llave') {
    ctx.rotate(-0.55);
    ctx.strokeStyle = '#F7D27C';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -22, 7.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(0, 8);
    ctx.moveTo(0, 1);
    ctx.lineTo(6, 1);
    ctx.moveTo(0, 6);
    ctx.lineTo(5, 6);
    ctx.stroke();
  } else if (prop === 'dinero' || prop === 'contrato') {
    ctx.rotate(-0.2);
    ctx.fillStyle = prop === 'dinero' ? '#8BD89E' : '#F6F3EB';
    ctx.strokeStyle = 'rgba(20,24,32,0.4)';
    ctx.lineWidth = 1.4;
    rr(ctx, -10, -20, 20, 26, 3);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = prop === 'dinero' ? '#2A7A44' : '#94A3B8';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-6, -12);
    ctx.lineTo(6, -12);
    ctx.moveTo(-6, -6);
    ctx.lineTo(6, -6);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Trazo9 original stylized 3/4 editorial character:
 * Distinct broad-shouldered proportions, crisp subtle ink contour, expressive face ("carita"),
 * textured hair volume, chunky sneakers, and TRUE in-hand prop gripping.
 */
export function drawProfileCharacter(opt: ProfileCharOptions) {
  const {
    ctx,
    x,
    y,
    scale,
    facing,
    topColor,
    pantsColor,
    skinColor,
    hairColor,
    pose,
    hairStyle = 'swept',
    outfit = 'casual',
    isGhost = false,
    ghostAlpha = 0.72,
    ghostColor = 'violeta',
    rimRgba = 'rgba(255,236,214,0.42)',
    t,
    blurPx = 0,
    jerseyNumber,
    emotion = 'neutral',
    heldProp = 'ninguno',
  } = opt;

  const ghostPal = GHOST_PALETTES[ghostColor] || GHOST_PALETTES.violeta;
  const effectiveProp: SceneProp =
    pose === 'hold_phone' ? 'telefono' : heldProp;
  const ink = isGhost ? 'transparent' : 'rgba(14, 15, 24, 0.48)';

  ctx.save();
  if (blurPx > 0.25) {
    ctx.filter = `blur(${blurPx.toFixed(1)}px)`;
  }
  ctx.translate(x, y);
  ctx.scale(scale * facing, scale);

  if (isGhost) {
    ctx.globalAlpha = ghostAlpha;
    const pulse = 1 + Math.sin(t * 2.6) * 0.08;
    const aura = ctx.createRadialGradient(0, -104, 8, 0, -104, 142 * pulse);
    aura.addColorStop(0, ghostPal.aura0);
    aura.addColorStop(0.45, ghostPal.aura1);
    aura.addColorStop(1, 'transparent');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -104, 142 * pulse, 0, Math.PI * 2);
    ctx.fill();
    // Ethereal rising memory sparkles flanking the luminous figure
    for (let i = 0; i < 7; i++) {
      const sp = (t * 0.55 + i * 0.17) % 1;
      const sx = Math.sin(i * 2.4 + t * 1.4) * 34;
      const sy = -18 - sp * 155;
      ctx.save();
      ctx.globalAlpha = ghostAlpha * Math.sin(sp * Math.PI) * 0.65;
      ctx.fillStyle = ghostPal.core;
      ctx.beginPath();
      ctx.arc(sx, sy, 1.4 + (i % 3) * 0.85, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  const breath = Math.sin(t * 2.1) * 2.1;
  const walkPhase = pose === 'walk' ? Math.sin(t * 5.2) : 0;
  const headTilt =
    pose === 'slouch'
      ? 0.14
      : pose === 'hold_phone' || effectiveProp === 'telefono'
      ? 0.11
      : pose === 'celebrate'
      ? -0.07
      : Math.sin(t * 1.4) * 0.02;
  const torsoLean =
    pose === 'slouch' ? 0.09 : pose === 'walk' ? 0.04 : pose === 'reach' ? 0.05 : 0;

  // Grounded contact shadow
  if (!isGhost && pose !== 'sit_bed' && pose !== 'sit_couch') {
    const sh = ctx.createRadialGradient(0, 0, 6, 0, 0, 48);
    sh.addColorStop(0, 'rgba(0,0,0,0.46)');
    sh.addColorStop(1, 'transparent');
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.ellipse(0, 2, 48, 9.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // ---- STYLIZED LEGS + CHUNKY MODERN SNEAKERS ----
  const hipY = pose === 'sit_bed' || pose === 'sit_couch' ? -70 : -88;
  const drawSneaker = (sx: number, sy: number, darkShade: boolean) => {
    ctx.fillStyle = isGhost ? ghostPal.limbMid : darkShade ? '#1B1E2A' : '#262B3A';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(sx - 12, sy - 2);
    ctx.lineTo(sx - 11, sy - 14);
    ctx.quadraticCurveTo(sx + 6, sy - 17, sx + 22, sy - 10);
    ctx.quadraticCurveTo(sx + 27, sy - 4, sx + 24, sy - 2);
    ctx.closePath();
    ctx.fill();
    if (!isGhost) {
      ctx.stroke();
      // Crisp white chunky midsole + accent stripe
      ctx.fillStyle = '#F1F5F9';
      rr(ctx, sx - 12, sy - 5, 36, 4.8, 2);
      ctx.fill();
      ctx.fillStyle = shadeHex(topColor, 20);
      ctx.fillRect(sx + 2, sy - 11, 10, 3);
    }
  };

  if (pose === 'sit_bed' || pose === 'sit_couch') {
    drawShadedLimb(ctx, -10, hipY, 34, hipY + 2, 22, shadeHex(pantsColor, -18), isGhost, ghostPal);
    drawShadedLimb(ctx, 34, hipY + 4, 36, -12, 18, shadeHex(pantsColor, -14), isGhost, ghostPal);
    drawSneaker(34, -2, true);
    drawShadedLimb(ctx, 6, hipY, 44, hipY + 2, 23, pantsColor, isGhost, ghostPal);
    drawShadedLimb(ctx, 44, hipY + 4, 48, -10, 19, pantsColor, isGhost, ghostPal);
    drawSneaker(46, -2, false);
  } else {
    const stride = walkPhase * 28;
    const kneeLift = Math.max(0, -walkPhase) * 8;
    // Back leg
    drawShadedLimb(ctx, -11, hipY, -13 - stride * 0.45, -45, 22, shadeHex(pantsColor, -22), isGhost, ghostPal);
    drawShadedLimb(ctx, -13 - stride * 0.45, -45, -12 - stride, -11, 18, shadeHex(pantsColor, -18), isGhost, ghostPal);
    drawSneaker(-12 - stride, -2, true);
    // Front leg
    drawShadedLimb(ctx, 11, hipY, 13 + stride * 0.48, -45 - kneeLift, 23, pantsColor, isGhost, ghostPal);
    drawShadedLimb(ctx, 13 + stride * 0.48, -45 - kneeLift, 14 + stride, -11, 19, pantsColor, isGhost, ghostPal);
    drawSneaker(14 + stride, -2, false);
  }

  // ---- TORSO + ARMS + HEAD GROUP ----
  ctx.save();
  ctx.translate(0, hipY + breath);
  ctx.rotate(torsoLean);

  // Back arm (left side of 3/4 torso)
  const backHandX =
    pose === 'celebrate' ? -44 : pose === 'walk' ? -30 - walkPhase * 20 : -34;
  const backHandY =
    pose === 'celebrate' ? -136 : pose === 'reach' ? -58 : -14 + Math.sin(t * 2) * 2;
  if (effectiveProp === 'balon') {
    // Arm tucked naturally around soccer ball against hip
    drawShadedLimb(ctx, -28, -72, -38, -40, 15, shadeHex(topColor, -22), isGhost, ghostPal);
    drawShadedLimb(ctx, -38, -40, -26, -24, 13, skinColor, isGhost, ghostPal);
    drawHeldPropInHand(ctx, 'balon', -34, -22, isGhost, t);
  } else {
    drawShadedLimb(ctx, -28, -72, backHandX, backHandY, 15, shadeHex(topColor, -22), isGhost, ghostPal);
    ctx.fillStyle = isGhost ? ghostPal.limbMid : skinColor;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(backHandX, backHandY, 7.2, 0, Math.PI * 2);
    ctx.fill();
    if (!isGhost) ctx.stroke();
  }

  // Distinct broad rounded-trapezoid stylized editorial torso
  const torsoGrad = ctx.createLinearGradient(-34, -44, 36, -44);
  if (isGhost) {
    torsoGrad.addColorStop(0, ghostPal.edge);
    torsoGrad.addColorStop(0.5, ghostPal.mid);
    torsoGrad.addColorStop(1, ghostPal.core);
  } else {
    torsoGrad.addColorStop(0, shadeHex(topColor, -34));
    torsoGrad.addColorStop(0.55, topColor);
    torsoGrad.addColorStop(1, shadeHex(topColor, 34));
  }
  ctx.fillStyle = torsoGrad;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.moveTo(-34, -72);
  ctx.quadraticCurveTo(-26, -90, 0, -90);
  ctx.quadraticCurveTo(28, -90, 35, -70);
  ctx.lineTo(27, -2);
  ctx.quadraticCurveTo(0, 7, -27, -2);
  ctx.closePath();
  ctx.fill();
  if (!isGhost) {
    ctx.stroke();
  } else {
    // Soft ethereal edge highlight along shoulders & chest
    ctx.strokeStyle = ghostPal.core;
    ctx.lineWidth = 1.6;
    ctx.globalAlpha *= 0.65;
    ctx.stroke();
    ctx.globalAlpha /= 0.65;
  }

  if (!isGhost) {
    if (outfit === 'futbol') {
      // Athletic jersey with V-collar, side panels, crest & front number
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      ctx.beginPath();
      ctx.moveTo(-32, -68);
      ctx.lineTo(-20, -68);
      ctx.lineTo(-18, -2);
      ctx.lineTo(-26, -2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(-10, -89);
      ctx.lineTo(0, -72);
      ctx.lineTo(10, -89);
      ctx.closePath();
      ctx.fill();
      // Subtle crest shield
      ctx.fillStyle = '#F5C45E';
      rr(ctx, 13, -72, 9, 10, 3);
      ctx.fill();
      // Crisp white shorts band
      ctx.fillStyle = '#F1F5F9';
      rr(ctx, -26, -6, 52, 13, 5);
      ctx.fill();
      if (jerseyNumber) {
        ctx.save();
        ctx.scale(facing, 1);
        ctx.fillStyle = '#FFFFFF';
        ctx.shadowColor = 'rgba(0,0,0,0.4)';
        ctx.shadowBlur = 4;
        ctx.font = '800 26px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(jerseyNumber, 0, -42);
        ctx.shadowBlur = 0;
        ctx.restore();
      }
    } else if (outfit === 'gala' || outfit === 'ejecutivo') {
      // Crisp tailored blazer/tuxedo with front shirt V & bow tie/tie
      ctx.fillStyle = outfit === 'gala' ? '#10121B' : shadeHex(topColor, -24);
      ctx.beginPath();
      ctx.moveTo(-33, -72);
      ctx.quadraticCurveTo(-24, -89, 0, -89);
      ctx.quadraticCurveTo(26, -89, 34, -70);
      ctx.lineTo(27, 4);
      ctx.lineTo(-27, 4);
      ctx.closePath();
      ctx.fill();
      // Crisp white shirt triangle
      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath();
      ctx.moveTo(-11, -88);
      ctx.lineTo(13, -88);
      ctx.lineTo(1, -44);
      ctx.closePath();
      ctx.fill();
      // Silk lapels
      ctx.strokeStyle = outfit === 'gala' ? '#DFB55B' : 'rgba(255,255,255,0.4)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-12, -84);
      ctx.lineTo(0, -42);
      ctx.lineTo(14, -84);
      ctx.stroke();
      // Bow tie or tie
      ctx.fillStyle = outfit === 'gala' ? '#E6B856' : '#C84B59';
      if (outfit === 'gala') {
        rr(ctx, -7, -80, 16, 7, 2.5);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(-2, -79);
        ctx.lineTo(4, -79);
        ctx.lineTo(6, -50);
        ctx.lineTo(1, -44);
        ctx.lineTo(-4, -50);
        ctx.closePath();
        ctx.fill();
      }
    } else if (outfit === 'novela') {
      // Structured long trench coat + turtleneck
      ctx.fillStyle = shadeHex(topColor, -22);
      rr(ctx, -31, -78, 62, 108, 14);
      ctx.fill();
      ctx.fillStyle = '#1B1E2A';
      rr(ctx, -14, -90, 28, 18, 6);
      ctx.fill();
      ctx.fillStyle = shadeHex(topColor, -38);
      rr(ctx, -29, -22, 58, 9, 4);
      ctx.fill();
    } else {
      // Modern oversized color-blocked streetwear hoodie + hood collar + drawstrings + pocket
      ctx.fillStyle = shadeHex(topColor, -30);
      ctx.beginPath();
      ctx.ellipse(0, -85, 24, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      // Front kangaroo pocket
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      rr(ctx, -18, -32, 36, 22, 7);
      ctx.fill();
      // White hoodie drawstrings
      ctx.strokeStyle = 'rgba(255,255,255,0.72)';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-6, -80);
      ctx.lineTo(-7, -56);
      ctx.moveTo(8, -80);
      ctx.lineTo(9, -58);
      ctx.stroke();
      // Ribbed bottom hem
      ctx.fillStyle = shadeHex(topColor, -28);
      rr(ctx, -27, -9, 54, 9, 4);
      ctx.fill();
    }

    // Crisp Trazo9 directional rim light along front-right shoulder & torso
    ctx.strokeStyle = rimRgba;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(22, -84);
    ctx.quadraticCurveTo(33, -72, 26, -12);
    ctx.stroke();
  }

  // ---- NECK ----
  drawShadedLimb(ctx, 0, -86, 1, -108, 15, skinColor, isGhost, ghostPal);

  // ---- FRONT ARM + TRUE IN-HAND PROP GRIPPING ----
  let frontHandX = 34;
  let frontHandY = -12 + Math.sin(t * 2) * 2;
  if (effectiveProp === 'maletin') {
    frontHandX = 36 + walkPhase * 12;
    frontHandY = -16 + Math.abs(walkPhase) * 3;
    drawShadedLimb(ctx, 29, -70, 35 + walkPhase * 6, -42, 16, topColor, isGhost, ghostPal);
    drawShadedLimb(ctx, 35 + walkPhase * 6, -42, frontHandX, frontHandY, 14, skinColor, isGhost, ghostPal);
    drawHeldPropInHand(ctx, 'maletin', frontHandX, frontHandY, isGhost, t);
  } else if (effectiveProp === 'telefono') {
    frontHandX = 38;
    frontHandY = -58;
    drawShadedLimb(ctx, 28, -70, 42, -44, 16, topColor, isGhost, ghostPal);
    drawShadedLimb(ctx, 42, -44, frontHandX, frontHandY, 13, skinColor, isGhost, ghostPal);
    drawHeldPropInHand(ctx, 'telefono', frontHandX + 4, frontHandY - 2, isGhost, t);
  } else if (effectiveProp === 'trofeo') {
    frontHandX = 42;
    frontHandY = -114 + Math.sin(t * 2.2) * 2;
    drawShadedLimb(ctx, 28, -72, 46, -90, 16, topColor, isGhost, ghostPal);
    drawShadedLimb(ctx, 46, -90, frontHandX, frontHandY, 13, skinColor, isGhost, ghostPal);
    drawHeldPropInHand(ctx, 'trofeo', frontHandX, frontHandY, isGhost, t);
  } else if (effectiveProp === 'microfono') {
    frontHandX = 24;
    frontHandY = -88 + Math.sin(t * 3) * 2;
    drawShadedLimb(ctx, 28, -70, 40, -56, 16, topColor, isGhost, ghostPal);
    drawShadedLimb(ctx, 40, -56, frontHandX, frontHandY, 13, skinColor, isGhost, ghostPal);
    drawHeldPropInHand(ctx, 'microfono', frontHandX, frontHandY, isGhost, t);
  } else if (effectiveProp === 'llave' || effectiveProp === 'dinero' || effectiveProp === 'contrato') {
    frontHandX = 44;
    frontHandY = -56 + Math.sin(t * 2.2) * 2;
    drawShadedLimb(ctx, 28, -70, 42, -46, 16, topColor, isGhost, ghostPal);
    drawShadedLimb(ctx, 42, -46, frontHandX, frontHandY, 13, skinColor, isGhost, ghostPal);
    drawHeldPropInHand(ctx, effectiveProp, frontHandX, frontHandY, isGhost, t);
  } else if (pose === 'reach') {
    frontHandX = 64;
    frontHandY = -58 + Math.sin(t * 2) * 3;
    drawShadedLimb(ctx, 28, -70, 46, -56, 16, topColor, isGhost, ghostPal);
    drawShadedLimb(ctx, 46, -56, frontHandX, frontHandY, 13, skinColor, isGhost, ghostPal);
  } else if (pose === 'celebrate') {
    frontHandX = 42;
    frontHandY = -134;
    drawShadedLimb(ctx, 28, -72, 46, -104, 16, topColor, isGhost, ghostPal);
    drawShadedLimb(ctx, 46, -104, frontHandX, frontHandY, 13, skinColor, isGhost, ghostPal);
  } else if (pose === 'sit_couch' || pose === 'sit_bed') {
    frontHandX = 42;
    frontHandY = -22;
    drawShadedLimb(ctx, 26, -68, 30, -34, 16, topColor, isGhost, ghostPal);
    drawShadedLimb(ctx, 30, -34, frontHandX, frontHandY, 13, skinColor, isGhost, ghostPal);
  } else if (pose === 'walk') {
    frontHandX = 30 + walkPhase * 22;
    frontHandY = -16;
    drawShadedLimb(ctx, 28, -70, frontHandX, frontHandY, 16, topColor, isGhost, ghostPal);
  } else {
    drawShadedLimb(ctx, 28, -70, frontHandX, frontHandY, 16, topColor, isGhost, ghostPal);
  }

  // Hand palm circle overlapping prop handle cleanly
  ctx.fillStyle = isGhost ? ghostPal.limbTop : skinColor;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(frontHandX, frontHandY, 7.6, 0, Math.PI * 2);
  ctx.fill();
  if (!isGhost) ctx.stroke();

  // ---- STYLIZED 3/4 HEAD + EXPRESSIVE FACE ("CARITA") ----
  ctx.save();
  ctx.translate(2, -134);
  ctx.rotate(headTilt);

  if (hairStyle === 'long' && !isGhost) {
    const hGrad = ctx.createLinearGradient(-38, -20, 12, 52);
    hGrad.addColorStop(0, shadeHex(hairColor, -24));
    hGrad.addColorStop(1, shadeHex(hairColor, 18));
    ctx.fillStyle = hGrad;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-24, -22);
    ctx.bezierCurveTo(-40, 2, -38, 42, -26, 56);
    ctx.lineTo(24, 52);
    ctx.bezierCurveTo(32, 34, 30, 0, 18, -24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Rounded-jaw editorial 3/4 head silhouette
  const headGrad = ctx.createRadialGradient(12, -10, 4, -4, 4, 42);
  if (isGhost) {
    headGrad.addColorStop(0, ghostPal.core);
    headGrad.addColorStop(0.6, ghostPal.mid);
    headGrad.addColorStop(1, ghostPal.edge);
  } else {
    headGrad.addColorStop(0, shadeHex(skinColor, 26));
    headGrad.addColorStop(0.6, skinColor);
    headGrad.addColorStop(1, shadeHex(skinColor, -42));
  }
  ctx.fillStyle = headGrad;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-27, -30, 56, 58, [26, 26, 24, 24]);
  ctx.fill();
  if (!isGhost) {
    ctx.stroke();
  } else {
    // Soft sculpted hair silhouette + delicate luminous halo rim so the echo reads unmistakably human
    ctx.strokeStyle = ghostPal.core;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = ghostPal.core;
    ctx.beginPath();
    ctx.moveTo(-29, -4);
    ctx.bezierCurveTo(-31, -30, -14, -44, 6, -42);
    ctx.bezierCurveTo(22, -40, 34, -26, 30, -11);
    ctx.bezierCurveTo(22, -20, 6, -24, -12, -19);
    ctx.bezierCurveTo(-20, -16, -25, -10, -29, -4);
    ctx.closePath();
    ctx.fill();
    // Subtle minimalist closed-eye / brow contour glimmer
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(4, -2, 4, Math.PI * 0.15, Math.PI * 0.85);
    ctx.moveTo(15, -2);
    ctx.arc(19, -2, 4, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
  }

  // Left ear peeking out cleanly
  if (!isGhost) {
    ctx.fillStyle = shadeHex(skinColor, -14);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(-28, 3, 6.2, 8.2, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Expressive minimal face (only on real characters, keeps ghosts poetic/ethereal!)
  if (!isGhost) {
    drawEditorialFace(ctx, emotion, t, skinColor, hairColor);
  }

  // Stylized textured hair volume on top (distinct swept quiff / crop)
  if (!isGhost) {
    const capGrad = ctx.createLinearGradient(-32, -46, 30, -8);
    capGrad.addColorStop(0, shadeHex(hairColor, -24));
    capGrad.addColorStop(0.6, hairColor);
    capGrad.addColorStop(1, shadeHex(hairColor, 38));
    ctx.fillStyle = capGrad;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    if (hairStyle === 'swept') {
      ctx.moveTo(-29, 0);
      ctx.bezierCurveTo(-35, -34, -8, -50, 28, -34);
      ctx.quadraticCurveTo(36, -24, 31, -12);
      ctx.quadraticCurveTo(18, -22, 6, -15);
      ctx.quadraticCurveTo(-8, -24, -20, -10);
      ctx.lineTo(-26, 6);
      ctx.closePath();
    } else if (hairStyle === 'long') {
      ctx.moveTo(-29, 2);
      ctx.bezierCurveTo(-34, -34, 14, -48, 31, -14);
      ctx.quadraticCurveTo(18, -22, 4, -14);
      ctx.quadraticCurveTo(-12, -22, -25, -4);
      ctx.closePath();
    } else {
      ctx.moveTo(-28, -2);
      ctx.bezierCurveTo(-32, -36, 18, -46, 30, -16);
      ctx.quadraticCurveTo(12, -24, -4, -18);
      ctx.quadraticCurveTo(-18, -22, -26, -6);
      ctx.closePath();
    }
    ctx.fill();
    ctx.stroke();

    // Soft hair sheen highlight stroke
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-12, -32);
    ctx.quadraticCurveTo(6, -38, 19, -28);
    ctx.stroke();
  }

  ctx.restore();
  ctx.restore();
  ctx.restore();
}

function drawBackViewCharacter(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  topColor: string,
  skinColor: string,
  hairColor: string,
  blurPx = 0
) {
  ctx.save();
  if (blurPx > 0.25) ctx.filter = `blur(${blurPx.toFixed(1)}px)`;
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  const tg = ctx.createLinearGradient(-68, 0, 68, 0);
  tg.addColorStop(0, shadeHex(topColor, -34));
  tg.addColorStop(0.5, shadeHex(topColor, 20));
  tg.addColorStop(1, shadeHex(topColor, -30));
  ctx.fillStyle = tg;
  ctx.strokeStyle = 'rgba(12, 14, 22, 0.42)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-68, -42);
  ctx.quadraticCurveTo(-52, -70, 0, -70);
  ctx.quadraticCurveTo(52, -70, 68, -42);
  ctx.lineTo(48, 62);
  ctx.quadraticCurveTo(0, 68, -48, 62);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Hood / jacket collar fold on back
  ctx.fillStyle = shadeHex(topColor, -26);
  ctx.beginPath();
  ctx.ellipse(0, -68, 30, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = shadeHex(skinColor, -18);
  rr(ctx, -14, -96, 28, 32, 8);
  ctx.fill();

  // Rounded ears on back view matching new character
  ctx.fillStyle = shadeHex(skinColor, -16);
  ctx.beginPath();
  ctx.ellipse(-31, -118, 6, 8, 0, 0, Math.PI * 2);
  ctx.ellipse(31, -118, 6, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  const hg = ctx.createRadialGradient(-8, -130, 6, 0, -122, 38);
  hg.addColorStop(0, shadeHex(hairColor, 26));
  hg.addColorStop(1, shadeHex(hairColor, -24));
  ctx.fillStyle = hg;
  ctx.beginPath();
  ctx.roundRect(-31, -152, 62, 58, [30, 30, 18, 18]);
  ctx.fill();
  ctx.restore();
}

function drawTopDownPerson(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  angle: number,
  topColor: string,
  skinColor: string,
  hairColor: string,
  isGhost = false,
  ghostPal: GhostPalette = GHOST_PALETTES.violeta
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);

  if (isGhost) {
    ctx.globalAlpha = 0.72;
    const g = ctx.createRadialGradient(0, 0, 6, 0, 0, 62);
    g.addColorStop(0, ghostPal.aura0);
    g.addColorStop(1, 'transparent');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 62, 0, Math.PI * 2);
    ctx.fill();
  }

  const sg = ctx.createLinearGradient(-34, 0, 34, 0);
  if (isGhost) {
    sg.addColorStop(0, ghostPal.mid);
    sg.addColorStop(1, ghostPal.core);
  } else {
    sg.addColorStop(0, shadeHex(topColor, -34));
    sg.addColorStop(0.5, shadeHex(topColor, 26));
    sg.addColorStop(1, shadeHex(topColor, -24));
  }
  ctx.fillStyle = sg;
  rr(ctx, -38, -16, 76, 32, 16);
  ctx.fill();

  ctx.fillStyle = isGhost ? ghostPal.core : skinColor;
  ctx.beginPath();
  ctx.arc(0, -4, 18, 0, Math.PI * 2);
  ctx.fill();
  if (!isGhost) {
    ctx.fillStyle = hairColor;
    ctx.beginPath();
    ctx.arc(0, 0, 17, Math.PI * 0.85, Math.PI * 2.15);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Word-by-word glowing karaoke captions synchronized cleanly across scene progress.
 */
function drawCineWordCaptions(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  text: string,
  localProgress: number,
  localT: number,
  wordTimings: [number, number][] | undefined,
  theme: AtmosphereTheme,
  position: 'arriba' | 'centro',
  glowEnabled: boolean
) {
  const clean = (text || '').replace(/\*/g, '').trim();
  if (!clean) return;
  const words = clean.split(/\s+/).filter(Boolean);
  if (!words.length) return;

  let activeIdx = 0;
  let visibleCount = 1;
  if (wordTimings && wordTimings.length === words.length) {
    // Exact millisecond-locked word-by-word sync from analyzed voiceover waveform!
    let found = 0;
    for (let i = 0; i < wordTimings.length; i++) {
      if (localT >= wordTimings[i][0] - 0.03) {
        found = i;
      } else {
        break;
      }
    }
    activeIdx = found;
    visibleCount = Math.min(words.length, found + 1);
  } else {
    const revealFloat = clamp(localProgress * 1.1, 0, 1) * words.length;
    visibleCount = Math.max(1, Math.min(words.length, Math.ceil(revealFloat)));
    activeIdx = Math.min(words.length - 1, visibleCount - 1);
  }

  // Exact viral pacing learned from 1M+ view Shorts: display max 6 words per chunk (2 short lines)
  const chunkSize = 6;
  const chunkStart = Math.floor(activeIdx / chunkSize) * chunkSize;
  const chunkWords = words
    .slice(chunkStart, chunkStart + chunkSize)
    .map((word, offset) => ({ word, idx: chunkStart + offset }));

  const fontSize = Math.round(w * (chunkWords.length > 5 ? 0.058 : 0.064));
  ctx.save();
  ctx.font = `800 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
  ctx.textBaseline = 'middle';

  const maxW = w * 0.84;
  const spaceW = ctx.measureText(' ').width * 1.16;
  const lines: { word: string; idx: number }[][] = [];
  let current: { word: string; idx: number }[] = [];
  let curW = 0;

  chunkWords.forEach(({ word, idx }) => {
    const ww = ctx.measureText(word).width;
    if (current.length > 0 && curW + spaceW + ww > maxW) {
      lines.push(current);
      current = [{ word, idx }];
      curW = ww;
    } else {
      curW += (current.length > 0 ? spaceW : 0) + ww;
      current.push({ word, idx });
    }
  });
  if (current.length) lines.push(current);

  const lineH = fontSize * 1.38;
  const totalH = (lines.length - 1) * lineH;
  const baseY = position === 'centro' ? h * 0.44 - totalH * 0.5 : h * 0.14;

  lines.forEach((line, li) => {
    const lineW =
      line.reduce((acc, it) => acc + ctx.measureText(it.word).width, 0) +
      Math.max(0, line.length - 1) * spaceW;
    let cx = w * 0.5 - lineW * 0.5;
    const cy = baseY + li * lineH;

    line.forEach((item) => {
      const ww = ctx.measureText(item.word).width;
      const isShown = item.idx < visibleCount;
      const isActive = item.idx === activeIdx;

      if (isShown) {
        if (isActive) {
          // Trazo9 signature editorial underline bar (cleanly distinct from reference pill)
          if (glowEnabled) {
            ctx.fillStyle = `rgba(${theme.accentRgb}, 0.22)`;
            rr(ctx, cx - 6, cy - fontSize * 0.56, ww + 12, fontSize * 1.12, 6);
            ctx.fill();
          }
          ctx.fillStyle = theme.accentHex;
          rr(ctx, cx - 3, cy + fontSize * 0.48, ww + 6, Math.max(4, fontSize * 0.14), 3);
          ctx.fill();
        }
        ctx.shadowColor = 'rgba(0,0,0,0.82)';
        ctx.shadowBlur = glowEnabled ? 14 : 6;
        ctx.fillStyle = isActive ? '#FFFFFF' : 'rgba(244,246,252,0.86)';
        ctx.textAlign = 'left';
        ctx.fillText(item.word, cx, cy);
        ctx.shadowBlur = 0;
      }
      cx += ww + spaceW;
    });
  });
  ctx.restore();
}

function getCameraTransform(
  camera: StoryScene['camera'],
  w: number,
  h: number,
  localT: number,
  localProgress: number
): { zoom: number; shiftX: number; shiftY: number } {
  const p = easeOutCubic(localProgress);
  const smooth = easeInOutQuad(localProgress);

  let zoom = 1.0 + smooth * 0.08;
  let shiftX = 0;
  let shiftY = Math.sin(localProgress * Math.PI) * -h * 0.008;

  switch (camera) {
    case 'zoom-in':
      zoom = 1.0 + smooth * 0.22;
      break;
    case 'zoom-out':
      zoom = 1.26 - p * 0.26;
      break;
    case 'punch-zoom': {
      const punch = localT < 0.22 ? easeOutCubic(localT / 0.22) * 0.2 : 0.14 + smooth * 0.08;
      zoom = 1.0 + punch;
      if (localT < 0.16) {
        const decay = 1 - localT / 0.16;
        shiftX = Math.sin(localT * 95) * w * 0.008 * decay;
      }
      break;
    }
    case 'impacto': {
      const hit = Math.min(1, localProgress * 4);
      zoom = 1.0 + hit * 0.16 + smooth * 0.04;
      if (localT < 0.22) {
        const decay = 1 - localT / 0.22;
        shiftX = Math.sin(localT * 88) * w * 0.012 * decay;
        shiftY = Math.cos(localT * 74) * h * 0.006 * decay;
      }
      break;
    }
    case 'enfoqueA':
      zoom = 1.18 + smooth * 0.08;
      shiftX = w * 0.11;
      break;
    case 'enfoqueB':
      zoom = 1.18 + smooth * 0.08;
      shiftX = -w * 0.11;
      break;
    case 'paneo-izq':
      zoom = 1.12;
      shiftX = w * (0.055 - smooth * 0.11);
      break;
    case 'paneo-der':
      zoom = 1.12;
      shiftX = w * (-0.055 + smooth * 0.11);
      break;
    case 'zoom':
      zoom = 1.02 + smooth * 0.12;
      break;
    case 'normal':
    default:
      zoom = 1.0 + Math.sin(localProgress * Math.PI) * 0.05 + smooth * 0.02;
      break;
  }

  return { zoom, shiftX, shiftY };
}

/**
 * Modular Cine Perfil composer supporting 14 distinct symbolic shots,
 * 5 cohesive lighting atmospheres, 3 ghost variants & high-retention cameras.
 */
export function renderCinemaProfileFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  story: StorySettings,
  scene: StoryScene,
  index: number,
  localT: number,
  localProgress: number,
  _palette: ColorPalette
) {
  const s = w / 540;
  const atmosphereId: CineAtmosphereId = story.atmosphere || 'melancolico';
  const theme = ATMOSPHERE_THEMES[atmosphereId] || ATMOSPHERE_THEMES.melancolico;
  const ghostColor: GhostColorId =
    story.ghostColor || (atmosphereId === 'hollywood' ? 'dorado' : atmosphereId === 'ciencia' ? 'cian' : 'violeta');
  const ghostPal = GHOST_PALETTES[ghostColor] || GHOST_PALETTES.violeta;
  const blurScale = story.cineBlurIntensity ?? 1.0;

  const topA = story.colorA || (atmosphereId === 'hollywood' ? '#D6A461' : '#7EB5A6');
  const topB = story.colorB || '#D89F80';
  const skinA = story.skinColorA || '#E4B896';
  const skinB = story.skinColorB || '#EAC4A6';
  const hairA = story.hairColorA || '#282026';
  const hairB = story.hairColorB || '#3D2A24';
  const outfit: OutfitArchetype = story.outfit || 'casual';
  const pantsMain = outfit === 'futbol' ? '#F1F5F9' : '#1E222E';

  const cam = getCameraTransform(scene.camera, w, h, localT, localProgress);

  ctx.save();
  ctx.translate(w * 0.5, h * 0.54);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-w * 0.5 + cam.shiftX, -h * 0.54 + cam.shiftY);

  const shot = scene.backdrop;
  const activeHeldProp = resolveSceneHeldProp(scene);

  const renderedCustomPack = renderCustomScenePackFrame({
    ctx,
    w,
    h,
    s,
    t,
    localT,
    localProgress,
    scene,
    story,
    shot,
    topA,
    topB,
    skinA,
    hairA,
    outfit,
    pantsMain,
    activeHeldProp,
    ghostPal: {
      solidHex: ghostPal.solidHex,
      glowRgba: ghostPal.aura0,
      coreRgba: ghostPal.core,
    },
    drawMainCharacter: (opt) =>
      drawProfileCharacter({
        ctx,
        x: opt.x,
        y: opt.y,
        scale: opt.scale,
        facing: opt.facing,
        topColor: topA,
        pantsColor: pantsMain,
        skinColor: skinA,
        hairColor: hairA,
        pose: mapScenePoseToProfilePose(opt.pose),
        outfit,
        isGhost: opt.isGhost,
        ghostColor,
        rimRgba: theme.rimRgba,
        t,
        blurPx: 0,
        jerseyNumber: story.jerseyNumberA,
        emotion: opt.emotion,
        heldProp: opt.heldProp,
      }),
    drawTrophy: (x, y, scaleFactor, glowAlpha) =>
      drawDetailedTrophy(ctx, x, y, scaleFactor, t, glowAlpha),
  });

  if (renderedCustomPack) {
    // Escenario exclusivo renderizado por /src/engine/scenePacks/
  } else if (shot === 'ventana_lluvia') {
    // ICONIC EMOTIONAL OUTRO: Over-the-shoulder rain-streaked night window + bokeh city lights
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#0D0B18');
    sky.addColorStop(0.55, '#1D1830');
    sky.addColorStop(1, '#2D2036');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Distant softly glowing city bokeh skyline behind glass
    ctx.save();
    if (blurScale > 0.1) ctx.filter = `blur(${(6 * blurScale).toFixed(1)}px)`;
    const skyline = [
      [0.02, 0.42, 0.18, 0.46],
      [0.22, 0.31, 0.2, 0.57],
      [0.45, 0.39, 0.17, 0.49],
      [0.64, 0.27, 0.21, 0.61],
      [0.86, 0.36, 0.16, 0.52],
    ];
    skyline.forEach(([bx, by, bw, bh], i) => {
      ctx.fillStyle = shadeHex(theme.bgTop, 10 + i * 2);
      ctx.fillRect(w * bx, h * by, w * bw, h * bh);
      for (let r = 0; r < 6; r++) {
        for (let c = 0; c < 3; c++) {
          if ((i * 5 + r * 3 + c) % 4 === 0) {
            ctx.fillStyle = (r + c) % 2 === 0 ? 'rgba(255, 224, 152, 0.62)' : `rgba(${theme.accentRgb}, 0.45)`;
            ctx.fillRect(
              w * (bx + 0.028 + c * 0.052),
              h * (by + 0.045 + r * 0.068),
              w * 0.024,
              h * 0.022
            );
          }
        }
      }
    });
    // Soft floating bokeh orbs
    for (let i = 0; i < 12; i++) {
      const ox = w * ((i * 0.19 + 0.08) % 1);
      const oy = h * (0.34 + ((i * 0.13) % 0.42));
      const rad = (12 + (i % 4) * 9) * s;
      const og = ctx.createRadialGradient(ox, oy, 2, ox, oy, rad);
      og.addColorStop(
        0,
        i % 3 === 0 ? 'rgba(255, 214, 138, 0.36)' : `rgba(${theme.lightRgb}, 0.26)`
      );
      og.addColorStop(1, 'transparent');
      ctx.fillStyle = og;
      ctx.beginPath();
      ctx.arc(ox, oy, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Vertical falling rain streaks outside glass + glistening droplet trails
    ctx.save();
    for (let i = 0; i < 46; i++) {
      const rx = ((i * 59.7 + Math.sin(i * 1.9) * 18) % w + w) % w;
      const speed = 280 + (i % 5) * 95;
      const ry = ((i * 107.3 + t * speed) % (h * 0.96));
      const len = (24 + (i % 4) * 16) * s;
      ctx.strokeStyle = i % 5 === 0 ? 'rgba(255, 240, 210, 0.38)' : 'rgba(218, 226, 255, 0.24)';
      ctx.lineWidth = (i % 6 === 0 ? 2.1 : 1.2) * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 2 * s, ry + len);
      ctx.stroke();
      if (i % 7 === 0) {
        ctx.fillStyle = 'rgba(255,255,255,0.42)';
        ctx.beginPath();
        ctx.arc(rx - 2 * s, ry + len, 2.3 * s, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // Static glistening condensation beads + delicate diagonal glass reflection streak
    ctx.save();
    for (let i = 0; i < 28; i++) {
      const dx = ((i * 83.7 + 19) % (w * 0.9)) + w * 0.05;
      const dy = h * (0.14 + ((i * 0.17) % 0.62));
      const dr = (1.6 + (i % 4) * 1.1) * s;
      ctx.fillStyle = 'rgba(235, 242, 255, 0.22)';
      ctx.beginPath();
      ctx.arc(dx, dy, dr, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.beginPath();
      ctx.arc(dx - dr * 0.3, dy - dr * 0.3, dr * 0.32, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255, 255, 255, 0.032)';
    ctx.beginPath();
    ctx.moveTo(w * 0.12, 0);
    ctx.lineTo(w * 0.26, 0);
    ctx.lineTo(w * 0.06, h * 0.78);
    ctx.lineTo(-w * 0.04, h * 0.78);
    ctx.closePath();
    ctx.fill();
    // Subtle fogged condensation mist along lower window edge
    const mist = ctx.createLinearGradient(0, h * 0.66, 0, h * 0.78);
    mist.addColorStop(0, 'transparent');
    mist.addColorStop(1, 'rgba(180, 194, 225, 0.14)');
    ctx.fillStyle = mist;
    ctx.fillRect(0, h * 0.66, w, h * 0.12);
    ctx.restore();

    // Center window mullion bar + subtle dark room edges + detailed sill
    ctx.fillStyle = 'rgba(10, 9, 16, 0.94)';
    ctx.fillRect(w * 0.492, 0, 10 * s, h * 0.8);
    ctx.fillRect(0, h * 0.44, w, 6 * s);
    ctx.fillRect(0, 0, w * 0.04, h * 0.82);
    ctx.fillRect(w * 0.96, 0, w * 0.04, h * 0.82);
    ctx.fillRect(0, h * 0.78, w, h * 0.22);
    // Faint wet sheen along window sill + inner latch handle
    ctx.fillStyle = `rgba(${theme.lightRgb}, 0.22)`;
    ctx.fillRect(0, h * 0.778, w, 4 * s);
    ctx.fillStyle = 'rgba(140, 148, 175, 0.35)';
    rr(ctx, w * 0.474, h * 0.51, 5 * s, 26 * s, 2);
    ctx.fill();

    // Soft cool/warm backlight halo behind foreground silhouette
    const halo = ctx.createRadialGradient(w * 0.5, h * 0.76, 16, w * 0.5, h * 0.74, w * 0.36);
    halo.addColorStop(0, `rgba(${theme.lightRgb}, 0.22)`);
    halo.addColorStop(1, 'transparent');
    ctx.fillStyle = halo;
    ctx.fillRect(0, h * 0.42, w, h * 0.58);

    // Over-the-shoulder protagonist gazing quietly out the rainy window
    drawBackViewCharacter(ctx, w * 0.5, h * 0.87, s * 1.92, topA, skinA, hairA, 0);
  } else if (shot === 'puerta_luz') {
    // ICONIC TURNING POINT / FAREWELL: Dark room with warm golden doorway light shaft + stretched shadow
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#0E0B14');
    bg.addColorStop(0.68, '#1B1626');
    bg.addColorStop(1, '#120E19');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle interior wall frames & minimal sconce
    ctx.fillStyle = 'rgba(255,255,255,0.03)';
    rr(ctx, w * 0.08, h * 0.34, w * 0.22, h * 0.16, 6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.07)';
    ctx.lineWidth = 2;
    ctx.stroke();
    rr(ctx, w * 0.34, h * 0.38, w * 0.16, h * 0.12, 6);
    ctx.stroke();

    // Door opening smoothly with scene progress
    const openP = easeOutCubic(clamp(localProgress * 1.35 + 0.18, 0.2, 1));
    const doorX = w * 0.62;
    const doorY = h * 0.28;
    const doorW = w * 0.28;
    const doorH = h * 0.49;

    // Bright warm amber light spilling through the doorway
    const glowGrad = ctx.createLinearGradient(doorX, doorY, doorX, doorY + doorH);
    glowGrad.addColorStop(0, '#FFF1C6');
    glowGrad.addColorStop(0.6, '#F7C97A');
    glowGrad.addColorStop(1, '#E29E56');
    ctx.fillStyle = glowGrad;
    ctx.fillRect(doorX, doorY, doorW, doorH);

    // Long dramatic floor light beam stretching diagonally across the dark room
    const beam = ctx.createLinearGradient(doorX + doorW * 0.5, doorY + doorH, w * 0.08, h);
    beam.addColorStop(0, 'rgba(255, 224, 152, 0.52)');
    beam.addColorStop(0.5, 'rgba(255, 200, 120, 0.18)');
    beam.addColorStop(1, 'transparent');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(doorX, doorY + doorH);
    ctx.lineTo(doorX + doorW, doorY + doorH);
    ctx.lineTo(w * 0.58, h);
    ctx.lineTo(-w * 0.06, h);
    ctx.closePath();
    ctx.fill();

    // Wooden floor planks with perspective converging lines & baseboard molding
    ctx.fillStyle = 'rgba(20, 14, 24, 0.45)';
    for (let y = h * 0.77; y < h; y += h * 0.048) {
      ctx.fillRect(0, y, w, 1.5);
    }
    ctx.strokeStyle = 'rgba(255, 210, 145, 0.07)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i <= 6; i++) {
      ctx.beginPath();
      ctx.moveTo(w * (0.1 + i * 0.13), h * 0.77);
      ctx.lineTo(w * (-0.35 + i * 0.28), h);
      ctx.stroke();
    }
    ctx.fillStyle = '#1E1722';
    ctx.fillRect(0, h * 0.758, w * 0.62, h * 0.014);
    ctx.fillRect(doorX + doorW, h * 0.758, w * 0.15, h * 0.014);

    // Recessed door casing frame molding
    ctx.strokeStyle = '#3D2B24';
    ctx.lineWidth = 6 * s;
    ctx.strokeRect(doorX - 3 * s, doorY - 3 * s, doorW + 6 * s, doorH + 3 * s);

    // Swinging door leaf (perspective narrowing as it swings open) + brass doorknob
    const leafW = doorW * (1 - openP * 0.78);
    ctx.fillStyle = '#332422';
    ctx.fillRect(doorX + doorW - leafW, doorY, leafW, doorH);
    if (leafW > 18 * s) {
      ctx.strokeStyle = 'rgba(255, 215, 160, 0.12)';
      ctx.lineWidth = 1.5 * s;
      ctx.strokeRect(doorX + doorW - leafW + 6 * s, doorY + 18 * s, leafW - 12 * s, doorH * 0.36);
      ctx.strokeRect(doorX + doorW - leafW + 6 * s, doorY + doorH * 0.52, leafW - 12 * s, doorH * 0.38);
      ctx.fillStyle = '#F2C96B';
      ctx.beginPath();
      ctx.arc(doorX + doorW - leafW + 10 * s, doorY + doorH * 0.54, 4 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255, 226, 170, 0.25)';
    ctx.lineWidth = 2;
    ctx.strokeRect(doorX, doorY, doorW, doorH);

    // Quiet golden glow aura framing the doorway top
    const doorAura = ctx.createRadialGradient(doorX + doorW * 0.45, doorY + doorH * 0.45, 16, doorX + doorW * 0.45, doorY + doorH * 0.45, w * 0.42);
    doorAura.addColorStop(0, 'rgba(255, 224, 152, 0.28)');
    doorAura.addColorStop(1, 'transparent');
    ctx.fillStyle = doorAura;
    ctx.fillRect(0, 0, w, h);

    // Long stretched shadow cast across the floor by the hero
    ctx.fillStyle = 'rgba(8, 5, 14, 0.58)';
    ctx.beginPath();
    ctx.moveTo(w * 0.31, h * 0.8);
    ctx.lineTo(w * 0.38, h * 0.8);
    ctx.lineTo(w * 0.02, h * 0.96);
    ctx.lineTo(-w * 0.08, h * 0.92);
    ctx.closePath();
    ctx.fill();

    // Protagonist pausing at threshold looking toward the warm light
    drawProfileCharacter({
      ctx,
      x: w * 0.34,
      y: h * 0.8,
      scale: s * 1.28,
      facing: 1,
      topColor: topA,
      pantsColor: pantsMain,
      skinColor: skinA,
      hairColor: hairA,
      pose: scene.poseA === 'caminar' ? 'walk' : scene.emotionA === 'triste' ? 'slouch' : 'stand',
      outfit,
      rimRgba: 'rgba(255, 232, 170, 0.72)',
      t,
      jerseyNumber: outfit === 'futbol' ? story.jerseyNumberA : undefined,
      emotion: scene.emotionA,
      heldProp: activeHeldProp,
    });

    // Optional soft fading echo silhouette inside the golden doorway (only on reflective emotions)
    if (scene.emotionA === 'triste' || scene.emotionA === 'pensando' || scene.poseA === 'pensar') {
      const ghostA = 0.28 + 0.16 * Math.sin(t * 2.1);
      drawProfileCharacter({
        ctx,
        x: doorX + doorW * 0.48,
        y: h * 0.78,
        scale: s * 1.18,
        facing: -1,
        topColor: '#FFF5DA',
        pantsColor: '#FFF5DA',
        skinColor: '#FFF5DA',
        hairColor: '#FFF5DA',
        pose: 'stand',
        isGhost: true,
        ghostAlpha: ghostA,
        ghostColor: 'dorado',
        t: t + 0.6,
      });
    }
  } else if (shot === 'espejo_noche') {
    // MOODY OVER-THE-SHOULDER BATHROOM MIRROR + VANITY BAR + PASSING GHOST ECHO
    const tileBg = ctx.createLinearGradient(0, 0, 0, h);
    tileBg.addColorStop(0, '#14111E');
    tileBg.addColorStop(0.65, '#1E1A2B');
    tileBg.addColorStop(1, '#0F0C16');
    ctx.fillStyle = tileBg;
    ctx.fillRect(0, 0, w, h);

    // Subtle dark bathroom tile grid
    ctx.strokeStyle = 'rgba(255,255,255,0.04)';
    ctx.lineWidth = 1.2;
    for (let x = 0; x < w; x += w * 0.14) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h * 0.8);
      ctx.stroke();
    }
    for (let y = 0; y < h * 0.8; y += h * 0.08) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Glowing overhead vanity tube light
    const lightPool = ctx.createRadialGradient(w * 0.5, h * 0.25, 10, w * 0.5, h * 0.38, w * 0.48);
    lightPool.addColorStop(0, `rgba(${theme.lightRgb}, 0.44)`);
    lightPool.addColorStop(1, 'transparent');
    ctx.fillStyle = lightPool;
    ctx.fillRect(0, 0, w, h * 0.78);
    ctx.fillStyle = `rgba(${theme.lightRgb}, 0.94)`;
    rr(ctx, w * 0.36, h * 0.23, w * 0.28, 9 * s, 5);
    ctx.fill();

    // Mirror frame
    const mx = w * 0.14;
    const my = h * 0.27;
    const mw = w * 0.72;
    const mh = h * 0.46;
    ctx.fillStyle = '#1B1A26';
    rr(ctx, mx, my, mw, mh, 18);
    ctx.fill();
    ctx.strokeStyle = '#4B475C';
    ctx.lineWidth = 8 * s;
    ctx.stroke();

    // Inside mirror reflection
    ctx.save();
    rr(ctx, mx + 6, my + 6, mw - 12, mh - 12, 14);
    ctx.clip();

    // Soft glass vertical reflection streak
    ctx.fillStyle = 'rgba(255,255,255,0.035)';
    ctx.beginPath();
    ctx.moveTo(mx + mw * 0.14, my);
    ctx.lineTo(mx + mw * 0.32, my);
    ctx.lineTo(mx + mw * 0.08, my + mh);
    ctx.lineTo(mx - mw * 0.1, my + mh);
    ctx.closePath();
    ctx.fill();

    // Passing translucent ghost silhouette behind reflection
    const ghostX = mx + mw * (0.15 + localProgress * 0.18);
    const ghostAlpha = Math.sin(clamp(localProgress * 1.1, 0, 1) * Math.PI) * 0.42;
    if (ghostAlpha > 0.03) {
      drawProfileCharacter({
        ctx,
        x: ghostX,
        y: my + mh * 0.94,
        scale: s * 1.08,
        facing: 1,
        topColor: ghostPal.solidHex,
        pantsColor: ghostPal.solidHex,
        skinColor: ghostPal.solidHex,
        hairColor: ghostPal.solidHex,
        pose: 'walk',
        isGhost: true,
        ghostAlpha,
        ghostColor,
        t: t + 0.5,
      });
    }

    // Real mirrored 3/4 front face looking right back at himself in the mirror!
    drawProfileCharacter({
      ctx,
      x: w * 0.5,
      y: my + mh * 1.18,
      scale: s * 1.48,
      facing: 1,
      topColor: topA,
      pantsColor: pantsMain,
      skinColor: skinA,
      hairColor: hairA,
      pose: 'stand',
      outfit,
      rimRgba: theme.rimRgba,
      t,
      blurPx: 0.4,
      emotion: scene.emotionA,
      heldProp: 'ninguno',
    });
    ctx.restore();

    // Clean ceramic sink counter, chrome faucet curve & soap dispenser tucked cleanly on edge
    ctx.fillStyle = '#ECEAF2';
    rr(ctx, w * 0.2, h * 0.725, w * 0.6, h * 0.072, 28);
    ctx.fill();
    ctx.fillStyle = '#D6D3E0';
    rr(ctx, w * 0.24, h * 0.742, w * 0.52, h * 0.032, 14);
    ctx.fill();
    // Chrome curved faucet + side handles
    ctx.fillStyle = '#9CA3AF';
    rr(ctx, w * 0.486, h * 0.678, w * 0.028, h * 0.052, 6);
    ctx.fill();
    ctx.fillStyle = '#CBD5E1';
    rr(ctx, w * 0.488, h * 0.678, w * 0.01, h * 0.048, 3);
    ctx.fill();
    ctx.fillStyle = '#6B7280';
    rr(ctx, w * 0.435, h * 0.708, w * 0.028, h * 0.02, 4);
    ctx.fill();
    rr(ctx, w * 0.537, h * 0.708, w * 0.028, h * 0.02, 4);
    ctx.fill();
    // Subtle amber soap bottle on right counter edge
    ctx.fillStyle = '#3B2824';
    rr(ctx, w * 0.69, h * 0.672, w * 0.048, h * 0.058, 7);
    ctx.fill();
    ctx.fillStyle = '#D6D3E0';
    rr(ctx, w * 0.706, h * 0.654, w * 0.016, h * 0.02, 3);
    ctx.fill();

    // Slightly blurred foreground shoulders for authentic camera depth
    drawBackViewCharacter(ctx, w * 0.5, h * 0.91, s * 1.9, topA, skinA, hairA, 3.2 * blurScale);
  } else if (shot === 'alfombra_roja') {
    // HOLLYWOOD RED CARPET: MASSIVE PACKED PAPARAZZI CROWD, 5 SWEEPING SPOTLIGHTS & EXPLOSIVE FLASHES
    const bg = ctx.createLinearGradient(0, 0, 0, h * 0.72);
    bg.addColorStop(0, '#09050B');
    bg.addColorStop(0.5, '#1D0D16');
    bg.addColorStop(1, '#240B11');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Warm distant venue backdrop wall glow + shimmering bokeh lights
    const venueGlow = ctx.createRadialGradient(w * 0.5, h * 0.56, 18, w * 0.5, h * 0.56, w * 0.65);
    venueGlow.addColorStop(0, 'rgba(255, 198, 122, 0.24)');
    venueGlow.addColorStop(0.55, `rgba(${theme.accentRgb}, 0.14)`);
    venueGlow.addColorStop(1, 'transparent');
    ctx.fillStyle = venueGlow;
    ctx.fillRect(0, 0, w, h * 0.78);

    // 5 dramatic crisscrossing overhead spotlights with volumetric haze
    [0.06, 0.27, 0.5, 0.73, 0.94].forEach((bx, i) => {
      const sway = Math.sin(t * (0.95 + (i % 2) * 0.35) + i * 1.45) * w * 0.18;
      const sx = w * bx;
      const cone = ctx.createLinearGradient(sx, 0, sx + sway, h * 0.88);
      cone.addColorStop(0, i % 2 === 0 ? 'rgba(255, 244, 210, 0.42)' : `rgba(${theme.lightRgb}, 0.36)`);
      cone.addColorStop(0.6, i % 2 === 0 ? 'rgba(255, 218, 150, 0.13)' : `rgba(${theme.accentRgb}, 0.1)`);
      cone.addColorStop(1, 'transparent');
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.moveTo(sx - w * 0.025, 0);
      ctx.lineTo(sx + w * 0.025, 0);
      ctx.lineTo(sx + sway + w * 0.22, h * 0.88);
      ctx.lineTo(sx + sway - w * 0.22, h * 0.88);
      ctx.closePath();
      ctx.fill();
      // Hot lamp housing flare at top
      ctx.fillStyle = '#FFF9E6';
      ctx.beginPath();
      ctx.arc(sx, 6 * s, 9 * s, 0, Math.PI * 2);
      ctx.fill();
    });

    // MASSIVE 3-TIER PACKED PAPARAZZI CROWD (55 spectators with raised DSLRs & glowing phones — zero ctx.filter lag!)
    const drawCrowdRow = (count: number, yBase: number, headR: number, shade: string, hazeAlpha: number) => {
      ctx.save();
      for (let i = 0; i < count; i++) {
        const seed = i * 17.3 + yBase;
        const px = ((i + 0.5) / count) * w * 1.08 - w * 0.04 + Math.sin(seed) * w * 0.012;
        const bob = Math.sin(t * 2.8 + i * 1.7) * 2.5 * s;
        const py = yBase + Math.cos(seed * 1.9) * h * 0.016 + bob;
        ctx.fillStyle = shade;
        ctx.beginPath();
        ctx.arc(px, py, headR, 0, Math.PI * 2);
        ctx.fill();
        rr(ctx, px - headR * 1.32, py + headR * 0.72, headR * 2.64, h * 0.18, headR * 0.6);
        ctx.fill();
        // Raised arms holding cameras or glowing smartphone screens!
        if ((i + Math.round(yBase)) % 2 === 0) {
          const armX = px + (i % 4 < 2 ? -headR * 0.95 : headR * 0.95);
          const armY = py - headR * (0.65 + (i % 3) * 0.35);
          ctx.fillStyle = shade;
          ctx.fillRect(armX - 3 * s, armY, 6 * s, headR * 1.7);
          const isPhone = i % 3 !== 0;
          ctx.fillStyle = isPhone ? 'rgba(220, 238, 255, 0.78)' : '#1C1B22';
          rr(ctx, armX - (isPhone ? 5 : 8) * s, armY - (isPhone ? 8 : 6) * s, (isPhone ? 10 : 16) * s, 9 * s, 2);
          ctx.fill();
          if (!isPhone) {
            ctx.fillStyle = '#E11D48';
            ctx.beginPath();
            ctx.arc(armX + 5 * s, armY - 4 * s, 1.8 * s, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      if (hazeAlpha > 0) {
        const haze = ctx.createLinearGradient(0, yBase - headR * 1.8, 0, h * 0.72);
        haze.addColorStop(0, `rgba(28, 12, 24, ${hazeAlpha})`);
        haze.addColorStop(1, 'transparent');
        ctx.fillStyle = haze;
        ctx.fillRect(0, yBase - headR * 1.8, w, h * 0.72 - (yBase - headR * 1.8));
      }
      ctx.restore();
    };
    drawCrowdRow(22, h * 0.495, w * 0.024, 'rgba(24, 13, 24, 0.62)', 0.28);
    drawCrowdRow(18, h * 0.545, w * 0.032, 'rgba(20, 11, 19, 0.82)', 0.16);
    drawCrowdRow(15, h * 0.605, w * 0.04, 'rgba(12, 7, 13, 0.96)', 0);

    // Dense twinkling phone/lens specular bokeh wall behind carpet
    for (let i = 0; i < 36; i++) {
      const lx = ((i * 53.1 + 11) % w);
      const ly = h * (0.45 + ((i * 0.13) % 0.22));
      const twinkle = Math.pow(0.5 + 0.5 * Math.sin(t * (3.8 + (i % 5) * 1.1) + i * 2.3), 4);
      if (twinkle < 0.25) continue;
      const lr = (4 + (i % 4) * 3) * s;
      const lg = ctx.createRadialGradient(lx, ly, 1, lx, ly, lr * 2.4);
      lg.addColorStop(0, i % 3 === 0 ? `rgba(255, 246, 210, ${twinkle * 0.9})` : `rgba(215, 232, 255, ${twinkle * 0.8})`);
      lg.addColorStop(1, 'transparent');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(lx, ly, lr * 2.4, 0, Math.PI * 2);
      ctx.fill();
    }

    // EXPLOSIVE MULTI-BURST CAMERA FLASHES (3 staggered independent strobes with 4-point starburst & anamorphic streak!)
    let peakFlash = 0;
    [
      { freq: 8.6, mod: 3.1, seed: 37, yOff: 0.48 },
      { freq: 6.4, mod: 4.3, seed: 53, yOff: 0.53 },
      { freq: 11.2, mod: 2.7, seed: 29, yOff: 0.58 },
    ].forEach((b, idx) => {
      const pulse = Math.pow(Math.max(0, Math.sin(t * b.freq + idx * 1.9) * Math.sin(t * b.mod + idx)), 4);
      if (pulse < 0.08) return;
      peakFlash = Math.max(peakFlash, pulse);
      const bucket = Math.floor(t * (2.6 + idx * 0.8));
      const fx = w * (0.08 + ((bucket * b.seed + idx * 23) % 84) / 100);
      const fy = h * (b.yOff + ((bucket * 17) % 10) / 100);
      const rad = w * (0.2 + pulse * 0.16);
      const fg = ctx.createRadialGradient(fx, fy, 2, fx, fy, rad);
      fg.addColorStop(0, `rgba(255, 255, 255, ${Math.min(1, pulse * 1.05)})`);
      fg.addColorStop(0.28, `rgba(255, 236, 188, ${pulse * 0.58})`);
      fg.addColorStop(1, 'transparent');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(fx, fy, rad, 0, Math.PI * 2);
      ctx.fill();

      // Crisp 4-point starburst flare + horizontal anamorphic camera lens streak
      ctx.save();
      ctx.globalAlpha = pulse * 0.92;
      ctx.fillStyle = '#FFFFFF';
      const starR = (28 + pulse * 48) * s;
      ctx.translate(fx, fy);
      ctx.beginPath();
      ctx.moveTo(0, -starR);
      ctx.lineTo(starR * 0.12, -starR * 0.12);
      ctx.lineTo(starR * 1.9, 0);
      ctx.lineTo(starR * 0.12, starR * 0.12);
      ctx.lineTo(0, starR);
      ctx.lineTo(-starR * 0.12, starR * 0.12);
      ctx.lineTo(-starR * 1.9, 0);
      ctx.lineTo(-starR * 0.12, -starR * 0.12);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    });

    // Perspective red carpet floor with glossy flash reflection sheen
    const carpet = ctx.createLinearGradient(0, h * 0.72, 0, h);
    carpet.addColorStop(0, '#6E1422');
    carpet.addColorStop(0.55, '#9A1D2F');
    carpet.addColorStop(1, '#4A0D16');
    ctx.fillStyle = '#140B0E';
    ctx.fillRect(0, h * 0.72, w, h * 0.28);
    ctx.fillStyle = carpet;
    ctx.beginPath();
    ctx.moveTo(w * 0.22, h * 0.72);
    ctx.lineTo(w * 0.78, h * 0.72);
    ctx.lineTo(w * 1.08, h);
    ctx.lineTo(-w * 0.08, h);
    ctx.closePath();
    ctx.fill();
    if (peakFlash > 0.12) {
      const cSheen = ctx.createRadialGradient(w * 0.5, h * 0.78, 10, w * 0.5, h * 0.84, w * 0.55);
      cSheen.addColorStop(0, `rgba(255, 246, 224, ${peakFlash * 0.28})`);
      cSheen.addColorStop(1, 'transparent');
      ctx.fillStyle = cSheen;
      ctx.fillRect(0, h * 0.72, w, h * 0.28);
    }

    // Velvet stanchion posts + curved gold-clipped draping ropes
    ctx.strokeStyle = '#9E1B32';
    ctx.lineWidth = 4.5 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.65);
    ctx.quadraticCurveTo(w * 0.07, h * 0.71, w * 0.14, h * 0.635);
    ctx.moveTo(w * 0.86, h * 0.635);
    ctx.quadraticCurveTo(w * 0.93, h * 0.71, w, h * 0.65);
    ctx.stroke();

    // Gold runner edge trim along red carpet
    ctx.strokeStyle = 'rgba(242, 201, 107, 0.55)';
    ctx.lineWidth = 2.6 * s;
    ctx.beginPath();
    ctx.moveTo(w * 0.22, h * 0.72);
    ctx.lineTo(-w * 0.08, h);
    ctx.moveTo(w * 0.78, h * 0.72);
    ctx.lineTo(w * 1.08, h);
    ctx.stroke();

    [0.14, 0.86].forEach((rx) => {
      ctx.fillStyle = '#B88930';
      ctx.fillRect(w * rx - 3.5 * s, h * 0.62, 7 * s, h * 0.14);
      ctx.fillStyle = '#F5D47C';
      ctx.fillRect(w * rx - 1.5 * s, h * 0.62, 2.2 * s, h * 0.14);
      ctx.beginPath();
      ctx.arc(w * rx, h * 0.62, 7 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6E5018';
      ctx.beginPath();
      ctx.ellipse(w * rx, h * 0.76, 13 * s, 4 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    });

    // Subtle trailing golden ghost behind protagonist
    drawProfileCharacter({
      ctx,
      x: w * (0.28 + localProgress * 0.18),
      y: h * 0.79,
      scale: s * 1.24,
      facing: 1,
      topColor: ghostPal.solidHex,
      pantsColor: ghostPal.solidHex,
      skinColor: ghostPal.solidHex,
      hairColor: ghostPal.solidHex,
      pose: 'walk',
      isGhost: true,
      ghostAlpha: 0.36,
      ghostColor,
      t: t - 0.35,
    });

    // Protagonist striding across red carpet
    drawProfileCharacter({
      ctx,
      x: w * (0.34 + localProgress * 0.18),
      y: h * 0.79,
      scale: s * 1.28,
      facing: 1,
      topColor: topA,
      pantsColor: '#1E1B24',
      skinColor: skinA,
      hairColor: hairA,
      pose: scene.poseA === 'celebrar' ? 'celebrate' : 'walk',
      outfit,
      rimRgba: theme.rimRgba,
      t,
      jerseyNumber: outfit === 'futbol' ? story.jerseyNumberA : undefined,
      emotion: scene.emotionA,
      heldProp: activeHeldProp,
    });
  } else if (shot === 'penthouse') {
    // NEW 2: PANORAMIC PENTHOUSE WINDOW OVER CITY SKYLINE
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.78);
    sky.addColorStop(0, theme.bgTop);
    sky.addColorStop(0.58, theme.bgMid);
    sky.addColorStop(1, theme.wallTint);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Distant bokeh skyline
    ctx.save();
    if (blurScale > 0.1) ctx.filter = `blur(${(2.4 * blurScale).toFixed(1)}px)`;
    const towers = [
      [0.02, 0.34, 0.16, 0.42],
      [0.2, 0.25, 0.18, 0.51],
      [0.42, 0.36, 0.15, 0.4],
      [0.6, 0.22, 0.22, 0.54],
      [0.84, 0.32, 0.16, 0.44],
    ];
    towers.forEach(([bx, by, bw, bh], i) => {
      ctx.fillStyle = shadeHex(theme.bgTop, 6 + i * 2);
      ctx.fillRect(w * bx, h * by, w * bw, h * bh);
      ctx.fillStyle = `rgba(${theme.lightRgb}, 0.58)`;
      for (let r = 0; r < 9; r++) {
        for (let c = 0; c < 3; c++) {
          if ((i + r * 3 + c) % 3 === 0) {
            ctx.fillRect(
              w * (bx + 0.025 + c * 0.045),
              h * (by + 0.03 + r * 0.045),
              w * 0.018,
              h * 0.014
            );
          }
        }
      }
    });
    ctx.restore();

    // Window mullions
    ctx.fillStyle = theme.bgBot;
    ctx.fillRect(0, h * 0.72, w, h * 0.28);
    ctx.fillStyle = 'rgba(10, 10, 16, 0.86)';
    ctx.fillRect(w * 0.32, 0, 8 * s, h * 0.73);
    ctx.fillRect(w * 0.68, 0, 8 * s, h * 0.73);
    ctx.fillRect(0, h * 0.715, w, 12 * s);

    // Subtle light pool on floor
    const fGlow = ctx.createRadialGradient(w * 0.5, h * 0.74, 16, w * 0.5, h * 0.8, w * 0.55);
    fGlow.addColorStop(0, `rgba(${theme.lightRgb}, 0.22)`);
    fGlow.addColorStop(1, 'transparent');
    ctx.fillStyle = fGlow;
    ctx.fillRect(0, h * 0.72, w, h * 0.28);

    // Protagonist silhouette watching empire + quiet ghost beside window
    drawProfileCharacter({
      ctx,
      x: w * 0.39,
      y: h * 0.82,
      scale: s * 1.32,
      facing: 1,
      topColor: topA,
      pantsColor: '#1E222E',
      skinColor: skinA,
      hairColor: hairA,
      pose: scene.poseA === 'pensar' ? 'slouch' : 'stand',
      outfit,
      rimRgba: theme.rimRgba,
      t,
      jerseyNumber: outfit === 'futbol' ? story.jerseyNumberA : undefined,
      emotion: scene.emotionA,
      heldProp: activeHeldProp,
    });

    const ghostFade = clamp((localProgress - 0.14) * 2.5, 0, 0.65);
    if (ghostFade > 0.02) {
      drawProfileCharacter({
        ctx,
        x: w * 0.66,
        y: h * 0.82,
        scale: s * 1.3,
        facing: -1,
        topColor: ghostPal.solidHex,
        pantsColor: ghostPal.solidHex,
        skinColor: ghostPal.solidHex,
        hairColor: ghostPal.solidHex,
        pose: 'stand',
        isGhost: true,
        ghostAlpha: ghostFade,
        ghostColor,
        t: t + 0.8,
      });
    }
  } else if (shot === 'mesa_cena') {
    // NEW 3: TWO PROFILES UNDER HANGING PENDANT LAMP CONE
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, theme.bgTop);
    bg.addColorStop(0.7, theme.bgMid);
    bg.addColorStop(1, theme.bgBot);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle interior wainscoting panels & quiet framed artwork on back wall
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.045)';
    ctx.lineWidth = 1.6;
    [0.08, 0.36, 0.64].forEach((px) => {
      ctx.strokeRect(w * px, h * 0.44, w * 0.22, h * 0.28);
    });
    ctx.fillStyle = 'rgba(255,255,255,0.03)';
    rr(ctx, w * 0.14, h * 0.28, w * 0.16, h * 0.12, 4);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.stroke();
    ctx.fillStyle = `rgba(${theme.accentRgb}, 0.16)`;
    ctx.beginPath();
    ctx.arc(w * 0.22, h * 0.34, 16 * s, 0, Math.PI * 2);
    ctx.fill();

    // Pendant cord + shade
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 2.5 * s;
    ctx.beginPath();
    ctx.moveTo(w * 0.5, 0);
    ctx.lineTo(w * 0.5, h * 0.34);
    ctx.stroke();

    const cone = ctx.createLinearGradient(w * 0.5, h * 0.35, w * 0.5, h * 0.84);
    cone.addColorStop(0, `rgba(${theme.lightRgb}, 0.44)`);
    cone.addColorStop(0.65, `rgba(${theme.lightRgb}, 0.12)`);
    cone.addColorStop(1, 'transparent');
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(w * 0.43, h * 0.36);
    ctx.lineTo(w * 0.57, h * 0.36);
    ctx.lineTo(w * 0.92, h * 0.84);
    ctx.lineTo(w * 0.08, h * 0.84);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#191620';
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.365, w * 0.08, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = `rgb(${theme.lightRgb})`;
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.365, w * 0.068, w * 0.012, 0, 0, Math.PI * 2);
    ctx.fill();

    // Soft focus pull between the two profiles
    const blurA = localProgress > 0.5 ? 3.2 * blurScale : 0;
    const blurB = localProgress > 0.5 ? 0 : 2.8 * blurScale;

    drawProfileCharacter({
      ctx,
      x: w * 0.24,
      y: h * 0.77,
      scale: s * 1.24,
      facing: 1,
      topColor: topA,
      pantsColor: pantsMain,
      skinColor: skinA,
      hairColor: hairA,
      pose: 'sit_couch',
      outfit,
      rimRgba: theme.rimRgba,
      t,
      blurPx: blurA,
      emotion: scene.emotionA,
      heldProp: activeHeldProp,
    });
    drawProfileCharacter({
      ctx,
      x: w * 0.76,
      y: h * 0.77,
      scale: s * 1.24,
      facing: -1,
      topColor: topB,
      pantsColor: '#252432',
      skinColor: skinB,
      hairColor: hairB,
      pose: 'sit_couch',
      hairStyle: 'long',
      outfit: outfit === 'futbol' ? 'casual' : outfit,
      rimRgba: theme.rimRgba,
      t: t + 1,
      blurPx: blurB,
    });

    // Warm wooden table top with lamp pool sheen & steaming ceramic cups on saucers
    ctx.fillStyle = shadeHex(theme.floorHex, 14);
    rr(ctx, w * 0.16, h * 0.64, w * 0.68, h * 0.032, 8);
    ctx.fill();
    ctx.fillStyle = `rgba(${theme.lightRgb}, 0.22)`;
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.646, w * 0.22, h * 0.008, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = shadeHex(theme.floorHex, 6);
    ctx.fillRect(w * 0.47, h * 0.67, w * 0.06, h * 0.25);
    [0.37, 0.63].forEach((cxRatio, ci) => {
      const cupX = w * cxRatio;
      const cupY = h * 0.618;
      // Ceramic saucer + subtle handle
      ctx.fillStyle = '#DBD6CE';
      ctx.beginPath();
      ctx.ellipse(cupX, cupY + 20 * s, 16 * s, 3.6 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#E8E3DC';
      ctx.lineWidth = 2.6 * s;
      ctx.beginPath();
      ctx.arc(cupX + (ci === 0 ? 11 : -11) * s, cupY + 10 * s, 5 * s, -Math.PI * 0.5, Math.PI * 0.5, ci === 1);
      ctx.stroke();
      ctx.fillStyle = '#F3EFEA';
      rr(ctx, cupX - 10 * s, cupY, 20 * s, 20 * s, 4);
      ctx.fill();
      ctx.fillStyle = 'rgba(130, 120, 110, 0.16)';
      rr(ctx, cupX + 3 * s, cupY, 7 * s, 20 * s, 3);
      ctx.fill();
      // Gently rising translucent steam curls
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 250, 240, 0.34)';
      ctx.lineWidth = 2 * s;
      ctx.lineCap = 'round';
      for (let k = 0; k < 2; k++) {
        const phase = (t * 0.9 + ci * 0.7 + k * 0.5) % 1;
        const sy = cupY - 6 * s - phase * 38 * s;
        ctx.globalAlpha = Math.sin(phase * Math.PI) * 0.65;
        ctx.beginPath();
        ctx.moveTo(cupX + (k === 0 ? -4 : 4) * s, sy + 12 * s);
        ctx.quadraticCurveTo(
          cupX + Math.sin(t * 2.5 + k) * 9 * s,
          sy + 4 * s,
          cupX + (k === 0 ? 3 : -3) * s,
          sy - 8 * s
        );
        ctx.stroke();
      }
      ctx.restore();
    });
  } else if (shot === 'cama_telefono') {
    // NEW 4: LATE-NIGHT BED LIT ONLY BY SMARTPHONE GLOW
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, theme.bgBot);
    bg.addColorStop(0.7, theme.bgTop);
    bg.addColorStop(1, '#09070F');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Window with venetian blinds + diagonal moonlight/dawn god rays
    const wx = w * 0.66;
    const wy = h * 0.26;
    const ww = w * 0.25;
    const wh = h * 0.2;
    ctx.fillStyle = shadeHex(theme.wallTint, 12);
    rr(ctx, wx, wy, ww, wh, 6);
    ctx.fill();
    // Diagonal volumetric shaft slicing across bedroom
    const bShaft = ctx.createLinearGradient(wx + ww * 0.5, wy, w * 0.18, h * 0.78);
    bShaft.addColorStop(0, `rgba(${theme.lightRgb}, 0.22)`);
    bShaft.addColorStop(0.65, `rgba(${theme.lightRgb}, 0.08)`);
    bShaft.addColorStop(1, 'transparent');
    ctx.fillStyle = bShaft;
    ctx.beginPath();
    ctx.moveTo(wx, wy + wh);
    ctx.lineTo(wx + ww, wy + wh);
    ctx.lineTo(w * 0.55, h * 0.85);
    ctx.lineTo(w * 0.06, h * 0.74);
    ctx.closePath();
    ctx.fill();
    // Crisp venetian blind slats
    ctx.fillStyle = 'rgba(18, 16, 26, 0.85)';
    for (let sIdx = 0; sIdx < 7; sIdx++) {
      ctx.fillRect(wx, wy + sIdx * (wh / 7) + 4, ww, 4 * s);
    }
    ctx.strokeStyle = 'rgba(20, 18, 30, 0.9)';
    ctx.lineWidth = 4 * s;
    ctx.strokeRect(wx, wy, ww, wh);

    // Phone light cone illuminating face & chest
    const phoneX = w * 0.52;
    const phoneY = h * 0.5;
    const pCone = ctx.createRadialGradient(phoneX, phoneY, 8, phoneX - w * 0.06, phoneY + h * 0.05, w * 0.45);
    pCone.addColorStop(0, `rgba(${theme.accentRgb}, 0.52)`);
    pCone.addColorStop(0.42, `rgba(${theme.lightRgb}, 0.22)`);
    pCone.addColorStop(1, 'transparent');
    ctx.fillStyle = pCone;
    ctx.fillRect(0, h * 0.25, w, h * 0.6);

    // Bed headboard + mattress
    ctx.fillStyle = '#2A1E24';
    rr(ctx, w * 0.05, h * 0.46, w * 0.14, h * 0.32, 12);
    ctx.fill();
    ctx.fillStyle = '#382B3A';
    rr(ctx, w * 0.08, h * 0.62, w * 0.84, h * 0.18, 22);
    ctx.fill();

    // Character seated propped up holding phone
    drawProfileCharacter({
      ctx,
      x: w * 0.34,
      y: h * 0.71,
      scale: s * 1.28,
      facing: 1,
      topColor: topA,
      pantsColor: '#252936',
      skinColor: skinA,
      hairColor: hairA,
      pose: 'hold_phone',
      outfit,
      rimRgba: theme.rimRgba,
      t,
      jerseyNumber: outfit === 'futbol' ? story.jerseyNumberA : undefined,
      emotion: scene.emotionA,
      heldProp: activeHeldProp,
    });

    // Cozy blanket curve across legs
    ctx.fillStyle = shadeHex(theme.bgMid, 16);
    rr(ctx, w * 0.34, h * 0.6, w * 0.56, h * 0.16, 26);
    ctx.fill();
  } else if (shot === 'escritorio_noche') {
    // NEW 5: OBSESSIVE LATE-NIGHT DESK / GENIUS STUDIO
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, theme.bgTop);
    bg.addColorStop(0.65, theme.bgMid);
    bg.addColorStop(1, theme.bgBot);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle science/blueprint grid lines behind desk
    ctx.strokeStyle = `rgba(${theme.lightRgb}, 0.07)`;
    ctx.lineWidth = 1.2;
    for (let x = 0; x < w; x += w * 0.08) {
      ctx.beginPath();
      ctx.moveTo(x, h * 0.2);
      ctx.lineTo(x, h * 0.72);
      ctx.stroke();
    }
    for (let y = h * 0.2; y < h * 0.72; y += h * 0.07) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Glowing monitor light halo
    const mGlow = ctx.createRadialGradient(w * 0.72, h * 0.54, 12, w * 0.68, h * 0.54, w * 0.44);
    mGlow.addColorStop(0, `rgba(${theme.accentRgb}, 0.48)`);
    mGlow.addColorStop(0.5, `rgba(${theme.lightRgb}, 0.18)`);
    mGlow.addColorStop(1, 'transparent');
    ctx.fillStyle = mGlow;
    ctx.fillRect(0, 0, w, h);

    // Desk monitor
    ctx.fillStyle = '#181C26';
    rr(ctx, w * 0.7, h * 0.45, w * 0.04, h * 0.16, 4);
    ctx.fill();
    ctx.fillStyle = `rgb(${theme.lightRgb})`;
    rr(ctx, w * 0.68, h * 0.46, w * 0.02, h * 0.13, 3);
    ctx.fill();
    ctx.fillStyle = '#1F2330';
    ctx.fillRect(w * 0.71, h * 0.6, w * 0.025, h * 0.05);

    // Focused character seated at desk
    drawProfileCharacter({
      ctx,
      x: w * 0.36,
      y: h * 0.78,
      scale: s * 1.26,
      facing: 1,
      topColor: topA,
      pantsColor: '#242834',
      skinColor: skinA,
      hairColor: hairA,
      pose: 'slouch',
      outfit,
      rimRgba: theme.rimRgba,
      t,
      jerseyNumber: outfit === 'futbol' ? story.jerseyNumberA : undefined,
      emotion: scene.emotionA,
      heldProp: activeHeldProp,
    });

    // Desk surface
    ctx.fillStyle = shadeHex(theme.floorHex, 18);
    rr(ctx, w * 0.42, h * 0.64, w * 0.52, h * 0.036, 6);
    ctx.fill();
    ctx.fillRect(w * 0.84, h * 0.67, w * 0.05, h * 0.33);
  } else if (shot === 'mochila_peso') {
    // NEW 6: WALKING WITH SYMBOLIC HEAVY BACKPACK / INNER CORE
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.76);
    sky.addColorStop(0, theme.bgTop);
    sky.addColorStop(0.55, theme.bgMid);
    sky.addColorStop(1, theme.wallTint);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Soft horizon glow behind walking figure
    const orb = ctx.createRadialGradient(w * 0.52, h * 0.6, 10, w * 0.52, h * 0.6, w * 0.52);
    orb.addColorStop(0, `rgba(${theme.lightRgb}, 0.32)`);
    orb.addColorStop(1, 'transparent');
    ctx.fillStyle = orb;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = theme.floorHex;
    ctx.fillRect(0, h * 0.76, w, h * 0.24);

    // Scrolling dashed road horizon
    ctx.fillStyle = `rgba(${theme.lightRgb}, 0.16)`;
    for (let i = 0; i < 6; i++) {
      const rx = ((i * w * 0.24 - localProgress * w * 0.65) % (w * 1.44) + w * 1.44) % (w * 1.44) - w * 0.2;
      ctx.fillRect(rx, h * 0.85, w * 0.12, h * 0.008);
    }

    const px = w * (0.42 + localProgress * 0.12);
    const py = h * 0.77;

    // Oversized symbolic glowing backpack resting behind shoulder
    const bagBob = Math.abs(Math.sin(t * 5.2)) * 4 * s;
    const bagGlow = ctx.createRadialGradient(px - 44 * s, py - 150 * s - bagBob, 6, px - 44 * s, py - 150 * s - bagBob, 78 * s);
    bagGlow.addColorStop(0, ghostPal.aura0);
    bagGlow.addColorStop(1, 'transparent');
    ctx.fillStyle = bagGlow;
    ctx.beginPath();
    ctx.arc(px - 44 * s, py - 150 * s - bagBob, 78 * s, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#362A3E';
    rr(ctx, px - 92 * s, py - 210 * s - bagBob, 76 * s, 108 * s, 26 * s);
    ctx.fill();
    ctx.fillStyle = ghostPal.solidHex;
    ctx.beginPath();
    ctx.arc(px - 54 * s, py - 156 * s - bagBob, 16 * s, 0, Math.PI * 2);
    ctx.fill();

    // Protagonist walking under the weight
    drawProfileCharacter({
      ctx,
      x: px,
      y: py,
      scale: s * 1.24,
      facing: 1,
      topColor: topA,
      pantsColor: '#252936',
      skinColor: skinA,
      hairColor: hairA,
      pose: 'walk',
      outfit,
      rimRgba: theme.rimRgba,
      t,
      jerseyNumber: outfit === 'futbol' ? story.jerseyNumberA : undefined,
      emotion: scene.emotionA,
      heldProp: activeHeldProp,
    });
  } else if (shot === 'vestuario' || shot === 'balcon' || shot === 'sala' || shot === 'cocina') {
    // 7. WINDOW ROOM / QUIET ORIGIN SHOT
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, theme.bgTop);
    bg.addColorStop(0.7, theme.bgMid);
    bg.addColorStop(1, theme.bgBot);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = 'rgba(255,255,255,0.03)';
    for (let x = 0; x < w; x += w * 0.08) {
      ctx.fillRect(x, 0, w * 0.035, h * 0.72);
    }

    const winX = w * 0.58;
    const winY = h * 0.28;
    const winW = w * 0.26;
    const winH = h * 0.22;
    ctx.fillStyle = theme.wallTint;
    rr(ctx, winX, winY, winW, winH, 6);
    ctx.fill();
    ctx.fillStyle = `rgba(${theme.lightRgb}, 0.94)`;
    ctx.beginPath();
    ctx.arc(winX + winW * 0.7, winY + winH * 0.34, w * 0.035, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = theme.bgTop;
    ctx.lineWidth = 6 * s;
    ctx.strokeRect(winX, winY, winW, winH);
    ctx.beginPath();
    ctx.moveTo(winX + winW * 0.5, winY);
    ctx.lineTo(winX + winW * 0.5, winY + winH);
    ctx.moveTo(winX, winY + winH * 0.5);
    ctx.lineTo(winX + winW, winY + winH * 0.5);
    ctx.stroke();

    const shaft = ctx.createLinearGradient(winX, winY, winX + winW * 0.2, h * 0.92);
    shaft.addColorStop(0, `rgba(${theme.lightRgb}, 0.28)`);
    shaft.addColorStop(1, 'transparent');
    ctx.fillStyle = shaft;
    ctx.beginPath();
    ctx.moveTo(winX, winY + winH);
    ctx.lineTo(winX + winW, winY + winH);
    ctx.lineTo(w * 0.96, h);
    ctx.lineTo(w * 0.44, h);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = shadeHex(theme.bgMid, 16);
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.87, w * 0.44, h * 0.06, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = `rgba(${theme.accentRgb}, 0.35)`;
    ctx.lineWidth = 3 * s;
    ctx.stroke();

    ctx.fillStyle = '#3B2828';
    ctx.fillRect(0, h * 0.56, w * 0.52, h * 0.16);
    drawProfileCharacter({
      ctx,
      x: w * 0.28,
      y: h * 0.64,
      scale: s * 1.12,
      facing: 1,
      topColor: topA,
      pantsColor: '#2E3446',
      skinColor: skinA,
      hairColor: hairA,
      pose: scene.poseA === 'pensar' || scene.emotionA === 'triste' ? 'slouch' : 'sit_bed',
      outfit,
      rimRgba: theme.rimRgba,
      t,
      jerseyNumber: outfit === 'futbol' ? story.jerseyNumberA : undefined,
      emotion: scene.emotionA,
      heldProp: activeHeldProp,
    });

    const bx = 0;
    const by = h * 0.56;
    const bw = w * 0.5;
    const bh = h * 0.13;
    ctx.save();
    rr(ctx, bx - 10, by, bw + 10, bh, 18);
    ctx.clip();
    const cell = w * 0.075;
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 8; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#D9A7A0' : '#9B5E68';
        ctx.fillRect(bx + c * cell, by + r * cell, cell, cell);
      }
    }
    ctx.restore();
  } else if (shot === 'estadio') {
    // REAL EPIC ILLUMINATED FOOTBALL STADIUM (floodlights, crowd tiers, pitch lines, goal & soccer ball!)
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.62);
    sky.addColorStop(0, '#070B16');
    sky.addColorStop(0.55, '#131E3A');
    sky.addColorStop(1, '#1E2D4F');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // 4 Stadium floodlight towers with volumetric cones
    const towers = [0.1, 0.3, 0.7, 0.9];
    towers.forEach((tx, idx) => {
      const lx = w * tx;
      const ly = h * 0.25;
      // Pole
      ctx.fillStyle = '#1E263B';
      ctx.fillRect(lx - 3 * s, ly, 6 * s, h * 0.26);
      // Light bank
      ctx.fillStyle = '#FFF7DE';
      rr(ctx, lx - 22 * s, ly - 10 * s, 44 * s, 14 * s, 4);
      ctx.fill();
      // Volumetric beam sweeping onto pitch
      const sway = Math.sin(t * 0.8 + idx) * w * 0.03;
      const beam = ctx.createLinearGradient(lx, ly, w * 0.5 + sway, h * 0.82);
      beam.addColorStop(0, `rgba(255, 240, 195, 0.32)`);
      beam.addColorStop(0.55, `rgba(${theme.lightRgb}, 0.1)`);
      beam.addColorStop(1, 'transparent');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(lx - 18 * s, ly + 4 * s);
      ctx.lineTo(lx + 18 * s, ly + 4 * s);
      ctx.lineTo(w * (0.28 + idx * 0.16) + sway, h * 0.88);
      ctx.lineTo(w * (0.04 + idx * 0.16) + sway, h * 0.88);
      ctx.closePath();
      ctx.fill();
    });

    // Curved multi-tier stadium bowl + roof arch
    ctx.fillStyle = '#101524';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.44);
    ctx.quadraticCurveTo(w * 0.5, h * 0.31, w, h * 0.44);
    ctx.lineTo(w, h * 0.68);
    ctx.lineTo(0, h * 0.68);
    ctx.closePath();
    ctx.fill();

    // Glowing LED ribbon board across middle tier
    ctx.strokeStyle = theme.accentHex;
    ctx.lineWidth = 4 * s;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.57);
    ctx.quadraticCurveTo(w * 0.5, h * 0.51, w, h * 0.57);
    ctx.stroke();

    // Packed stadium crowd (thousands of twinkling subtle dots & camera flashes)
    ctx.save();
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 34; c++) {
        const cx = (c / 33) * w;
        const archOffset = Math.sin((c / 33) * Math.PI) * h * 0.065;
        const cy = h * (0.45 + r * 0.028) - archOffset * (1 - r * 0.11);
        const flash = Math.sin(t * 5.2 + c * 2.7 + r * 4.1) > 0.94;
        ctx.fillStyle = flash
          ? '#FFFFFF'
          : (c + r) % 3 === 0
          ? 'rgba(255,214,132,0.28)'
          : (c + r) % 2 === 0
          ? 'rgba(200,215,255,0.2)'
          : 'rgba(130,150,200,0.16)';
        ctx.beginPath();
        ctx.arc(cx, cy, flash ? 3 * s : 2.1 * s, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // Advertising perimeter strip
    ctx.fillStyle = '#0D1F1B';
    ctx.fillRect(0, h * 0.65, w, h * 0.032);
    ctx.fillStyle = `rgba(${theme.accentRgb}, 0.55)`;
    for (let i = 0; i < 6; i++) {
      ctx.fillRect(w * (0.04 + i * 0.17), h * 0.658, w * 0.11, h * 0.015);
    }

    // Stadium steel roof truss arches framing upper night sky
    ctx.strokeStyle = 'rgba(200, 215, 245, 0.14)';
    ctx.lineWidth = 3 * s;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.36);
    ctx.quadraticCurveTo(w * 0.5, h * 0.21, w, h * 0.36);
    ctx.stroke();
    ctx.lineWidth = 1.5 * s;
    for (let i = 1; i < 12; i++) {
      const rx = (i / 12) * w;
      const archY = h * 0.36 - Math.sin((i / 12) * Math.PI) * h * 0.075;
      ctx.beginPath();
      ctx.moveTo(rx, archY);
      ctx.lineTo(rx, archY + h * 0.078);
      ctx.stroke();
    }

    // Lush emerald perspective soccer pitch with mowed stripes & spotlight turf sheen
    const grass = ctx.createLinearGradient(0, h * 0.68, 0, h);
    grass.addColorStop(0, '#134433');
    grass.addColorStop(0.5, '#1B6145');
    grass.addColorStop(1, '#0F3828');
    ctx.fillStyle = grass;
    ctx.fillRect(0, h * 0.68, w, h * 0.32);

    // Perspective mowed pitch bands
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    for (let i = 0; i < 6; i++) {
      const yTop = h * (0.68 + i * 0.054);
      if (i % 2 === 0) ctx.fillRect(0, yTop, w, h * 0.028);
    }
    const turfSheen = ctx.createRadialGradient(w * 0.5, h * 0.78, 12, w * 0.5, h * 0.8, w * 0.48);
    turfSheen.addColorStop(0, 'rgba(255, 248, 214, 0.14)');
    turfSheen.addColorStop(1, 'transparent');
    ctx.fillStyle = turfSheen;
    ctx.fillRect(0, h * 0.68, w, h * 0.32);

    // Crisp white pitch markings, penalty box & goal net in midground
    ctx.strokeStyle = 'rgba(255,255,255,0.52)';
    ctx.lineWidth = 2.6 * s;
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.83, w * 0.24, h * 0.042, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, h * 0.83);
    ctx.lineTo(w, h * 0.83);
    ctx.stroke();
    // Perspective penalty box behind hero
    ctx.strokeStyle = 'rgba(255,255,255,0.34)';
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.moveTo(w * 0.22, h * 0.68);
    ctx.lineTo(w * 0.12, h * 0.76);
    ctx.lineTo(w * 0.88, h * 0.76);
    ctx.lineTo(w * 0.78, h * 0.68);
    ctx.stroke();
    // Goal frame & diagonal mesh behind hero
    ctx.strokeStyle = 'rgba(255,255,255,0.72)';
    ctx.lineWidth = 3.2 * s;
    ctx.strokeRect(w * 0.33, h * 0.59, w * 0.34, h * 0.092);
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 1;
    for (let gx = 0.36; gx < 0.67; gx += 0.025) {
      ctx.beginPath();
      ctx.moveTo(w * gx, h * 0.59);
      ctx.lineTo(w * gx, h * 0.682);
      ctx.stroke();
    }
    for (let gy = 0.61; gy < 0.68; gy += 0.022) {
      ctx.beginPath();
      ctx.moveTo(w * 0.33, h * gy);
      ctx.lineTo(w * 0.67, h * gy);
      ctx.stroke();
    }

    // Subtle scoreboard glow floating cleanly under top lights
    ctx.fillStyle = 'rgba(10,14,24,0.88)';
    rr(ctx, w * 0.38, h * 0.33, w * 0.24, h * 0.048, 8);
    ctx.fill();
    ctx.strokeStyle = `rgba(${theme.accentRgb}, 0.68)`;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 ${Math.round(14 * s)}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText("90+2'", w * 0.5, h * 0.354);

    // Detailed soccer ball resting cleanly on the grass (stitched shading + rim light + grounded shadow)
    const bx = w * 0.48;
    const by = h * 0.785;
    ctx.fillStyle = 'rgba(0,0,0,0.48)';
    ctx.beginPath();
    ctx.ellipse(bx, by + 11 * s, 18 * s, 5.5 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    const ballGrad = ctx.createRadialGradient(bx - 4 * s, by - 5 * s, 2 * s, bx, by, 14 * s);
    ballGrad.addColorStop(0, '#FFFFFF');
    ballGrad.addColorStop(0.75, '#E2E8F0');
    ballGrad.addColorStop(1, '#94A3B8');
    ctx.fillStyle = ballGrad;
    ctx.beginPath();
    ctx.arc(bx, by, 13.5 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(30, 41, 59, 0.38)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.arc(bx - 3 * s, by - 2 * s, 4.4 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(bx + 6 * s, by + 3 * s, 3.6 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(bx - 8 * s, by + 5 * s, 2.8 * s, 0, Math.PI * 2);
    ctx.fill();

    // Hero standing on pitch in real sports jersey + glowing ghost challenge/past self
    drawProfileCharacter({
      ctx,
      x: w * 0.35,
      y: h * 0.79,
      scale: s * 1.28,
      facing: 1,
      topColor: topA,
      pantsColor: pantsMain,
      skinColor: skinA,
      hairColor: hairA,
      pose: scene.poseA === 'celebrar' ? 'celebrate' : scene.poseA === 'caminar' ? 'walk' : 'stand',
      outfit,
      rimRgba: 'rgba(255,244,210,0.58)',
      t,
      jerseyNumber: outfit === 'futbol' ? story.jerseyNumberA : undefined,
      emotion: scene.emotionA,
      heldProp: activeHeldProp,
    });

    const ghostIn = clamp((localProgress - 0.1) * 2.8, 0, 0.72);
    if (ghostIn > 0.02) {
      drawProfileCharacter({
        ctx,
        x: w * 0.68,
        y: h * 0.79,
        scale: s * 1.24,
        facing: -1,
        topColor: ghostPal.solidHex,
        pantsColor: ghostPal.solidHex,
        skinColor: ghostPal.solidHex,
        hairColor: ghostPal.solidHex,
        pose: localProgress > 0.48 ? 'reach' : 'stand',
        outfit,
        isGhost: true,
        ghostAlpha: ghostIn,
        ghostColor,
        t,
      });
    }
  } else if (shot === 'cancha_noche') {
    // HUMBLE BARRIO NIGHT PITCH (streetlamp, chain-link fence, distant hills & lonely ball)
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.72);
    sky.addColorStop(0, '#090D1C');
    sky.addColorStop(0.6, '#1B2542');
    sky.addColorStop(1, '#3B3452');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Moon glow
    ctx.fillStyle = 'rgba(255,245,220,0.92)';
    ctx.beginPath();
    ctx.arc(w * 0.22, h * 0.3, w * 0.055, 0, Math.PI * 2);
    ctx.fill();

    // Distant hillside houses silhouette
    ctx.fillStyle = '#141A2E';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.66);
    ctx.quadraticCurveTo(w * 0.25, h * 0.5, w * 0.55, h * 0.6);
    ctx.quadraticCurveTo(w * 0.82, h * 0.46, w, h * 0.58);
    ctx.lineTo(w, h * 0.72);
    ctx.lineTo(0, h * 0.72);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,214,132,0.72)';
    for (let i = 0; i < 14; i++) {
      ctx.fillRect(w * (0.06 + i * 0.068), h * (0.58 + (i % 3) * 0.025), 5 * s, 5 * s);
    }

    // Chain-link fence diamond mesh behind court
    ctx.strokeStyle = 'rgba(255,255,255,0.09)';
    ctx.lineWidth = 1.2;
    for (let x = -h * 0.2; x < w + h * 0.2; x += 26 * s) {
      ctx.beginPath();
      ctx.moveTo(x, h * 0.52);
      ctx.lineTo(x + 90 * s, h * 0.72);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + 90 * s, h * 0.52);
      ctx.lineTo(x, h * 0.72);
      ctx.stroke();
    }
    ctx.fillStyle = '#22283C';
    ctx.fillRect(0, h * 0.52, w, 4 * s);

    // Streetlamp + warm amber cone
    const lampX = w * 0.76;
    ctx.fillStyle = '#1B2030';
    ctx.fillRect(lampX, h * 0.28, 7 * s, h * 0.45);
    rr(ctx, lampX - 38 * s, h * 0.27, 46 * s, 10 * s, 4);
    ctx.fill();
    const cone = ctx.createLinearGradient(lampX - 20 * s, h * 0.28, lampX - 20 * s, h * 0.88);
    cone.addColorStop(0, 'rgba(255, 212, 128, 0.46)');
    cone.addColorStop(0.6, 'rgba(255, 198, 102, 0.14)');
    cone.addColorStop(1, 'transparent');
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(lampX - 36 * s, h * 0.29);
    ctx.lineTo(lampX, h * 0.29);
    ctx.lineTo(w * 0.98, h * 0.88);
    ctx.lineTo(w * 0.24, h * 0.88);
    ctx.closePath();
    ctx.fill();

    // Worn concrete court floor with subtle lamp puddle reflection & cracks
    ctx.fillStyle = '#1D202C';
    ctx.fillRect(0, h * 0.72, w, h * 0.28);
    const puddle = ctx.createRadialGradient(w * 0.68, h * 0.84, 8, w * 0.68, h * 0.84, w * 0.24);
    puddle.addColorStop(0, 'rgba(255, 208, 128, 0.22)');
    puddle.addColorStop(0.65, 'rgba(130, 150, 200, 0.08)');
    puddle.addColorStop(1, 'transparent');
    ctx.fillStyle = puddle;
    ctx.beginPath();
    ctx.ellipse(w * 0.68, h * 0.84, w * 0.22, h * 0.036, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 2.5 * s;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.81);
    ctx.lineTo(w, h * 0.81);
    ctx.stroke();

    // Detailed soccer ball resting on concrete with shadow
    const cx = w * 0.62;
    const cy = h * 0.78;
    ctx.fillStyle = 'rgba(0,0,0,0.46)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 11 * s, 16 * s, 5 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    const cBall = ctx.createRadialGradient(cx - 4 * s, cy - 4 * s, 2 * s, cx, cy, 13 * s);
    cBall.addColorStop(0, '#F8FAFC');
    cBall.addColorStop(0.75, '#CBD5E1');
    cBall.addColorStop(1, '#64748B');
    ctx.fillStyle = cBall;
    ctx.beginPath();
    ctx.arc(cx, cy, 13 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1F2937';
    ctx.beginPath();
    ctx.arc(cx - 4 * s, cy - 2 * s, 4.2 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx + 5 * s, cy + 3 * s, 3.2 * s, 0, Math.PI * 2);
    ctx.fill();

    drawProfileCharacter({
      ctx,
      x: w * 0.42,
      y: h * 0.78,
      scale: s * 1.26,
      facing: 1,
      topColor: topA,
      pantsColor: pantsMain,
      skinColor: skinA,
      hairColor: hairA,
      pose: scene.poseA === 'pensar' ? 'slouch' : 'stand',
      outfit,
      rimRgba: 'rgba(255, 224, 150, 0.56)',
      t,
      jerseyNumber: outfit === 'futbol' ? story.jerseyNumberA : undefined,
      emotion: scene.emotionA,
      heldProp: activeHeldProp,
    });
  } else if (shot === 'calle') {
    // URBAN DUSK STREET with perspective storefronts & passing silhouettes
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.72);
    sky.addColorStop(0, theme.bgTop);
    sky.addColorStop(0.55, theme.bgMid);
    sky.addColorStop(1, theme.wallTint);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // City streetlamp glow & blurred skyline
    [0.04, 0.22, 0.48, 0.7, 0.88].forEach((bx, i) => {
      const bh = h * (0.34 + (i % 2) * 0.08);
      ctx.fillStyle = shadeHex(theme.bgTop, 8 + i * 3);
      ctx.fillRect(w * bx, h * 0.72 - bh, w * 0.16, bh);
      ctx.fillStyle = `rgba(${theme.lightRgb}, 0.55)`;
      for (let r = 0; r < 5; r++) {
        if ((i + r) % 2 === 0) {
          ctx.fillRect(w * (bx + 0.03), h * 0.72 - bh + 22 * s + r * 30 * s, w * 0.04, 12 * s);
        }
      }
    });

    // Overhead subtle utility wire arcing across dusk sky
    ctx.strokeStyle = 'rgba(10, 12, 22, 0.35)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.34);
    ctx.quadraticCurveTo(w * 0.5, h * 0.42, w, h * 0.3);
    ctx.stroke();

    // Glowing streetlamp post in midground
    const slx = w * 0.82;
    ctx.fillStyle = '#1C1E2B';
    ctx.fillRect(slx - 2.5 * s, h * 0.36, 5 * s, h * 0.37);
    const slGlow = ctx.createRadialGradient(slx, h * 0.36, 4, slx, h * 0.46, w * 0.26);
    slGlow.addColorStop(0, `rgba(${theme.lightRgb}, 0.42)`);
    slGlow.addColorStop(1, 'transparent');
    ctx.fillStyle = slGlow;
    ctx.beginPath();
    ctx.arc(slx, h * 0.4, w * 0.24, 0, Math.PI * 2);
    ctx.fill();

    // Wet dusk asphalt road with warm window reflections + curb highlight
    ctx.fillStyle = theme.floorHex;
    ctx.fillRect(0, h * 0.72, w, h * 0.28);
    ctx.fillStyle = `rgba(${theme.lightRgb}, 0.12)`;
    [0.12, 0.32, 0.56, 0.82].forEach((rx) => {
      const ref = ctx.createLinearGradient(w * rx, h * 0.74, w * rx, h * 0.94);
      ref.addColorStop(0, `rgba(${theme.lightRgb}, 0.18)`);
      ref.addColorStop(1, 'transparent');
      ctx.fillStyle = ref;
      ctx.fillRect(w * rx - 14 * s, h * 0.74, 28 * s, h * 0.2);
    });
    ctx.fillStyle = theme.accentHex;
    ctx.fillRect(0, h * 0.735, w, 4 * s);

    drawProfileCharacter({
      ctx,
      x: w * (0.28 + localProgress * 0.2),
      y: h * 0.79,
      scale: s * 1.24,
      facing: 1,
      topColor: topA,
      pantsColor: pantsMain,
      skinColor: skinA,
      hairColor: hairA,
      pose: 'walk',
      outfit,
      rimRgba: theme.rimRgba,
      t,
      jerseyNumber: outfit === 'futbol' ? story.jerseyNumberA : undefined,
      emotion: scene.emotionA,
      heldProp: activeHeldProp,
    });
    const ghostIn = clamp((localProgress - 0.16) * 2.5, 0, 0.6);
    if (ghostIn > 0.02) {
      drawProfileCharacter({
        ctx,
        x: w * 0.68,
        y: h * 0.79,
        scale: s * 1.22,
        facing: -1,
        topColor: ghostPal.solidHex,
        pantsColor: ghostPal.solidHex,
        skinColor: ghostPal.solidHex,
        hairColor: ghostPal.solidHex,
        pose: 'stand',
        outfit,
        isGhost: true,
        ghostAlpha: ghostIn,
        ghostColor,
        t,
      });
    }
  } else if (shot === 'rueda_prensa' || shot === 'oficina') {
    // 9. FROSTED GLASS CHAT / MESSAGES CARD
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, theme.bgTop);
    bg.addColorStop(1, theme.bgMid);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const glow = ctx.createRadialGradient(w * 0.5, h * 0.5, 20, w * 0.5, h * 0.5, w * 0.55);
    glow.addColorStop(0, `rgba(${theme.accentRgb}, 0.32)`);
    glow.addColorStop(1, 'transparent');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    const cw = w * 0.78;
    const ch = h * 0.44;
    const cx = (w - cw) * 0.5;
    const cy = h * 0.34;
    rr(ctx, cx, cy, cw, ch, 26);
    ctx.fillStyle = 'rgba(28, 25, 38, 0.88)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = theme.accentHex;
    ctx.beginPath();
    ctx.arc(cx + 38 * s, cy + 40 * s, 20 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 ${Math.round(18 * s)}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'left';
    ctx.fillText(story.nameB || 'Mente', cx + 70 * s, cy + 36 * s);
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = `500 ${Math.round(12 * s)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText('en línea', cx + 70 * s, cy + 54 * s);

    const rawBubble = (scene.bubble || '').trim();
    const pipeParts = rawBubble.includes('|')
      ? rawBubble.split('|').map((x) => x.trim()).filter(Boolean)
      : [];
    const narrChunks = (scene.narration || '')
      .split(/[,.;:]+/)
      .map((x) => x.trim())
      .filter((x) => x.length >= 4);
    const msgs =
      pipeParts.length >= 2
        ? pipeParts.slice(0, 4).map((text, idx) => ({
            text,
            side: idx % 2 === 0 ? 'left' : 'right',
            at: 0.05 + idx * 0.22,
          }))
        : [
            {
              text: rawBubble || narrChunks[0] || scene.headline.replace(/\*/g, ''),
              side: 'left',
              at: 0.05,
            },
            {
              text: scene.subline || narrChunks[1] || '¿Tú qué pensarías?',
              side: 'right',
              at: 0.28,
            },
            {
              text: narrChunks[2] || narrChunks[1] || 'Nadie te cuenta esa parte',
              side: 'right',
              at: 0.52,
            },
          ];
    let my = cy + 92 * s;
    msgs.forEach((m) => {
      if (localProgress < m.at) return;
      const enter = easeOutCubic((localProgress - m.at) * 5);
      ctx.save();
      ctx.globalAlpha = enter;
      ctx.font = `600 ${Math.round(14.5 * s)}px "Plus Jakarta Sans", sans-serif`;
      const mw = Math.min(cw * 0.74, ctx.measureText(m.text).width + 28 * s);
      const mh = 38 * s;
      const mx = m.side === 'left' ? cx + 22 * s : cx + cw - mw - 22 * s;
      rr(ctx, mx, my + (1 - enter) * 10, mw, mh, 14);
      ctx.fillStyle = m.side === 'left' ? 'rgba(255,255,255,0.12)' : theme.captionPill;
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.textBaseline = 'middle';
      ctx.fillText(m.text, mx + 14 * s, my + mh * 0.5 + (1 - enter) * 10);
      ctx.restore();
      my += mh + 14 * s;
    });
  } else if (shot === 'mansion' || shot === 'avion_privado') {
    // 10. MIRROR REFLECTION SHOT
    const wall = ctx.createLinearGradient(0, 0, 0, h);
    wall.addColorStop(0, theme.bgMid);
    wall.addColorStop(1, theme.bgBot);
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, w, h);

    const light = ctx.createRadialGradient(w * 0.5, h * 0.25, 10, w * 0.5, h * 0.35, w * 0.48);
    light.addColorStop(0, `rgba(${theme.lightRgb}, 0.46)`);
    light.addColorStop(1, 'transparent');
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, w, h * 0.7);
    ctx.fillStyle = `rgba(${theme.lightRgb}, 0.92)`;
    rr(ctx, w * 0.38, h * 0.22, w * 0.24, 8 * s, 4);
    ctx.fill();

    // Subtle luxury marble veining on mansion wall + twin glowing sconces
    if (shot === 'mansion') {
      ctx.strokeStyle = 'rgba(255, 232, 185, 0.06)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.28);
      ctx.bezierCurveTo(w * 0.22, h * 0.34, w * 0.18, h * 0.52, w * 0.36, h * 0.64);
      ctx.moveTo(w, h * 0.24);
      ctx.bezierCurveTo(w * 0.82, h * 0.38, w * 0.88, h * 0.54, w * 0.7, h * 0.68);
      ctx.stroke();
      [0.09, 0.91].forEach((sx) => {
        const scGlow = ctx.createRadialGradient(w * sx, h * 0.42, 4, w * sx, h * 0.42, w * 0.18);
        scGlow.addColorStop(0, 'rgba(255, 224, 150, 0.42)');
        scGlow.addColorStop(1, 'transparent');
        ctx.fillStyle = scGlow;
        ctx.beginPath();
        ctx.arc(w * sx, h * 0.42, w * 0.18, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFE9B3';
        rr(ctx, w * sx - 5 * s, h * 0.39, 10 * s, h * 0.06, 4);
        ctx.fill();
      });
    }

    const mx = w * 0.16;
    const my = h * 0.26;
    const mw = w * 0.68;
    const mh = h * 0.46;
    ctx.fillStyle = '#242330';
    rr(ctx, mx, my, mw, mh, 16);
    ctx.fill();
    ctx.strokeStyle = shot === 'mansion' ? '#C79B46' : '#4B485A';
    ctx.lineWidth = 8 * s;
    ctx.stroke();

    ctx.save();
    rr(ctx, mx + 6, my + 6, mw - 12, mh - 12, 12);
    ctx.clip();
    // Real mirrored 3/4 front face in luxury mirror reflection!
    drawProfileCharacter({
      ctx,
      x: w * 0.5,
      y: my + mh * 1.18,
      scale: s * 1.44,
      facing: 1,
      topColor: topA,
      pantsColor: pantsMain,
      skinColor: skinA,
      hairColor: hairA,
      pose: 'stand',
      outfit,
      rimRgba: theme.rimRgba,
      t,
      blurPx: 1.4 * blurScale,
      emotion: scene.emotionA,
      heldProp: 'ninguno',
    });
    ctx.fillStyle = 'rgba(220, 225, 240, 0.08)';
    ctx.fillRect(mx, my, mw, mh);
    ctx.restore();

    ctx.fillStyle = '#ECEAF2';
    rr(ctx, w * 0.22, h * 0.71, w * 0.56, h * 0.075, 28);
    ctx.fill();

    drawBackViewCharacter(ctx, w * 0.5, h * 0.9, s * 1.85, topA, skinA, hairA, 2 * blurScale);
  } else if (shot === 'cafe') {
    // 11. COUCH BACK-TO-BACK WITH DEPTH-OF-FIELD FOCUS PULL
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, theme.bgMid);
    bg.addColorStop(1, theme.bgBot);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = shadeHex(theme.bgMid, 24);
    rr(ctx, w * 0.34, h * 0.26, w * 0.32, h * 0.14, 6);
    ctx.fill();
    ctx.fillStyle = theme.accentHex;
    ctx.beginPath();
    ctx.arc(w * 0.58, h * 0.31, w * 0.032, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = shadeHex(theme.wallTint, 10);
    rr(ctx, w * 0.04, h * 0.5, w * 0.92, h * 0.24, 24);
    ctx.fill();
    ctx.fillStyle = shadeHex(theme.wallTint, -12);
    rr(ctx, w * 0.02, h * 0.65, w * 0.96, h * 0.12, 18);
    ctx.fill();

    const blurA = localProgress > 0.45 ? 4.5 * blurScale : 0;
    const blurB = localProgress > 0.45 ? 0 : 3.5 * blurScale;

    drawProfileCharacter({
      ctx,
      x: w * 0.28,
      y: h * 0.72,
      scale: s * 1.25,
      facing: 1,
      topColor: topA,
      pantsColor: '#2B3040',
      skinColor: skinA,
      hairColor: hairA,
      pose: 'slouch',
      outfit,
      rimRgba: theme.rimRgba,
      t,
      blurPx: blurA,
      emotion: scene.emotionA,
      heldProp: activeHeldProp,
    });
    drawProfileCharacter({
      ctx,
      x: w * 0.72,
      y: h * 0.72,
      scale: s * 1.25,
      facing: 1,
      topColor: topB,
      pantsColor: '#2D2A38',
      skinColor: skinB,
      hairColor: hairB,
      pose: 'sit_couch',
      hairStyle: 'long',
      outfit: outfit === 'futbol' ? 'casual' : outfit,
      rimRgba: theme.rimRgba,
      t: t + 1,
      blurPx: blurB,
    });
  } else if (shot === 'celda') {
    // 12. RAINY NIGHT STREET WITH STREETLAMP & UMBRELLA
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.75);
    sky.addColorStop(0, theme.bgBot);
    sky.addColorStop(1, theme.bgMid);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    [
      [0.04, 0.35, 0.18, 0.4],
      [0.24, 0.44, 0.16, 0.31],
      [0.64, 0.38, 0.2, 0.37],
      [0.86, 0.32, 0.16, 0.43],
    ].forEach(([bx, by, bw, bh], i) => {
      ctx.fillStyle = shadeHex(theme.bgTop, 6);
      ctx.fillRect(w * bx, h * by, w * bw, h * bh);
      ctx.fillStyle = `rgba(${theme.lightRgb}, 0.55)`;
      for (let r = 0; r < 5; r++) {
        if ((i + r) % 2 === 0) {
          ctx.fillRect(w * (bx + 0.04), h * (by + 0.05 + r * 0.06), w * 0.03, h * 0.02);
        }
      }
    });

    const lc = ctx.createLinearGradient(w * 0.74, h * 0.28, w * 0.74, h * 0.85);
    lc.addColorStop(0, `rgba(${theme.lightRgb}, 0.42)`);
    lc.addColorStop(1, 'transparent');
    ctx.fillStyle = lc;
    ctx.beginPath();
    ctx.moveTo(w * 0.68, h * 0.28);
    ctx.lineTo(w * 0.8, h * 0.28);
    ctx.lineTo(w * 0.96, h * 0.84);
    ctx.lineTo(w * 0.52, h * 0.84);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = theme.floorHex;
    ctx.fillRect(0, h * 0.74, w, h * 0.26);

    drawProfileCharacter({
      ctx,
      x: w * 0.22,
      y: h * 0.75,
      scale: s * 1.22,
      facing: 1,
      topColor: topA,
      pantsColor: '#252936',
      skinColor: skinA,
      hairColor: hairA,
      pose: 'stand',
      outfit,
      rimRgba: theme.rimRgba,
      t,
      jerseyNumber: outfit === 'futbol' ? story.jerseyNumberA : undefined,
      emotion: scene.emotionA,
      heldProp: activeHeldProp,
    });
    drawProfileCharacter({
      ctx,
      x: w * 0.45,
      y: h * 0.75,
      scale: s * 1.22,
      facing: -1,
      topColor: ghostPal.solidHex,
      pantsColor: ghostPal.solidHex,
      skinColor: ghostPal.solidHex,
      hairColor: ghostPal.solidHex,
      pose: 'stand',
      isGhost: true,
      ghostAlpha: 0.74,
      ghostColor,
      t,
    });

    const ux = w * (0.72 + localProgress * 0.14);
    drawProfileCharacter({
      ctx,
      x: ux,
      y: h * 0.75,
      scale: s * 1.2,
      facing: 1,
      topColor: topB,
      pantsColor: '#2B2533',
      skinColor: skinB,
      hairColor: hairB,
      pose: 'walk',
      hairStyle: 'long',
      rimRgba: theme.rimRgba,
      t,
    });
    ctx.fillStyle = theme.accentHex;
    ctx.beginPath();
    ctx.arc(ux + 12 * s, h * 0.48, w * 0.16, Math.PI, 0);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(220, 225, 255, 0.35)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 42; i++) {
      const rx = ((i * 73.1 + t * 80) % (w + 100)) - 50;
      const ry = ((i * 119.3 + t * 480) % (h + 100)) - 50;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 12, ry + 34);
      ctx.stroke();
    }
  } else if (shot === 'podio' || shot === 'escenario') {
    // 13. REAL ARENA STAGE / AWARD PODIUM (spotlights, LED columns, trophy/mic & crowd phone lights!)
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#090912');
    bg.addColorStop(0.6, theme.bgMid);
    bg.addColorStop(1, '#08060D');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Tall arena vertical LED light bars
    for (let i = 0; i < 7; i++) {
      const lx = w * (0.1 + i * 0.133);
      const pulse = 0.28 + 0.25 * Math.sin(t * 2.4 + i * 0.9);
      ctx.fillStyle = `rgba(${theme.accentRgb}, ${pulse})`;
      ctx.fillRect(lx, h * 0.2, 6 * s, h * 0.48);
    }

    // Sweeping arena spotlights from ceiling
    [0.24, 0.5, 0.76].forEach((sx, i) => {
      const sway = Math.sin(t * 1.1 + i * 2) * w * 0.08;
      const cone = ctx.createLinearGradient(w * sx, 0, w * sx + sway, h * 0.76);
      cone.addColorStop(0, `rgba(${theme.lightRgb}, 0.36)`);
      cone.addColorStop(1, 'transparent');
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.moveTo(w * sx - 10 * s, 0);
      ctx.lineTo(w * sx + 10 * s, 0);
      ctx.lineTo(w * sx + sway + w * 0.18, h * 0.76);
      ctx.lineTo(w * sx + sway - w * 0.18, h * 0.76);
      ctx.closePath();
      ctx.fill();
    });

    // Overhead arena steel lighting truss + glowing lamp cans
    ctx.fillStyle = '#141320';
    ctx.fillRect(0, h * 0.12, w, 10 * s);
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1.5;
    for (let tx = 0; tx < w; tx += 36 * s) {
      ctx.beginPath();
      ctx.moveTo(tx, h * 0.12);
      ctx.lineTo(tx + 18 * s, h * 0.12 + 10 * s);
      ctx.lineTo(tx + 36 * s, h * 0.12);
      ctx.stroke();
    }
    [0.24, 0.5, 0.76].forEach((sx) => {
      ctx.fillStyle = '#FFF5D6';
      rr(ctx, w * sx - 12 * s, h * 0.128, 24 * s, 9 * s, 3);
      ctx.fill();
    });

    // Raised stage deck, golden trim edge & vertical LED light reflections
    ctx.fillStyle = '#181422';
    ctx.fillRect(0, h * 0.69, w, h * 0.31);
    for (let i = 0; i < 7; i++) {
      const lx = w * (0.1 + i * 0.133);
      const refG = ctx.createLinearGradient(lx, h * 0.695, lx, h * 0.88);
      refG.addColorStop(0, `rgba(${theme.accentRgb}, 0.24)`);
      refG.addColorStop(1, 'transparent');
      ctx.fillStyle = refG;
      ctx.fillRect(lx - 8 * s, h * 0.695, 16 * s, h * 0.18);
    }
    ctx.fillStyle = theme.accentHex;
    ctx.fillRect(0, h * 0.69, w, 5 * s);
    ctx.fillStyle = 'rgba(255, 245, 210, 0.45)';
    ctx.fillRect(0, h * 0.69, w, 1.5 * s);

    // Stage floor pin-spot pool beneath protagonist
    const heroSpot = ctx.createRadialGradient(w * 0.41, h * 0.71, 6, w * 0.41, h * 0.71, w * 0.22);
    heroSpot.addColorStop(0, `rgba(${theme.lightRgb}, 0.28)`);
    heroSpot.addColorStop(1, 'transparent');
    ctx.fillStyle = heroSpot;
    ctx.beginPath();
    ctx.ellipse(w * 0.41, h * 0.71, w * 0.22, h * 0.032, 0, 0, Math.PI * 2);
    ctx.fill();

    // SMART CONSISTENCY: Never duplicate trophy or microphone!
    // - In 'podio': if hero holds the trophy, show the EMPTY velvet pedestal with pin-spot;
    //   otherwise showcase ONE detailed championship trophy on the pedestal.
    // - In 'escenario': if hero holds the mic, show the EMPTY clip on the stand;
    //   otherwise show the mic docked cleanly in the stand.
    if (shot === 'podio') {
      const px = w * 0.61;
      const py = h * 0.565;
      const pw = w * 0.135;
      const ph = h * 0.135;
      // Overhead dedicated pedestal pin-spot cone
      const pCone = ctx.createLinearGradient(px + pw * 0.5, 0, px + pw * 0.5, py + 12 * s);
      pCone.addColorStop(0, 'rgba(255, 232, 165, 0.24)');
      pCone.addColorStop(1, 'transparent');
      ctx.fillStyle = pCone;
      ctx.beginPath();
      ctx.moveTo(px + pw * 0.3, 0);
      ctx.lineTo(px + pw * 0.7, 0);
      ctx.lineTo(px + pw * 1.18, py + 8 * s);
      ctx.lineTo(px - pw * 0.18, py + 8 * s);
      ctx.closePath();
      ctx.fill();

      // Grounded dark-marble beveled pedestal + gold trim bands
      const pedGrad = ctx.createLinearGradient(px, py, px + pw, py);
      pedGrad.addColorStop(0, '#1D1928');
      pedGrad.addColorStop(0.35, '#2E283F');
      pedGrad.addColorStop(1, '#14111C');
      ctx.fillStyle = pedGrad;
      rr(ctx, px, py, pw, ph, 5);
      ctx.fill();
      ctx.strokeStyle = 'rgba(245, 196, 94, 0.52)';
      ctx.lineWidth = 1.6 * s;
      ctx.strokeRect(px + 2 * s, py + 2 * s, pw - 4 * s, ph - 4 * s);
      // Top bevel cap & crimson velvet cushion
      ctx.fillStyle = '#3B3450';
      rr(ctx, px - 6 * s, py - 5 * s, pw + 12 * s, 9 * s, 3);
      ctx.fill();
      ctx.fillStyle = '#7A1C2C';
      rr(ctx, px + 8 * s, py - 11 * s, pw - 16 * s, 8 * s, 3);
      ctx.fill();

      // Show trophy on pedestal ONLY when hero is NOT already holding it in hand!
      if (activeHeldProp !== 'trofeo') {
        drawDetailedTrophy(ctx, px + pw * 0.5, py - 12 * s, s * 1.05, t, 0.55);
      }

      // Subtle floating gold celebration sparkles on happy/celebration moments
      if (scene.emotionA === 'feliz' || scene.poseA === 'celebrar') {
        ctx.save();
        for (let i = 0; i < 18; i++) {
          const cx = ((i * 67.3 + Math.sin(t * 1.4 + i) * 18) % w + w) % w;
          const cy = ((i * 89.1 + t * (48 + (i % 4) * 16)) % (h * 0.72));
          ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 224, 130, 0.85)' : 'rgba(255, 250, 232, 0.65)';
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(t * 2.2 + i);
          ctx.fillRect(-3.5 * s, -1.6 * s, 7 * s, 3.2 * s);
          ctx.restore();
        }
        ctx.restore();
      }
    } else {
      // Sleek weighted stage microphone stand + draped floor cable
      ctx.strokeStyle = 'rgba(20, 22, 32, 0.88)';
      ctx.lineWidth = 2.6 * s;
      ctx.beginPath();
      ctx.moveTo(w * 0.56, h * 0.695);
      ctx.quadraticCurveTo(w * 0.66, h * 0.725, w * 0.78, h * 0.7);
      ctx.stroke();
      ctx.fillStyle = '#2A3042';
      ctx.beginPath();
      ctx.ellipse(w * 0.56, h * 0.694, 18 * s, 5 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 3 * s;
      ctx.beginPath();
      ctx.moveTo(w * 0.56, h * 0.69);
      ctx.lineTo(w * 0.56, h * 0.51);
      ctx.stroke();
      // Empty U-clip cradle
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 2.4 * s;
      ctx.beginPath();
      ctx.arc(w * 0.56, h * 0.505, 5.5 * s, 0.2, Math.PI - 0.2);
      ctx.stroke();
      // Show mic capsule ONLY when hero isn't already holding it!
      if (activeHeldProp !== 'microfono') {
        ctx.fillStyle = '#1E2430';
        rr(ctx, w * 0.56 - 3 * s, h * 0.49, 6 * s, 18 * s, 2.5);
        ctx.fill();
        ctx.fillStyle = '#E2E8F0';
        ctx.beginPath();
        ctx.arc(w * 0.56, h * 0.486, 6.5 * s, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    drawProfileCharacter({
      ctx,
      x: w * 0.41,
      y: h * 0.71,
      scale: s * 1.32,
      facing: 1,
      topColor: topA,
      pantsColor: pantsMain,
      skinColor: skinA,
      hairColor: hairA,
      pose: scene.poseA === 'celebrar' ? 'celebrate' : 'stand',
      outfit,
      rimRgba: `rgba(${theme.lightRgb}, 0.65)`,
      t,
      jerseyNumber: outfit === 'futbol' ? story.jerseyNumberA : undefined,
      emotion: scene.emotionA,
      heldProp: activeHeldProp,
    });

    // Foreground crowd silhouettes + glowing concert phone lights
    ctx.fillStyle = '#07060C';
    for (let i = 0; i < 11; i++) {
      const cx = w * (i / 10);
      const bob = Math.sin(t * 3 + i * 1.3) * 4 * s;
      ctx.beginPath();
      ctx.arc(cx, h * 0.87 + bob, 20 * s, 0, Math.PI * 2);
      ctx.fill();
      rr(ctx, cx - 24 * s, h * 0.89 + bob, 48 * s, h * 0.14, 16);
      ctx.fill();
      if (i % 2 === 0) {
        ctx.fillStyle = 'rgba(255,244,200,0.85)';
        ctx.beginPath();
        ctx.arc(cx + 8 * s, h * 0.82 + bob, 3.2 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#07060C';
      }
    }
    void drawTopDownPerson;
  } else {
    // 14. SUNSET PARK BENCH + SYMBOLIC BACKPACK
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.75);
    sky.addColorStop(0, theme.bgTop);
    sky.addColorStop(0.55, atmosphereId === 'melancolico' ? '#9F6A68' : theme.bgMid);
    sky.addColorStop(1, atmosphereId === 'ciencia' ? '#3BA3C2' : '#F2BE8A');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    const bldgs = [
      [0.02, 0.36, 0.2, 0.38],
      [0.24, 0.42, 0.18, 0.32],
      [0.46, 0.38, 0.2, 0.36],
      [0.7, 0.34, 0.28, 0.4],
    ];
    bldgs.forEach(([bx, by, bw, bh], i) => {
      ctx.fillStyle = i % 2 === 0 ? shadeHex(theme.bgTop, 16) : shadeHex(theme.bgTop, 8);
      ctx.fillRect(w * bx, h * by, w * bw, h * bh);
      ctx.fillStyle = `rgba(${theme.lightRgb}, 0.72)`;
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 2; c++) {
          if ((i + r + c) % 2 === 0) {
            ctx.fillRect(
              w * (bx + 0.03 + c * 0.07),
              h * (by + 0.04 + r * 0.07),
              w * 0.032,
              h * 0.025
            );
          }
        }
      }
    });

    ctx.fillStyle = theme.floorHex;
    ctx.fillRect(0, h * 0.74, w, h * 0.26);

    ctx.fillStyle = '#8A5D41';
    for (let i = 0; i < 4; i++) {
      rr(ctx, w * 0.06, h * (0.56 + i * 0.028), w * 0.88, h * 0.018, 4);
      ctx.fill();
    }
    ctx.fillStyle = '#56392A';
    rr(ctx, w * 0.06, h * 0.675, w * 0.88, h * 0.025, 6);
    ctx.fill();
    ctx.fillRect(w * 0.14, h * 0.69, w * 0.03, h * 0.09);
    ctx.fillRect(w * 0.83, h * 0.69, w * 0.03, h * 0.09);

    drawProfileCharacter({
      ctx,
      x: w * 0.42,
      y: h * 0.77,
      scale: s * 1.28,
      facing: 1,
      topColor: topA,
      pantsColor: '#2B3040',
      skinColor: skinA,
      hairColor: hairA,
      pose: 'sit_bed',
      rimRgba: theme.rimRgba,
      t,
      emotion: scene.emotionA,
      heldProp: activeHeldProp,
    });

    const bagX = w * 0.64;
    const bagY = h * 0.61;
    ctx.fillStyle = '#A85D43';
    rr(ctx, bagX, bagY, w * 0.14, h * 0.085, 16);
    ctx.fill();
    ctx.fillStyle = '#C97B55';
    rr(ctx, bagX + 6 * s, bagY + 4 * s, w * 0.14 - 12 * s, h * 0.04, 10);
    ctx.fill();
    ctx.fillStyle = theme.accentHex;
    rr(ctx, bagX + w * 0.025, bagY + h * 0.048, w * 0.09, h * 0.026, 6);
    ctx.fill();
  }

  // Script-matched diegetic world props & poetic visual cues (zero cards!)
  drawContextualStoryProps(ctx, w, h, s, t, localProgress, scene, theme);

  // Soft ambient dust motes floating inside camera space
  drawAmbientMotes(ctx, w, h, t, theme.particleRgba, atmosphereId === 'hollywood' ? 24 : 16);

  ctx.restore();

  // ---- VIRAL EMOTION VFX & KINETIC OVERLAYS (outside camera blur) ----
  const emo = scene.emotionA;
  if (emo === 'enojado') {
    // Crisp animated stress/anger sparks flanking upper-center hero zone
    const pulse = 0.65 + 0.35 * Math.sin(t * 9);
    ctx.save();
    ctx.strokeStyle = `rgba(255, 92, 92, ${pulse})`;
    ctx.lineWidth = Math.max(2.5, w * 0.008);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    [
      [w * 0.25, h * 0.38, -1],
      [w * 0.62, h * 0.35, 1],
    ].forEach(([sx, sy, dir]) => {
      const ox = sx + Math.sin(t * 14 + dir) * 4;
      const oy = sy + Math.cos(t * 11) * 3;
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(ox + dir * 16 * s, oy - 12 * s);
      ctx.lineTo(ox + dir * 8 * s, oy + 4 * s);
      ctx.lineTo(ox + dir * 24 * s, oy + 14 * s);
      ctx.stroke();
    });
    ctx.restore();
  } else if (emo === 'feliz') {
    // Rising warm celebratory sparkles
    ctx.save();
    for (let i = 0; i < 8; i++) {
      const px = w * (0.22 + (i * 0.082) + Math.sin(t * 2 + i) * 0.02);
      const py = h * (0.66 - ((localProgress * 0.45 + i * 0.09) % 0.38));
      const alpha = Math.sin(clamp(((localProgress * 1.3 + i * 0.15) % 1), 0, 1) * Math.PI);
      ctx.fillStyle = `rgba(255, 224, 132, ${alpha * 0.8})`;
      const r = (2.5 + (i % 3) * 1.4) * s;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Ticking bedside digital clock on late-night scenes (cama_telefono / escritorio_noche)
  if (shot === 'cama_telefono' || shot === 'escritorio_noche') {
    const minutes = Math.floor(23 * 60 + 10 + localProgress * 232) % (24 * 60);
    const hh = String(Math.floor(minutes / 60)).padStart(2, '0');
    const mm = String(minutes % 60).padStart(2, '0');
    ctx.save();
    ctx.fillStyle = 'rgba(12, 13, 20, 0.84)';
    rr(ctx, w * 0.72, h * 0.62, w * 0.22, h * 0.065, 10);
    ctx.fill();
    ctx.strokeStyle = `rgba(${theme.accentRgb}, 0.5)`;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = theme.accentHex;
    ctx.font = `700 ${Math.round(w * 0.056)}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${hh}:${mm}`, w * 0.83, h * 0.653);
    ctx.restore();
  }

  // Subtle emotional color grading wash (warm amber lift on triumph/happy, cool depth on sad)
  if (emo === 'feliz') {
    const wg = ctx.createLinearGradient(0, 0, 0, h);
    wg.addColorStop(0, 'rgba(255, 206, 128, 0.1)');
    wg.addColorStop(1, 'transparent');
    ctx.fillStyle = wg;
    ctx.fillRect(0, 0, w, h);
  } else if (emo === 'triste') {
    const cg = ctx.createLinearGradient(0, 0, 0, h);
    cg.addColorStop(0, 'rgba(24, 34, 68, 0.18)');
    cg.addColorStop(1, 'rgba(10, 12, 26, 0.16)');
    ctx.fillStyle = cg;
    ctx.fillRect(0, 0, w, h);
  }

  // ---- BATCH 2 VIRAL OVERLAYS (Energy Battery, Big Strikethrough Word, Converging Callouts, Chest Glow) ----
  // Skip floating card overlays inside the frosted glass chat card scene to avoid clashing
  const bubbleRaw = shot === 'rueda_prensa' || shot === 'oficina' ? '' : (scene.bubble || '').trim();
  if (emo === 'feliz' || emo === 'triste' || emo === 'enojado') {
    const cg = ctx.createRadialGradient(w * 0.44, h * 0.56, 2, w * 0.44, h * 0.56, w * 0.14);
    const pulse = 0.22 + 0.14 * Math.sin(t * 4.5);
    cg.addColorStop(
      0,
      emo === 'feliz'
        ? `rgba(255, 224, 130, ${pulse + 0.1})`
        : emo === 'enojado'
        ? `rgba(255, 92, 92, ${pulse + 0.08})`
        : `rgba(176, 132, 255, ${pulse})`
    );
    cg.addColorStop(1, 'transparent');
    ctx.save();
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(w * 0.44, h * 0.56, w * 0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Animated Battery Meter: e.g. bubble "BAT:12->4" (draining) or "BAT:18->85" (recharging)
  if (/^BAT:/i.test(bubbleRaw)) {
    const match = bubbleRaw.match(/^BAT:\s*(\d+)\s*->\s*(\d+)/i);
    if (match) {
      const fromPct = clamp(Number(match[1]), 0, 100);
      const toPct = clamp(Number(match[2]), 0, 100);
      const curPct = Math.round(fromPct + (toPct - fromPct) * easeOutCubic(localProgress));
      const bx = w * 0.56;
      const by = h * 0.37;
      const bw = w * 0.31;
      const bh = h * 0.072;
      const batColor = curPct < 25 ? '#F05B63' : curPct < 60 ? '#F4BE5E' : '#34D399';
      ctx.save();
      // Dotted pointer line connecting hero chest -> battery card
      ctx.setLineDash([4, 5]);
      ctx.strokeStyle = 'rgba(255,255,255,0.52)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(w * 0.45, h * 0.54);
      ctx.lineTo(bx + bw * 0.15, by + bh);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath();
      ctx.arc(w * 0.45, h * 0.54, 4, 0, Math.PI * 2);
      ctx.fill();

      // Label above battery
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 ${Math.round(w * 0.033)}px "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('ENERGÍA', bx + bw * 0.5, by - 12);

      // Battery shell + terminal cap
      ctx.fillStyle = 'rgba(12, 13, 20, 0.86)';
      rr(ctx, bx, by, bw, bh, 10);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      rr(ctx, bx + bw + 3, by + bh * 0.3, 7, bh * 0.4, 3);
      ctx.fill();

      // Dynamic charge fill
      const pad = 6;
      const fillW = Math.max(8, ((bw - pad * 2) * curPct) / 100);
      ctx.fillStyle = batColor;
      rr(ctx, bx + pad, by + pad, fillW, bh - pad * 2, 6);
      ctx.fill();

      // Bold crisp percentage text
      ctx.fillStyle = '#FFFFFF';
      ctx.shadowColor = 'rgba(0,0,0,0.8)';
      ctx.shadowBlur = 6;
      ctx.font = `800 ${Math.round(w * 0.05)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${curPct}%`, bx + bw * 0.5, by + bh * 0.52);
      ctx.restore();
    }
  } else if (/^STAT:/i.test(bubbleRaw)) {
    // Rolling Stat Counter + Progress Bar (e.g. "STAT:0->5|Balones de Oro" or "STAT:0->900|goles")
    const [rangePart, labelPart = ''] = bubbleRaw.slice(5).split('|');
    const m = (rangePart || '').match(/(\d+)\s*->\s*(\d+)/);
    if (m) {
      const fromV = Number(m[1]);
      const toV = Number(m[2]);
      const eased = easeOutCubic(clamp(localProgress * 1.25, 0, 1));
      const curV = Math.round(fromV + (toV - fromV) * eased);
      const formatted = curV.toLocaleString('es-ES');
      const cardW = w * 0.72;
      const cardH = h * 0.14;
      const cx = w * 0.5 - cardW * 0.5;
      const cy = h * 0.74;
      ctx.save();
      ctx.globalAlpha = easeOutCubic(clamp(localProgress / 0.18, 0, 1));
      ctx.fillStyle = 'rgba(12, 13, 22, 0.88)';
      rr(ctx, cx, cy, cardW, cardH, 16);
      ctx.fill();
      ctx.strokeStyle = `rgba(${theme.accentRgb}, 0.65)`;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 ${Math.round(w * 0.108)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(formatted, w * 0.5, cy + cardH * 0.38);

      if (labelPart.trim()) {
        ctx.fillStyle = 'rgba(235, 238, 248, 0.9)';
        ctx.font = `600 ${Math.round(w * 0.036)}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillText(labelPart.trim(), w * 0.5, cy + cardH * 0.7);
      }

      // Slim progress bar inside card bottom
      const barPad = 24;
      const barW = cardW - barPad * 2;
      const barY = cy + cardH - 15;
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      rr(ctx, cx + barPad, barY, barW, 6, 3);
      ctx.fill();
      ctx.fillStyle = theme.accentHex;
      rr(ctx, cx + barPad, barY, Math.max(8, barW * eased), 6, 3);
      ctx.fill();
      ctx.restore();
    }
  } else if (/^TAG:/i.test(bubbleRaw)) {
    // Gently swinging hanging red label tag(s) (e.g. "TAG:FRACASO" or "TAG:TÍMIDO|DISTANTE")
    const tags = bubbleRaw
      .slice(4)
      .split('|')
      .map((x) => x.trim().toUpperCase())
      .filter(Boolean)
      .slice(0, 2);
    tags.forEach((lbl, idx) => {
      const threshold = idx * 0.28;
      if (localProgress < threshold) return;
      const pop = easeOutCubic(clamp((localProgress - threshold) / 0.18, 0, 1));
      const tx = w * (tags.length === 1 ? 0.54 : idx === 0 ? 0.36 : 0.66);
      const ty = h * (0.64 + idx * 0.085);
      const sway = Math.sin(t * 2.8 + idx * 1.4) * 0.06;
      ctx.save();
      ctx.globalAlpha = pop;
      ctx.translate(tx, ty - 26);
      ctx.rotate(sway);
      // Thin string + pin
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-18, 16);
      ctx.moveTo(0, 0);
      ctx.lineTo(18, 16);
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
      ctx.fill();
      // Coral-red hanging placard
      const tw = Math.max(w * 0.3, lbl.length * w * 0.032 + 32);
      const th = h * 0.05;
      ctx.fillStyle = '#D9535F';
      ctx.shadowColor = 'rgba(217,83,95,0.5)';
      ctx.shadowBlur = 14;
      rr(ctx, -tw * 0.5, 16, tw, th, 8);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 ${Math.round(w * 0.034)}px "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(lbl, 0, 16 + th * 0.52);
      ctx.restore();
    });
  } else if (/^Q:/i.test(bubbleRaw)) {
    // Staggered floating mental quote bubbles (e.g. "Q:No basta|¿Y si fallo?|Sigue")
    const quotes = bubbleRaw
      .slice(2)
      .split('|')
      .map((x) => x.trim())
      .filter(Boolean)
      .slice(0, 3);
    quotes.forEach((qText, idx) => {
      const threshold = idx * 0.22;
      if (localProgress < threshold) return;
      const pop = easeOutCubic(clamp((localProgress - threshold) / 0.16, 0, 1));
      const bw = Math.min(w * 0.72, Math.max(w * 0.34, qText.length * w * 0.022 + 34));
      const bh = h * 0.054;
      const bx = idx % 2 === 0 ? w * 0.52 - bw * 0.32 : w * 0.46 - bw * 0.65;
      const by = h * (0.31 + idx * 0.072) + (1 - pop) * 14;
      ctx.save();
      ctx.globalAlpha = pop;
      ctx.fillStyle = 'rgba(248, 245, 240, 0.96)';
      ctx.shadowColor = 'rgba(0,0,0,0.45)';
      ctx.shadowBlur = 14;
      rr(ctx, bx, by, bw, bh, 12);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#181A24';
      ctx.font = `700 ${Math.round(w * 0.034)}px "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(qText, bx + bw * 0.5, by + bh * 0.52);
      ctx.restore();
    });
  } else if (bubbleRaw.startsWith('!~')) {
    // Giant kinetic display word with thick animated red strikethrough (e.g. "!~PEREZA")
    const word = bubbleRaw.slice(2).trim().toUpperCase();
    if (word) {
      const pop = easeOutCubic(clamp(localProgress / 0.22, 0, 1));
      const slashP = easeOutCubic(clamp((localProgress - 0.26) / 0.24, 0, 1));
      ctx.save();
      ctx.globalAlpha = pop;
      const wy = h * 0.44;
      const fs = Math.round(w * (word.length > 9 ? 0.092 : 0.115));
      ctx.font = `800 ${fs}px "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0,0,0,0.65)';
      ctx.shadowBlur = 18;
      ctx.fillStyle = '#F8FAFC';
      ctx.fillText(word, w * 0.5, wy);
      ctx.shadowBlur = 0;
      const tw = ctx.measureText(word).width + 24;
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = Math.max(7, w * 0.018);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(w * 0.5 - tw * 0.5, wy + 2);
      ctx.lineTo(w * 0.5 - tw * 0.5 + tw * slashP, wy - 2);
      ctx.stroke();
      ctx.restore();
    }
  } else if (bubbleRaw.startsWith('^') && bubbleRaw.includes('|')) {
    // 3 converging pointer callout lines + spinning stress aura ring (e.g. "^Críticas|Presión|Soledad")
    const labels = bubbleRaw
      .slice(1)
      .split('|')
      .map((x) => x.trim().toUpperCase())
      .filter(Boolean)
      .slice(0, 3);
    if (labels.length > 0) {
      const ax = w * 0.42;
      const ay = h * 0.52;
      ctx.save();
      // Spinning oval aura ring around shoulders/torso
      ctx.strokeStyle = `rgba(${theme.accentRgb}, 0.5)`;
      ctx.lineWidth = Math.max(4, w * 0.011);
      ctx.beginPath();
      ctx.ellipse(
        ax,
        ay,
        w * 0.24,
        h * 0.036,
        Math.sin(t * 2.2) * 0.05,
        0,
        Math.PI * 2
      );
      ctx.stroke();

      const coords: [number, number][] = [
        [w * 0.16, h * 0.4],
        [w * 0.46, h * 0.3],
        [w * 0.78, h * 0.39],
      ];
      labels.forEach((lbl, idx) => {
        const showP = easeOutCubic(clamp((localProgress - idx * 0.18) / 0.2, 0, 1));
        if (showP <= 0.01) return;
        const [lx, ly] = coords[idx] || coords[0];
        ctx.globalAlpha = showP;
        ctx.strokeStyle = 'rgba(255,255,255,0.72)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(ax, ay - 6);
        ctx.lineTo(lx, ly + 12);
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(ax, ay - 6, 3.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = `700 ${Math.round(w * 0.034)}px "Plus Jakarta Sans", sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(lbl, lx, ly);
      });
      ctx.restore();
    }
  } else if (bubbleRaw.includes('|')) {
    // Kinetic stacked pill chips (e.g. "~Duda|~Miedo|~Excusa" or "Fuerza|Calma|Enfoque")
    const items = bubbleRaw
      .split('|')
      .map((x) => x.trim())
      .filter(Boolean)
      .slice(0, 3);
    if (items.length > 0) {
      ctx.save();
      const chipH = h * 0.052;
      const gap = w * 0.02;
      const chipW = (w * 0.84 - gap * (items.length - 1)) / items.length;
      const startX = w * 0.08;
      const chipY = h * 0.83;
      items.forEach((raw, idx) => {
        const threshold = idx * 0.24;
        if (localProgress < threshold) return;
        const pop = easeOutCubic(clamp((localProgress - threshold) / 0.16, 0, 1));
        const strike = raw.startsWith('~');
        const label = strike ? raw.slice(1).trim() : raw;
        const cx = startX + idx * (chipW + gap);
        const cy = chipY + (1 - pop) * 18;
        ctx.globalAlpha = pop;
        ctx.fillStyle = strike ? 'rgba(246, 244, 240, 0.96)' : 'rgba(255, 255, 255, 0.95)';
        rr(ctx, cx, cy, chipW, chipH, 12);
        ctx.fill();
        ctx.fillStyle = '#181A24';
        ctx.font = `700 ${Math.round(w * 0.036)}px "Plus Jakarta Sans", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, cx + chipW * 0.5, cy + chipH * 0.52);
        if (strike) {
          const slashP = easeOutCubic(clamp((localProgress - threshold - 0.12) / 0.18, 0, 1));
          ctx.strokeStyle = '#E5484D';
          ctx.lineWidth = Math.max(3, w * 0.008);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(cx + chipW * 0.12, cy + chipH * 0.56);
          ctx.lineTo(
            cx + chipW * 0.12 + chipW * 0.76 * slashP,
            cy + chipH * 0.44
          );
          ctx.stroke();
        }
      });
      ctx.restore();
    }
  }

  // Cinematic vignette
  if (story.showVignette !== false) {
    const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.3, w * 0.5, h * 0.5, h * 0.68);
    vig.addColorStop(0, 'transparent');
    vig.addColorStop(1, theme.vignetteRgba);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
  }

  // Smoother cinematic dip-through-shadow transition between cuts
  if (index > 0 && localT < 0.36) {
    const fade = Math.pow(1 - clamp(localT / 0.36, 0, 1), 1.6);
    if (scene.transition === 'flash') {
      ctx.fillStyle = `rgba(${theme.lightRgb}, ${fade * 0.42})`;
      ctx.fillRect(0, 0, w, h);
    } else if (scene.transition === 'fundido') {
      ctx.fillStyle = `rgba(9, 7, 15, ${fade * 0.88})`;
      ctx.fillRect(0, 0, w, h);
    } else {
      ctx.fillStyle = `rgba(9, 7, 15, ${fade * 0.46})`;
      ctx.fillRect(0, 0, w, h);
    }
  }

  drawCineWordCaptions(
    ctx,
    w,
    h,
    scene.narration || scene.headline,
    localProgress,
    localT,
    scene.wordTimings,
    theme,
    story.captionPosition || 'arriba',
    story.captionGlow !== false
  );
}
