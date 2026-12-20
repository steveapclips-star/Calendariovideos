import {
  CameraMode,
  CharacterEmotion,
  CharacterPose,
  CharacterStyleId,
  ColorPalette,
  EyeStyleId,
  LightingMoodId,
  NoteEvent,
  OutfitArchetype,
  OutlineWeightId,
  BodyProportionId,
  StoryBackdrop,
  StoryScene,
  StorySettings,
} from '../types/studio';
import { drawCleanCharacter } from './characterStyles';
import { drawExtraBackdrop, drawLightingOverlay, drawSceneProp } from './sceneProps';
import { renderCinemaProfileFrame } from './cinemaProfileRenderer';

function easeOutBack(x: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const t = Math.max(0, Math.min(1, x));
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function easeOutCubic(x: number): number {
  const t = Math.max(0, Math.min(1, x));
  return 1 - Math.pow(1 - t, 3);
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export function getTotalStoryDuration(story: StorySettings): number {
  const sum = story.scenes.reduce((acc, s) => acc + Math.max(1, Number(s.duration) || 3), 0);
  return Math.max(2, Math.round(sum * 100) / 100);
}

export function getSceneAtTime(
  story: StorySettings,
  t: number
): { scene: StoryScene; index: number; localT: number; localProgress: number; startT: number } {
  const scenes = story.scenes;
  if (!scenes.length) {
    return {
      scene: {
        id: 'empty',
        duration: 4,
        headline: 'Agrega una *escena*',
        subline: 'Usa el panel derecho para empezar',
        bubble: '',
        speaker: 'narrador',
        emotionA: 'neutral',
        emotionB: 'neutral',
        camera: 'normal',
        backdrop: 'balcon',
      },
      index: 0,
      localT: 0,
      localProgress: 0,
      startT: 0,
    };
  }

  let acc = 0;
  for (let i = 0; i < scenes.length; i++) {
    const dur = Math.max(1, Number(scenes[i].duration) || 3);
    if (t < acc + dur || i === scenes.length - 1) {
      const localT = clamp(t - acc, 0, dur);
      return {
        scene: scenes[i],
        index: i,
        localT,
        localProgress: dur > 0 ? localT / dur : 0,
        startT: acc,
      };
    }
    acc += dur;
  }

  const last = scenes[scenes.length - 1];
  return {
    scene: last,
    index: scenes.length - 1,
    localT: last.duration,
    localProgress: 1,
    startT: Math.max(0, acc - last.duration),
  };
}

function parseHeadlineTokens(text: string): { text: string; highlight: boolean }[] {
  const tokens: { text: string; highlight: boolean }[] = [];
  const parts = text.split(/(\*[^*]+\*)/g);
  for (const part of parts) {
    if (!part) continue;
    const isHighlight = part.startsWith('*') && part.endsWith('*') && part.length > 2;
    const clean = isHighlight ? part.slice(1, -1) : part;
    const words = clean.split(/\s+/).filter(Boolean);
    for (const w of words) {
      tokens.push({ text: w, highlight: isHighlight });
    }
  }
  return tokens;
}

function drawViralCaptions(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  headline: string,
  subline: string,
  localT: number,
  palette: ColorPalette,
  position: 'arriba' | 'centro'
) {
  const enter = easeOutBack(localT / 0.34);
  const alpha = clamp(localT / 0.16, 0, 1);

  ctx.save();
  ctx.globalAlpha = alpha;
  const centerY = position === 'centro' ? h * 0.185 : h * 0.145;
  ctx.translate(w * 0.5, centerY);
  const sc = 0.88 + enter * 0.12;
  ctx.scale(sc, sc);

  const tokens = parseHeadlineTokens(headline || '');
  const maxWidth = w * 0.86;
  const fontSize = Math.round(w * (tokens.length > 7 ? 0.068 : 0.08));
  ctx.font = `800 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
  ctx.textBaseline = 'middle';

  const lines: { text: string; highlight: boolean }[][] = [];
  let currentLine: { text: string; highlight: boolean }[] = [];
  let lineW = 0;
  const spaceW = ctx.measureText(' ').width;

  for (const tok of tokens) {
    const tw = ctx.measureText(tok.text).width;
    if (currentLine.length > 0 && lineW + spaceW + tw > maxWidth) {
      lines.push(currentLine);
      currentLine = [tok];
      lineW = tw;
    } else {
      lineW += (currentLine.length > 0 ? spaceW : 0) + tw;
      currentLine.push(tok);
    }
  }
  if (currentLine.length > 0) lines.push(currentLine);

  const lineH = fontSize * 1.16;
  const startY = -((lines.length - 1) * lineH) * 0.5;

  lines.forEach((line, li) => {
    const totalW =
      line.reduce((acc, tk) => acc + ctx.measureText(tk.text).width, 0) +
      Math.max(0, line.length - 1) * spaceW;
    let x = -totalW * 0.5;
    const y = startY + li * lineH;

    line.forEach((tk) => {
      const tw = ctx.measureText(tk.text).width;
      ctx.textAlign = 'left';
      ctx.lineJoin = 'round';
      ctx.lineWidth = Math.max(5, w * 0.016);
      ctx.strokeStyle = 'rgba(8, 9, 16, 0.9)';
      ctx.strokeText(tk.text, x, y);
      ctx.fillStyle = tk.highlight ? palette.secondary || '#FFD447' : '#FFFFFF';
      ctx.fillText(tk.text, x, y);
      x += tw + spaceW;
    });
  });

  if (subline && subline.trim()) {
    const subSize = Math.round(w * 0.039);
    const subY = startY + lines.length * lineH + fontSize * 0.16;
    ctx.font = `700 ${subSize}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center';
    const measured = Math.min(w * 0.84, ctx.measureText(subline).width + w * 0.08);
    const pillH = subSize * 1.62;

    drawRoundedRect(ctx, -measured * 0.5, subY - pillH * 0.5, measured, pillH, pillH * 0.48);
    ctx.fillStyle = 'rgba(10, 11, 18, 0.82)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.lineWidth = Math.max(1.5, w * 0.003);
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(subline, 0, subY + 1, w * 0.78);
  }

  ctx.restore();
}

function drawSpeechBubble(
  ctx: CanvasRenderingContext2D,
  w: number,
  x: number,
  y: number,
  text: string,
  tailDirection: 'left' | 'right' | 'center',
  localT: number,
  accentColor: string
) {
  if (!text || !text.trim()) return;
  const pop = easeOutBack((localT - 0.08) / 0.28);
  if (pop <= 0.02) return;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(pop, pop);

  const fontSize = Math.round(w * 0.039);
  ctx.font = `700 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
  const maxTextW = w * 0.5;
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxTextW && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);

  const padX = w * 0.048;
  const padY = w * 0.029;
  const lineH = fontSize * 1.24;
  const textW = Math.max(...lines.map((l) => ctx.measureText(l).width), w * 0.14);
  const bw = Math.min(w * 0.62, textW + padX * 2);
  const bh = lines.length * lineH + padY * 2;

  // Ambient soft drop shadow
  drawRoundedRect(ctx, -bw * 0.5, -bh + 10, bw, bh, w * 0.052);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.fill();

  // Warm cream bubble body
  drawRoundedRect(ctx, -bw * 0.5, -bh, bw, bh, w * 0.052);
  ctx.fillStyle = '#FFFDF9';
  ctx.fill();
  ctx.lineWidth = Math.max(2, w * 0.0045);
  ctx.strokeStyle = 'rgba(20, 20, 30, 0.22)';
  ctx.stroke();

  // Tail
  const tailX = tailDirection === 'left' ? -bw * 0.16 : tailDirection === 'right' ? bw * 0.16 : 0;
  ctx.beginPath();
  ctx.moveTo(tailX - w * 0.022, -3);
  ctx.lineTo(
    tailX + (tailDirection === 'left' ? -w * 0.032 : tailDirection === 'right' ? w * 0.032 : 0),
    w * 0.038
  );
  ctx.lineTo(tailX + w * 0.022, -3);
  ctx.closePath();
  ctx.fillStyle = '#FFFDF9';
  ctx.fill();

  // Subtle accent bar
  ctx.fillStyle = accentColor;
  drawRoundedRect(ctx, -w * 0.045, -bh + w * 0.013, w * 0.09, w * 0.008, 4);
  ctx.fill();

  // Text
  ctx.fillStyle = '#181822';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const startY = -bh + padY + lineH * 0.54;
  lines.forEach((l, idx) => {
    ctx.fillText(l, 0, startY + idx * lineH, bw - padX * 1.35);
  });

  ctx.restore();
}

function drawFloatingBokeh(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  color: string,
  count: number,
  petalMode = false
) {
  ctx.save();
  for (let i = 0; i < count; i++) {
    const seed = i * 37.3 + 11.7;
    const baseX = (Math.sin(seed) * 0.5 + 0.5) * w;
    const driftX = Math.sin(t * 0.7 + i) * w * 0.04;
    const x = baseX + driftX;
    const y = (((Math.cos(seed * 1.3) * 0.5 + 0.5) * h) + t * (petalMode ? 48 : -18) + h * 10) % h;
    const r = w * (0.006 + (i % 4) * 0.0055);

    ctx.fillStyle = color;
    ctx.globalAlpha = 0.14 + (i % 3) * 0.08;
    if (petalMode) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(t * 1.2 + i);
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.3, r * 0.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  backdrop: StoryBackdrop,
  t: number
) {
  if (drawExtraBackdrop(ctx, w, h, backdrop, t)) {
    return;
  }
  if (backdrop === 'balcon') {
    // Romantic telenovela sunset balcony overlooking twinkling city
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.74);
    sky.addColorStop(0, '#221738');
    sky.addColorStop(0.35, '#6C2D5C');
    sky.addColorStop(0.7, '#D95D67');
    sky.addColorStop(1, '#FFB57A');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Warm sun halo
    const sunGrad = ctx.createRadialGradient(w * 0.5, h * 0.53, w * 0.02, w * 0.5, h * 0.53, w * 0.42);
    sunGrad.addColorStop(0, 'rgba(255, 244, 210, 0.92)');
    sunGrad.addColorStop(0.28, 'rgba(255, 198, 128, 0.5)');
    sunGrad.addColorStop(1, 'transparent');
    ctx.fillStyle = sunGrad;
    ctx.fillRect(0, h * 0.15, w, h * 0.62);

    // Soft clouds
    ctx.fillStyle = 'rgba(255, 218, 185, 0.22)';
    for (let i = 0; i < 4; i++) {
      const cx = ((i * 0.31 + t * 0.008) % 1.2 - 0.1) * w;
      const cy = h * (0.28 + (i % 2) * 0.07);
      ctx.beginPath();
      ctx.ellipse(cx, cy, w * 0.18, h * 0.024, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Distant twilight skyline
    const towers = [
      [0.02, 0.48, 0.12, 0.25],
      [0.14, 0.53, 0.1, 0.2],
      [0.25, 0.45, 0.11, 0.28],
      [0.64, 0.46, 0.12, 0.27],
      [0.77, 0.51, 0.11, 0.22],
      [0.88, 0.44, 0.14, 0.29],
    ];
    towers.forEach(([bx, by, bw, bh], idx) => {
      ctx.fillStyle = idx % 2 === 0 ? '#271A36' : '#322042';
      ctx.fillRect(w * bx, h * by, w * bw, h * bh);
      ctx.fillStyle = 'rgba(255, 224, 150, 0.5)';
      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 2; c++) {
          if ((idx + r + c) % 2 === 0) {
            ctx.fillRect(
              w * (bx + 0.02 + c * 0.04),
              h * (by + 0.025 + r * 0.032),
              w * 0.016,
              h * 0.011
            );
          }
        }
      }
    });

    // Elegant terrace railing & stone balustrade
    ctx.fillStyle = '#24182D';
    ctx.fillRect(0, h * 0.63, w, h * 0.022);
    for (let x = w * 0.06; x < w; x += w * 0.095) {
      ctx.fillRect(x, h * 0.64, w * 0.026, h * 0.1);
    }
    ctx.fillStyle = '#1E1426';
    ctx.fillRect(0, h * 0.725, w, h * 0.275);
    ctx.fillStyle = '#382542';
    ctx.fillRect(0, h * 0.72, w, h * 0.014);

    // Floating rose-gold petals
    drawFloatingBokeh(ctx, w, h, t, '#FFD1C1', 16, true);
  } else if (backdrop === 'mansion') {
    // Dramatic golden chandelier mansion hall (classic telenovela twist!)
    const wall = ctx.createLinearGradient(0, 0, 0, h * 0.74);
    wall.addColorStop(0, '#1D141F');
    wall.addColorStop(0.6, '#36212C');
    wall.addColorStop(1, '#261820');
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, w, h);

    // Grand central arched doorway
    ctx.fillStyle = '#141B2E';
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.42, w * 0.25, Math.PI, 0);
    ctx.lineTo(w * 0.75, h * 0.72);
    ctx.lineTo(w * 0.25, h * 0.72);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#C9A25B';
    ctx.lineWidth = w * 0.012;
    ctx.stroke();

    // Velvet curtains flanking the arch
    ctx.fillStyle = '#6B1F30';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w * 0.25, 0);
    ctx.quadraticCurveTo(w * 0.22, h * 0.4, w * 0.12, h * 0.72);
    ctx.lineTo(0, h * 0.72);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(w, 0);
    ctx.lineTo(w * 0.75, 0);
    ctx.quadraticCurveTo(w * 0.78, h * 0.4, w * 0.88, h * 0.72);
    ctx.lineTo(w, h * 0.72);
    ctx.closePath();
    ctx.fill();

    // Warm golden chandelier glow
    const glow = ctx.createRadialGradient(w * 0.5, h * 0.3, w * 0.02, w * 0.5, h * 0.34, w * 0.5);
    glow.addColorStop(0, 'rgba(255, 224, 145, 0.42)');
    glow.addColorStop(1, 'transparent');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h * 0.72);

    // Chandelier silhouette
    ctx.strokeStyle = '#E5C07B';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(w * 0.5, 0);
    ctx.lineTo(w * 0.5, h * 0.26);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.275, w * 0.14, h * 0.022, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Marble checkered floor
    ctx.fillStyle = '#2A2229';
    ctx.fillRect(0, h * 0.72, w, h * 0.28);
    // Red carpet runner
    ctx.fillStyle = '#7E1D2F';
    ctx.beginPath();
    ctx.moveTo(w * 0.35, h * 0.72);
    ctx.lineTo(w * 0.65, h * 0.72);
    ctx.lineTo(w * 0.86, h);
    ctx.lineTo(w * 0.14, h);
    ctx.closePath();
    ctx.fill();
    drawFloatingBokeh(ctx, w, h, t, '#FFE0A3', 14);
  } else if (backdrop === 'cafe') {
    // Cozy warm golden café with string lights
    const bg = ctx.createLinearGradient(0, 0, 0, h * 0.74);
    bg.addColorStop(0, '#2B1F21');
    bg.addColorStop(1, '#4C352E');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Big arched café window with warm sunset bokeh
    drawRoundedRect(ctx, w * 0.1, h * 0.22, w * 0.8, h * 0.34, w * 0.04);
    const winGrad = ctx.createLinearGradient(0, h * 0.22, 0, h * 0.56);
    winGrad.addColorStop(0, '#E88D72');
    winGrad.addColorStop(0.55, '#F6B881');
    winGrad.addColorStop(1, '#FFE3B0');
    ctx.fillStyle = winGrad;
    ctx.fill();
    ctx.strokeStyle = '#26181A';
    ctx.lineWidth = w * 0.018;
    ctx.stroke();

    // Edison string lights draped across top
    ctx.strokeStyle = '#1E1416';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.23);
    ctx.quadraticCurveTo(w * 0.5, h * 0.31, w, h * 0.23);
    ctx.stroke();
    for (let i = 1; i <= 6; i++) {
      const u = i / 7;
      const lx = u * w;
      const ly = (1 - u) * (1 - u) * h * 0.23 + 2 * (1 - u) * u * h * 0.31 + u * u * h * 0.23;
      const bulbGlow = ctx.createRadialGradient(lx, ly + 8, 2, lx, ly + 8, w * 0.065);
      bulbGlow.addColorStop(0, 'rgba(255, 232, 160, 0.78)');
      bulbGlow.addColorStop(1, 'transparent');
      ctx.fillStyle = bulbGlow;
      ctx.beginPath();
      ctx.arc(lx, ly + 8, w * 0.065, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFF6D6';
      ctx.beginPath();
      ctx.arc(lx, ly + 8, w * 0.014, 0, Math.PI * 2);
      ctx.fill();
    }

    // Café wood floor + table
    ctx.fillStyle = '#33221F';
    ctx.fillRect(0, h * 0.72, w, h * 0.28);
    ctx.fillStyle = '#6B4636';
    ctx.fillRect(0, h * 0.71, w, h * 0.02);
    drawFloatingBokeh(ctx, w, h, t, '#FFE6B8', 12);
  } else if (backdrop === 'estadio') {
    // Dramatic night stadium pitch with floodlights (Ronaldo / Football stories!)
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.72);
    sky.addColorStop(0, '#070E1B');
    sky.addColorStop(0.55, '#10243E');
    sky.addColorStop(1, '#1A3B5C');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Dual dramatic stadium floodlight towers
    [0.14, 0.86].forEach((fx) => {
      const cone = ctx.createRadialGradient(w * fx, h * 0.21, w * 0.02, w * fx, h * 0.36, w * 0.55);
      cone.addColorStop(0, 'rgba(220, 240, 255, 0.7)');
      cone.addColorStop(0.35, 'rgba(130, 195, 255, 0.18)');
      cone.addColorStop(1, 'transparent');
      ctx.fillStyle = cone;
      ctx.fillRect(0, 0, w, h * 0.75);

      drawRoundedRect(ctx, w * fx - w * 0.06, h * 0.18, w * 0.12, h * 0.055, 8);
      ctx.fillStyle = '#F0F9FF';
      ctx.fill();
    });

    // Blurred crowd stands silhouette
    ctx.fillStyle = '#0D192B';
    ctx.fillRect(0, h * 0.44, w, h * 0.28);
    // Twinkling camera flashes in crowd
    for (let i = 0; i < 42; i++) {
      const cx = ((Math.sin(i * 71.3) * 0.5 + 0.5) * 0.96 + 0.02) * w;
      const cy = ((Math.cos(i * 33.9) * 0.5 + 0.5) * 0.2 + 0.47) * h;
      const flash = Math.sin(t * 4.5 + i * 2.3) > 0.7 ? 0.9 : 0.22;
      ctx.fillStyle = i % 3 === 0 ? `rgba(255, 224, 150, ${flash})` : `rgba(225, 242, 255, ${flash})`;
      ctx.beginPath();
      ctx.arc(cx, cy, w * (flash > 0.5 ? 0.008 : 0.004), 0, Math.PI * 2);
      ctx.fill();
    }

    // Lush night emerald grass pitch
    const pitch = ctx.createLinearGradient(0, h * 0.7, 0, h);
    pitch.addColorStop(0, '#1C6E42');
    pitch.addColorStop(1, '#0F4428');
    ctx.fillStyle = pitch;
    ctx.fillRect(0, h * 0.7, w, h * 0.3);

    // White pitch stripes & line
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    for (let s = 0; s < 5; s++) {
      ctx.fillRect(w * (s * 0.2), h * 0.7, w * 0.1, h * 0.3);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = Math.max(3, w * 0.006);
    ctx.beginPath();
    ctx.moveTo(0, h * 0.74);
    ctx.lineTo(w, h * 0.74);
    ctx.stroke();

    drawFloatingBokeh(ctx, w, h, t, '#E0F2FE', 16);
  } else if (backdrop === 'vestuario') {
    // Sleek pro football locker room
    const bg = ctx.createLinearGradient(0, 0, 0, h * 0.74);
    bg.addColorStop(0, '#121826');
    bg.addColorStop(1, '#1E273B');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Lockers row
    for (let i = 0; i < 4; i++) {
      const lx = w * (0.06 + i * 0.225);
      drawRoundedRect(ctx, lx, h * 0.26, w * 0.2, h * 0.44, w * 0.015);
      ctx.fillStyle = i % 2 === 0 ? '#182032' : '#141B2B';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.1)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Overhead warm LED accent per locker
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(lx + w * 0.03, h * 0.28, w * 0.14, h * 0.008);
    }

    // Spotlight from ceiling
    const spot = ctx.createRadialGradient(w * 0.5, h * 0.24, w * 0.02, w * 0.5, h * 0.48, w * 0.55);
    spot.addColorStop(0, 'rgba(255, 224, 165, 0.28)');
    spot.addColorStop(1, 'transparent');
    ctx.fillStyle = spot;
    ctx.fillRect(0, h * 0.2, w, h * 0.65);

    ctx.fillStyle = '#0F141F';
    ctx.fillRect(0, h * 0.7, w, h * 0.3);
  } else if (backdrop === 'sala') {
    const wallGrad = ctx.createLinearGradient(0, 0, 0, h * 0.72);
    wallGrad.addColorStop(0, '#1E2236');
    wallGrad.addColorStop(1, '#312C40');
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, w, h);

    // Warm sunset window
    drawRoundedRect(ctx, w * 0.09, h * 0.24, w * 0.34, h * 0.24, w * 0.024);
    const skyGrad = ctx.createLinearGradient(0, h * 0.24, 0, h * 0.48);
    skyGrad.addColorStop(0, '#FF9E6D');
    skyGrad.addColorStop(1, '#FFD58E');
    ctx.fillStyle = skyGrad;
    ctx.fill();
    ctx.strokeStyle = '#252636';
    ctx.lineWidth = w * 0.014;
    ctx.stroke();

    // Framed art
    drawRoundedRect(ctx, w * 0.61, h * 0.27, w * 0.27, h * 0.17, w * 0.016);
    ctx.fillStyle = '#F5EDE1';
    ctx.fill();
    ctx.fillStyle = '#E06055';
    ctx.beginPath();
    ctx.arc(w * 0.71, h * 0.34, w * 0.052, 0, Math.PI * 2);
    ctx.fill();

    // Cozy sofa
    drawRoundedRect(ctx, w * 0.12, h * 0.56, w * 0.76, h * 0.14, w * 0.045);
    ctx.fillStyle = '#B84E43';
    ctx.fill();
    drawRoundedRect(ctx, w * 0.08, h * 0.625, w * 0.84, h * 0.12, w * 0.032);
    ctx.fillStyle = '#D96459';
    ctx.fill();

    ctx.fillStyle = '#382B28';
    ctx.fillRect(0, h * 0.72, w, h * 0.28);
    drawFloatingBokeh(ctx, w, h, t, '#FFE4A3', 10);
  } else if (backdrop === 'oficina') {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#0D1322');
    grad.addColorStop(0.7, '#162036');
    grad.addColorStop(1, '#10141F');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    drawRoundedRect(ctx, w * 0.08, h * 0.22, w * 0.84, h * 0.3, w * 0.025);
    ctx.fillStyle = '#090F1D';
    ctx.fill();
    const buildings = [
      [0.11, 0.36, 0.09, 0.16],
      [0.22, 0.31, 0.12, 0.21],
      [0.37, 0.38, 0.1, 0.14],
      [0.5, 0.28, 0.13, 0.24],
      [0.66, 0.34, 0.11, 0.18],
      [0.79, 0.32, 0.1, 0.2],
    ];
    buildings.forEach(([bx, by, bw, bh], idx) => {
      ctx.fillStyle = idx % 2 === 0 ? '#162238' : '#1E2C47';
      ctx.fillRect(w * bx, h * by, w * bw, h * bh);
      ctx.fillStyle = 'rgba(255, 224, 150, 0.55)';
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 2; c++) {
          if ((idx + r + c) % 2 === 0) {
            ctx.fillRect(w * (bx + 0.02 + c * 0.036), h * (by + 0.025 + r * 0.032), w * 0.018, h * 0.012);
          }
        }
      }
    });
    ctx.strokeStyle = '#26344F';
    ctx.lineWidth = w * 0.014;
    drawRoundedRect(ctx, w * 0.08, h * 0.22, w * 0.84, h * 0.3, w * 0.025);
    ctx.stroke();

    ctx.fillStyle = '#1D2230';
    ctx.fillRect(0, h * 0.72, w, h * 0.28);
  } else if (backdrop === 'cocina') {
    ctx.fillStyle = '#242D38';
    ctx.fillRect(0, 0, w, h);
    const lightCone = ctx.createRadialGradient(w * 0.5, h * 0.34, w * 0.02, w * 0.5, h * 0.48, w * 0.5);
    lightCone.addColorStop(0, 'rgba(255, 224, 150, 0.32)');
    lightCone.addColorStop(1, 'transparent');
    ctx.fillStyle = lightCone;
    ctx.fillRect(0, h * 0.22, w, h * 0.55);
    ctx.fillStyle = '#E07A5F';
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.31, w * 0.09, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#333C46';
    ctx.fillRect(0, h * 0.72, w, h * 0.28);
    ctx.fillStyle = '#EFE8DC';
    ctx.fillRect(0, h * 0.71, w, h * 0.02);
  } else if (backdrop === 'celda') {
    ctx.fillStyle = '#11161E';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1D2530';
    for (let i = 0; i < 8; i++) {
      ctx.fillRect(w * (0.08 + i * 0.12), h * 0.18, w * 0.024, h * 0.55);
    }
    const swing = Math.sin(t * 1.4) * w * 0.055;
    const cone = ctx.createLinearGradient(w * 0.5 + swing * 0.2, h * 0.24, w * 0.5 + swing, h * 0.8);
    cone.addColorStop(0, 'rgba(255, 240, 195, 0.32)');
    cone.addColorStop(1, 'rgba(255, 240, 195, 0.02)');
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(w * 0.44 + swing * 0.2, h * 0.24);
    ctx.lineTo(w * 0.56 + swing * 0.2, h * 0.24);
    ctx.lineTo(w * 0.92 + swing, h * 0.82);
    ctx.lineTo(w * 0.08 + swing, h * 0.82);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0D1017';
    ctx.fillRect(0, h * 0.72, w, h * 0.28);
  } else {
    // Calle atardecer
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.74);
    sky.addColorStop(0, '#2A2344');
    sky.addColorStop(0.55, '#B44E5C');
    sky.addColorStop(1, '#F2A66D');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255, 232, 185, 0.85)';
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.5, w * 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2B223C';
    ctx.fillRect(0, h * 0.49, w * 0.22, h * 0.24);
    ctx.fillRect(w * 0.63, h * 0.52, w * 0.15, h * 0.21);
    ctx.fillRect(w * 0.79, h * 0.46, w * 0.21, h * 0.27);
    ctx.fillStyle = '#201C2C';
    ctx.fillRect(0, h * 0.72, w, h * 0.28);
  }
}

function applyCameraTransform(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  camera: CameraMode,
  localProgress: number
) {
  let zoom = 1;
  let offsetX = 0;
  let offsetY = 0;

  if (camera === "zoom") {
    zoom = 1 + easeOutCubic(localProgress) * 0.12;
  } else if (camera === "enfoqueA") {
    zoom = 1.24 + Math.sin(localProgress * Math.PI) * 0.04;
    offsetX = w * 0.14;
    offsetY = h * 0.04;
  } else if (camera === "enfoqueB") {
    zoom = 1.24 + Math.sin(localProgress * Math.PI) * 0.04;
    offsetX = -w * 0.14;
    offsetY = h * 0.04;
  } else if (camera === "impacto") {
    const punch = easeOutBack(clamp(localProgress * 4.2, 0, 1));
    zoom = 1 + punch * 0.16;
  } else if (camera === "paneo-izq") {
    zoom = 1.1;
    offsetX = w * (0.06 - easeOutCubic(localProgress) * 0.12);
  } else if (camera === "paneo-der") {
    zoom = 1.1;
    offsetX = w * (-0.06 + easeOutCubic(localProgress) * 0.12);
  }

  ctx.translate(w * 0.5, h * 0.52);
  ctx.scale(zoom, zoom);
  ctx.translate(-w * 0.5 + offsetX, -h * 0.52 + offsetY);
}

function drawDilemaStory(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  story: StorySettings,
  scene: StoryScene,
  t: number,
  localT: number,
  localProgress: number,
  palette: ColorPalette
) {
  ctx.save();
  applyCameraTransform(ctx, w, h, scene.camera, localProgress);
  drawBackdrop(ctx, w, h, scene.backdrop || "estadio", t);

  const charScale = w / 540;
  const charY = h * 0.66;
  const speakingA = scene.speaker === "A";
  const speakingB = scene.speaker === "B";
  const outfit: OutfitArchetype = story.outfit || "futbol";
  const charStyle: CharacterStyleId = story.characterStyle || "editorial";
  const eyeStyle: EyeStyleId = story.eyeStyle || "punto";
  const outlineWeight: OutlineWeightId = story.outlineWeight || "medio";
  const proportion: BodyProportionId = story.bodyProportion || "estilizado";
  const lightingMood: LightingMoodId = story.lightingMood || "estadio";
  const poseA: CharacterPose = scene.poseA || (speakingA ? "hablar" : "idle");
  const poseB: CharacterPose = scene.poseB || (speakingB ? "hablar" : "idle");

  // Contextual story prop floating in center gap
  drawSceneProp(ctx, w, h, scene.prop, t, palette.secondary || "#FFD447");

  drawCleanCharacter({
    ctx,
    x: w * 0.27,
    y: charY,
    scale: charScale * 0.99,
    style: charStyle,
    eyeStyle,
    outlineWeight,
    proportion,
    outfit,
    colorOutfit: story.colorA || palette.primary,
    skinColor: story.skinColorA || "#E8B896",
    hairColor: story.hairColorA || "#1B161C",
    eyeColor: story.eyeColorA || "#151821",
    variant: "A",
    jerseyNum: story.jerseyNumberA,
    emotion: scene.emotionA,
    pose: poseA,
    isSpeaking: speakingA,
    facing: 1,
    t,
    nameBadge: story.showNameBadges ? story.nameA : undefined,
  });

  drawCleanCharacter({
    ctx,
    x: w * 0.73,
    y: charY,
    scale: charScale * 0.99,
    style: charStyle,
    eyeStyle,
    outlineWeight,
    proportion,
    outfit,
    colorOutfit: story.colorB || palette.secondary,
    skinColor: story.skinColorB || "#DCAB8B",
    hairColor: story.hairColorB || "#42241F",
    eyeColor: story.eyeColorB || "#151821",
    variant: "B",
    jerseyNum: undefined,
    emotion: scene.emotionB,
    pose: poseB,
    isSpeaking: speakingB,
    facing: -1,
    t,
    nameBadge: story.showNameBadges ? story.nameB : undefined,
  });

  if (scene.bubble) {
    if (speakingA) {
      drawSpeechBubble(ctx, w, w * 0.34, h * 0.435, scene.bubble, "left", localT, story.colorA || palette.primary);
    } else if (speakingB) {
      drawSpeechBubble(ctx, w, w * 0.66, h * 0.435, scene.bubble, "right", localT, story.colorB || palette.secondary);
    } else {
      drawSpeechBubble(ctx, w, w * 0.5, h * 0.41, scene.bubble, "center", localT, palette.secondary);
    }
  }
  ctx.restore();

  // Dynamic lighting mood overlay
  drawLightingOverlay(ctx, w, h, lightingMood);

  drawViralCaptions(
    ctx,
    w,
    h,
    scene.headline,
    scene.subline,
    localT,
    palette,
    story.captionPosition
  );
}

function drawPixelProp(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  unit: number,
  icon: string,
  color: string
) {
  ctx.save();
  ctx.fillStyle = color;
  const map: Record<string, string[]> = {
    '?': ['.XXX.', 'X...X', '...X.', '..X..', '.....', '..X..'],
    '!': ['..X..', '..X..', '..X..', '..X..', '.....', '..X..'],
    idea: ['.XXX.', 'X...X', 'X...X', '.XXX.', '.XXX.', '..X..'],
    corazon: ['.X.X.', 'XXXXX', 'XXXXX', '.XXX.', '..X..'],
    rayo: ['..XX.', '.XX..', 'XXXXX', '..XX.', '.XX..'],
    reloj: ['.XXX.', 'X.X.X', 'X.XX.', 'X...X', '.XXX.'],
  };
  const grid = map[icon] || map['?'];
  const gw = grid[0].length * unit;
  const gh = grid.length * unit;
  grid.forEach((row, r) => {
    for (let c = 0; c < row.length; c++) {
      if (row[c] === 'X') {
        drawRoundedRect(
          ctx,
          cx - gw * 0.5 + c * unit,
          cy - gh * 0.5 + r * unit,
          unit * 0.92,
          unit * 0.92,
          unit * 0.16
        );
        ctx.fill();
      }
    }
  });
  ctx.restore();
}

function drawPixelMascotStory(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  story: StorySettings,
  scene: StoryScene,
  t: number,
  localT: number,
  localProgress: number,
  palette: ColorPalette
) {
  const bg = ctx.createRadialGradient(w * 0.48, h * 0.52, w * 0.05, w * 0.5, h * 0.5, h * 0.65);
  bg.addColorStop(0, '#1B253A');
  bg.addColorStop(0.65, '#0F1523');
  bg.addColorStop(1, '#080A11');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 28; i++) {
    const sx = ((Math.sin(i * 45.2) * 0.5 + 0.5) * 0.9 + 0.05) * w;
    const sy = ((Math.cos(i * 19.7) * 0.5 + 0.5) * 0.55 + 0.05) * h;
    const twinkle = 0.25 + 0.65 * Math.abs(Math.sin(t * 2.1 + i));
    ctx.fillStyle = `rgba(255,245,214,${twinkle})`;
    ctx.fillRect(sx, sy, w * 0.006, w * 0.006);
  }

  ctx.save();
  applyCameraTransform(ctx, w, h, scene.camera, localProgress);

  const deskY = h * 0.695;
  ctx.fillStyle = '#181E2E';
  ctx.fillRect(w * 0.08, deskY, w * 0.84, h * 0.035);
  ctx.fillStyle = '#0F1420';
  ctx.fillRect(w * 0.14, deskY + h * 0.035, w * 0.04, h * 0.15);
  ctx.fillRect(w * 0.82, deskY + h * 0.035, w * 0.04, h * 0.15);

  const lapGlow = ctx.createRadialGradient(
    w * 0.72,
    deskY - h * 0.06,
    w * 0.02,
    w * 0.72,
    deskY - h * 0.06,
    w * 0.34
  );
  lapGlow.addColorStop(0, 'rgba(92, 200, 255, 0.34)');
  lapGlow.addColorStop(1, 'transparent');
  ctx.fillStyle = lapGlow;
  ctx.beginPath();
  ctx.arc(w * 0.72, deskY - h * 0.06, w * 0.34, 0, Math.PI * 2);
  ctx.fill();

  drawRoundedRect(ctx, w * 0.62, deskY - h * 0.085, w * 0.2, h * 0.082, w * 0.012);
  ctx.fillStyle = '#1E293B';
  ctx.fill();
  ctx.strokeStyle = '#60A5FA';
  ctx.lineWidth = Math.max(2, w * 0.004);
  ctx.stroke();

  const mx = w * 0.36;
  const bounce = Math.sin(t * 4.2) * w * 0.012;
  const my = deskY - h * 0.145 + bounce;
  const u = w * 0.036;
  const bodyColor = story.colorA || '#FF7A3D';

  const aura = ctx.createRadialGradient(mx, my, u * 0.6, mx, my, u * 6.5);
  aura.addColorStop(0, 'rgba(255, 138, 76, 0.34)');
  aura.addColorStop(1, 'transparent');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(mx, my, u * 6.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FFD447';
  drawRoundedRect(ctx, mx - u * 0.35, my - u * 4.1, u * 0.7, u * 1.1, u * 0.16);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(mx, my - u * 4.35, u * 0.55, 0, Math.PI * 2);
  ctx.fill();

  drawRoundedRect(ctx, mx - u * 3.1, my - u * 3.0, u * 6.2, u * 5.2, u * 0.55);
  ctx.fillStyle = bodyColor;
  ctx.fill();

  ctx.fillStyle = '#D95D24';
  drawRoundedRect(ctx, mx - u * 1.9, deskY - h * 0.052, u * 1.3, h * 0.052, u * 0.2);
  ctx.fill();
  drawRoundedRect(ctx, mx + u * 0.6, deskY - h * 0.052, u * 1.3, h * 0.052, u * 0.2);
  ctx.fill();

  const armWave = Math.sin(t * 7) * u * 0.45;
  ctx.fillStyle = bodyColor;
  drawRoundedRect(ctx, mx - u * 4.3, my - u * 0.6 + armWave, u * 1.3, u * 1.3, u * 0.25);
  ctx.fill();
  drawRoundedRect(ctx, mx + u * 3.0, my - u * 0.9 - armWave, u * 1.3, u * 1.3, u * 0.25);
  ctx.fill();

  // Cute rosy cheeks
  ctx.fillStyle = 'rgba(255, 190, 200, 0.45)';
  ctx.fillRect(mx - u * 2.2, my + u * 0.2, u * 0.75, u * 0.4);
  ctx.fillRect(mx + u * 1.45, my + u * 0.2, u * 0.75, u * 0.4);

  const isBlinking = t % 3.5 > 3.36;
  ctx.fillStyle = '#14151D';
  if (isBlinking) {
    ctx.fillRect(mx - u * 1.65, my - u * 0.75, u * 1.15, u * 0.35);
    ctx.fillRect(mx + u * 0.55, my - u * 0.75, u * 1.15, u * 0.35);
  } else {
    drawRoundedRect(ctx, mx - u * 1.65, my - u * 1.35, u * 1.05, u * 1.25, u * 0.25);
    ctx.fill();
    drawRoundedRect(ctx, mx + u * 0.65, my - u * 1.35, u * 1.05, u * 1.25, u * 0.25);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(mx - u * 1.42, my - u * 1.15, u * 0.4, u * 0.4);
    ctx.fillRect(mx + u * 0.88, my - u * 1.15, u * 0.4, u * 0.4);
  }

  ctx.fillStyle = '#14151D';
  if (scene.bubble || scene.speaker === 'A') {
    const open = u * (0.4 + Math.abs(Math.sin(t * 13)) * 0.55);
    drawRoundedRect(ctx, mx - u * 0.7, my + u * 0.45, u * 1.4, open, u * 0.2);
    ctx.fill();
  } else {
    ctx.fillRect(mx - u * 0.75, my + u * 0.55, u * 1.5, u * 0.32);
  }

  drawPixelProp(
    ctx,
    mx,
    my - u * 6.5 + Math.sin(t * 3.8) * w * 0.014,
    w * 0.018,
    scene.propIcon || '?',
    palette.secondary || '#FFD447'
  );

  if (scene.bubble) {
    drawSpeechBubble(ctx, w, w * 0.52, my - u * 3.8, scene.bubble, 'left', localT, bodyColor);
  }

  ctx.restore();
  drawViralCaptions(ctx, w, h, scene.headline, scene.subline, localT, palette, 'arriba');
}

function drawTopDownCar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  color: string,
  wUnit: number,
  blinkerLeft: boolean,
  t: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const cw = wUnit * 0.14;
  const cl = wUnit * 0.24;

  drawRoundedRect(ctx, -cw * 0.5 + 5, -cl * 0.5 + 7, cw, cl, cw * 0.26);
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.fill();

  const beam = ctx.createLinearGradient(0, -cl * 0.5, 0, -cl * 1.3);
  beam.addColorStop(0, 'rgba(255, 244, 180, 0.36)');
  beam.addColorStop(1, 'transparent');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(-cw * 0.36, -cl * 0.45);
  ctx.lineTo(-cw * 0.72, -cl * 1.25);
  ctx.lineTo(cw * 0.72, -cl * 1.25);
  ctx.lineTo(cw * 0.36, -cl * 0.45);
  ctx.closePath();
  ctx.fill();

  drawRoundedRect(ctx, -cw * 0.5, -cl * 0.5, cw, cl, cw * 0.28);
  ctx.fillStyle = color;
  ctx.fill();
  drawRoundedRect(ctx, -cw * 0.38, -cl * 0.26, cw * 0.76, cl * 0.2, cw * 0.12);
  ctx.fillStyle = '#1E293B';
  ctx.fill();
  drawRoundedRect(ctx, -cw * 0.33, -cl * 0.08, cw * 0.66, cl * 0.22, cw * 0.1);
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fill();

  if (blinkerLeft && Math.sin(t * 14) > 0) {
    ctx.fillStyle = '#FBBF24';
    ctx.beginPath();
    ctx.arc(-cw * 0.42, -cl * 0.42, cw * 0.11, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawTrafficStory(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  story: StorySettings,
  scene: StoryScene,
  t: number,
  localT: number,
  localProgress: number,
  palette: ColorPalette
) {
  ctx.save();
  applyCameraTransform(ctx, w, h, scene.camera, localProgress);
  ctx.fillStyle = '#2B5B3F';
  ctx.fillRect(0, 0, w, h);

  const roadW = w * 0.36;
  const cx = w * 0.5;
  const cy = h * 0.54;
  ctx.fillStyle = '#9BA3AF';
  ctx.fillRect(cx - roadW * 0.62, 0, roadW * 1.24, h);
  ctx.fillRect(0, cy - roadW * 0.62, w, roadW * 1.24);
  ctx.fillStyle = '#262A34';
  ctx.fillRect(cx - roadW * 0.5, 0, roadW, h);
  ctx.fillRect(0, cy - roadW * 0.5, w, roadW);

  ctx.fillStyle = '#E5E7EB';
  for (let i = -3; i <= 3; i++) {
    const offset = i * (roadW * 0.125);
    ctx.fillRect(cx + offset - 6, cy - roadW * 0.61, 12, roadW * 0.11);
    ctx.fillRect(cx + offset - 6, cy + roadW * 0.5, 12, roadW * 0.11);
    ctx.fillRect(cx - roadW * 0.61, cy + offset - 6, roadW * 0.11, 12);
    ctx.fillRect(cx + roadW * 0.5, cy + offset - 6, roadW * 0.11, 12);
  }

  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = Math.max(3, w * 0.006);
  ctx.setLineDash([w * 0.035, w * 0.03]);
  ctx.beginPath();
  ctx.moveTo(cx, 0);
  ctx.lineTo(cx, cy - roadW * 0.64);
  ctx.moveTo(cx, cy + roadW * 0.64);
  ctx.lineTo(cx, h);
  ctx.moveTo(0, cy);
  ctx.lineTo(cx - roadW * 0.64, cy);
  ctx.moveTo(cx + roadW * 0.64, cy);
  ctx.lineTo(w, cy);
  ctx.stroke();
  ctx.setLineDash([]);

  const trees = [
    [w * 0.13, h * 0.3],
    [w * 0.87, h * 0.3],
    [w * 0.13, h * 0.78],
    [w * 0.87, h * 0.78],
  ];
  trees.forEach(([tx, ty]) => {
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.arc(tx + 8, ty + 10, w * 0.078, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3B7A57';
    ctx.beginPath();
    ctx.arc(tx, ty, w * 0.075, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#529A6D';
    ctx.beginPath();
    ctx.arc(tx - w * 0.018, ty - w * 0.018, w * 0.042, 0, Math.PI * 2);
    ctx.fill();
  });

  const phase = scene.trafficPhase || 'inicio';
  const p = easeOutCubic(localProgress);
  const redColor = story.colorA || '#EF4444';
  const blueColor = story.colorB || '#38BDF8';
  let redX = cx + roadW * 0.24;
  let redY = h * 0.77;
  let redAng = 0;
  let blueX = cx - roadW * 0.24;
  let blueY = h * 0.31;
  const blueAng = Math.PI;

  if (phase === 'inicio') {
    redY = h * (0.81 - p * 0.12);
    blueY = h * (0.28 + p * 0.1);
  } else if (phase === 'giro') {
    redY = h * (0.69 - p * 0.11);
    redX = cx + roadW * 0.24 - p * roadW * 0.18;
    redAng = -p * 0.75;
    blueY = h * (0.38 + p * 0.12);
  } else {
    redX = cx - roadW * 0.02;
    redY = cy + roadW * 0.12;
    redAng = -1.05;
    blueX = cx - roadW * 0.22;
    blueY = cy - roadW * 0.04;
  }

  ctx.strokeStyle = redColor;
  ctx.lineWidth = Math.max(4, w * 0.01);
  ctx.setLineDash([12, 10]);
  ctx.beginPath();
  ctx.moveTo(cx + roadW * 0.24, cy + roadW * 0.45);
  ctx.quadraticCurveTo(cx + roadW * 0.22, cy - roadW * 0.12, cx - roadW * 0.48, cy - roadW * 0.18);
  ctx.stroke();
  ctx.strokeStyle = blueColor;
  ctx.beginPath();
  ctx.moveTo(cx - roadW * 0.24, cy - roadW * 0.45);
  ctx.lineTo(cx - roadW * 0.24, cy + roadW * 0.45);
  ctx.stroke();
  ctx.setLineDash([]);

  if (phase === 'cruce' || phase === 'veredicto') {
    const pulse = 0.5 + 0.5 * Math.sin(t * 9);
    ctx.strokeStyle = `rgba(255, 212, 71, ${0.45 + pulse * 0.45})`;
    ctx.lineWidth = Math.max(4, w * 0.01);
    ctx.beginPath();
    ctx.arc(cx - roadW * 0.12, cy + roadW * 0.04, w * (0.14 + pulse * 0.025), 0, Math.PI * 2);
    ctx.stroke();
  }

  drawTopDownCar(ctx, redX, redY, redAng, redColor, w, phase === 'inicio' || phase === 'giro', t);
  drawTopDownCar(ctx, blueX, blueY, blueAng, blueColor, w, false, t);

  if (scene.highlightTag) {
    const tagY = h * 0.84;
    ctx.font = `800 ${Math.round(w * 0.044)}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const tw = ctx.measureText(scene.highlightTag).width + w * 0.09;
    drawRoundedRect(ctx, cx - tw * 0.5, tagY - w * 0.04, tw, w * 0.08, w * 0.024);
    ctx.fillStyle = '#0E1118';
    ctx.fill();
    ctx.strokeStyle = palette.secondary || '#FFD447';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = palette.secondary || '#FFD447';
    ctx.fillText(scene.highlightTag, cx, tagY + 1);
  }
  ctx.restore();
  drawViralCaptions(ctx, w, h, scene.headline, scene.subline, localT, palette, 'arriba');
}

function drawMapStory(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  story: StorySettings,
  scene: StoryScene,
  t: number,
  localT: number,
  localProgress: number,
  palette: ColorPalette
) {
  const ocean = ctx.createRadialGradient(w * 0.5, h * 0.52, w * 0.08, w * 0.5, h * 0.52, h * 0.68);
  ocean.addColorStop(0, '#1C4E6F');
  ocean.addColorStop(0.65, '#12324B');
  ocean.addColorStop(1, '#0B1D2C');
  ctx.fillStyle = ocean;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(255,255,255,0.06)';
  ctx.lineWidth = 1.5;
  for (let gx = w * 0.1; gx < w; gx += w * 0.2) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, h);
    ctx.stroke();
  }
  for (let gy = h * 0.1; gy < h; gy += h * 0.12) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(w, gy);
    ctx.stroke();
  }

  ctx.save();
  const focus = scene.mapFocus || 'chile';
  let mz = 1.05;
  let tx = 0;
  let ty = 0;
  if (focus === 'andes') {
    mz = 1.48;
    tx = w * 0.06;
    ty = h * 0.08;
  } else if (focus === 'patagonia') {
    mz = 1.55;
    tx = w * 0.05;
    ty = -h * 0.18;
  } else if (focus === 'mundo') {
    mz = 0.92;
  }
  const zoomEase = mz + easeOutCubic(localProgress) * 0.08;
  ctx.translate(w * 0.5, h * 0.52);
  ctx.scale(zoomEase, zoomEase);
  ctx.translate(-w * 0.5 + tx, -h * 0.52 + ty);

  const saPoly: [number, number][] = [
    [0.36, 0.22],
    [0.49, 0.21],
    [0.64, 0.28],
    [0.78, 0.34],
    [0.86, 0.44],
    [0.77, 0.56],
    [0.67, 0.65],
    [0.57, 0.75],
    [0.47, 0.85],
    [0.41, 0.83],
    [0.42, 0.71],
    [0.4, 0.59],
    [0.38, 0.46],
    [0.31, 0.36],
  ];
  ctx.beginPath();
  saPoly.forEach(([px, py], i) => {
    const x = px * w;
    const y = py * h;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
  const landGrad = ctx.createLinearGradient(w * 0.3, h * 0.2, w * 0.85, h * 0.85);
  landGrad.addColorStop(0, '#6B8F71');
  landGrad.addColorStop(0.55, '#899B67');
  landGrad.addColorStop(1, '#587266');
  ctx.fillStyle = landGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.32)';
  ctx.lineWidth = Math.max(2, w * 0.005);
  ctx.stroke();

  const chilePoly: [number, number][] = [
    [0.36, 0.42],
    [0.41, 0.43],
    [0.43, 0.55],
    [0.44, 0.67],
    [0.44, 0.8],
    [0.46, 0.84],
    [0.41, 0.83],
    [0.4, 0.72],
    [0.38, 0.59],
    [0.37, 0.49],
  ];
  ctx.beginPath();
  chilePoly.forEach(([px, py], i) => {
    const x = px * w;
    const y = py * h;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
  ctx.fillStyle = story.colorA || '#FF5A4E';
  ctx.fill();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = Math.max(2.5, w * 0.006);
  ctx.stroke();

  const p = clamp(localProgress * 1.15, 0, 1);
  const startX = w * 0.39;
  const startY = h * 0.44;
  const endX = w * 0.43;
  const endY = h * 0.82;
  const ctrlX = w * 0.23;
  const ctrlY = h * 0.63;

  ctx.strokeStyle = palette.secondary || '#FFD447';
  ctx.lineWidth = Math.max(3.5, w * 0.008);
  ctx.setLineDash([12, 10]);
  ctx.beginPath();
  ctx.moveTo(startX, startY);
  const steps = 28;
  for (let i = 1; i <= Math.round(steps * p); i++) {
    const u = i / steps;
    const qx = (1 - u) * (1 - u) * startX + 2 * (1 - u) * u * ctrlX + u * u * endX;
    const qy = (1 - u) * (1 - u) * startY + 2 * (1 - u) * u * ctrlY + u * u * endY;
    ctx.lineTo(qx, qy);
  }
  ctx.stroke();
  ctx.setLineDash([]);

  [
    { x: startX, y: startY },
    { x: endX, y: endY },
  ].forEach((pin, idx) => {
    const pulse = (t * 1.4 + idx * 0.5) % 1;
    ctx.beginPath();
    ctx.arc(pin.x, pin.y, w * (0.015 + pulse * 0.055), 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(255,212,71,${(1 - pulse) * 0.8})`;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(pin.x, pin.y, w * 0.015, 0, Math.PI * 2);
    ctx.fillStyle = '#FFD447';
    ctx.fill();
  });

  if (scene.highlightTag) {
    ctx.font = `800 ${Math.round(w * 0.04)}px "JetBrains Mono", monospace`;
    const tw = ctx.measureText(scene.highlightTag).width + w * 0.07;
    const fx = w * 0.67;
    const fy = h * 0.54;
    drawRoundedRect(ctx, fx - tw * 0.5, fy - w * 0.036, tw, w * 0.072, w * 0.018);
    ctx.fillStyle = 'rgba(11, 18, 28, 0.9)';
    ctx.fill();
    ctx.strokeStyle = palette.secondary || '#FFD447';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(scene.highlightTag, fx, fy + 1);
  }
  ctx.restore();
  drawViralCaptions(ctx, w, h, scene.headline, scene.subline, localT, palette, 'arriba');
}

export function renderStoryFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  story: StorySettings,
  palette: ColorPalette,
  state: Record<string, any>,
  onAudioEvent?: (
    noteIndex: number,
    velocity: number,
    duration: number,
    kind?: NoteEvent['kind']
  ) => void
) {
  const { scene, index, localT, localProgress } = getSceneAtTime(story, t);
  const totalDur = getTotalStoryDuration(story);
  const globalProgress = totalDur > 0 ? clamp(t / totalDur, 0, 1) : 0;

  if (state.lastSceneIndex !== index) {
    state.lastSceneIndex = index;
    state.bubbleFired = false;
    if (onAudioEvent && t > 0.02) {
      onAudioEvent(index % 8, 0.55, 0.25, 'whoosh');
    }
  }
  if (scene.bubble && !state.bubbleFired && localT >= 0.08) {
    state.bubbleFired = true;
    if (onAudioEvent) {
      onAudioEvent((index * 2 + 3) % 10, 0.45, 0.16, 'pop');
    }
  }

  ctx.save();
  if (story.style === 'cine_perfil' || story.characterStyle === 'cine_perfil') {
    renderCinemaProfileFrame(ctx, w, h, t, story, scene, index, localT, localProgress, palette);
    ctx.restore();
    return;
  }
  if (story.style === 'dilema') {
    drawDilemaStory(ctx, w, h, story, scene, t, localT, localProgress, palette);
  } else if (story.style === 'pixel') {
    drawPixelMascotStory(ctx, w, h, story, scene, t, localT, localProgress, palette);
  } else if (story.style === 'trafico') {
    drawTrafficStory(ctx, w, h, story, scene, t, localT, localProgress, palette);
  } else {
    drawMapStory(ctx, w, h, story, scene, t, localT, localProgress, palette);
  }

  if (story.showVignette) {
    const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.34, w * 0.5, h * 0.5, h * 0.68);
    vig.addColorStop(0, 'transparent');
    vig.addColorStop(1, 'rgba(0,0,0,0.42)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
  }

  // Scene entry transition effects (corte, fundido, flash, barrido)
  const tr = scene.transition || 'corte';
  if (index > 0 && localT < 0.28) {
    const p = 1 - clamp(localT / 0.28, 0, 1);
    if (tr === 'fundido') {
      ctx.fillStyle = `rgba(10, 12, 18, ${p * 0.9})`;
      ctx.fillRect(0, 0, w, h);
    } else if (tr === 'flash') {
      ctx.fillStyle = `rgba(255, 255, 255, ${p * 0.72})`;
      ctx.fillRect(0, 0, w, h);
    } else if (tr === 'barrido') {
      const x = w * (1 - p);
      ctx.fillStyle = palette.secondary || '#FFD447';
      ctx.fillRect(x, 0, w * p, h);
      ctx.fillStyle = '#0C0D11';
      ctx.fillRect(x + w * 0.04, 0, w * p, h);
    }
  }

  ctx.restore();
}
