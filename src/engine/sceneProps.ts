import { LightingMoodId, SceneProp, StoryBackdrop } from '../types/studio';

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

export function drawLightingOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  mood: LightingMoodId
) {
  ctx.save();
  if (mood === 'dramatico') {
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.42, w * 0.14, w * 0.5, h * 0.5, h * 0.68);
    grad.addColorStop(0, 'rgba(255, 224, 175, 0.08)');
    grad.addColorStop(0.55, 'rgba(10, 14, 24, 0.12)');
    grad.addColorStop(1, 'rgba(4, 6, 12, 0.46)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  } else if (mood === 'estadio') {
    const beam = ctx.createLinearGradient(0, 0, w * 0.5, h * 0.85);
    beam.addColorStop(0, 'rgba(190, 228, 255, 0.18)');
    beam.addColorStop(0.45, 'rgba(190, 228, 255, 0.04)');
    beam.addColorStop(1, 'transparent');
    ctx.fillStyle = beam;
    ctx.fillRect(0, 0, w, h);
  } else if (mood === 'calido') {
    const warm = ctx.createLinearGradient(0, 0, 0, h);
    warm.addColorStop(0, 'rgba(255, 190, 120, 0.12)');
    warm.addColorStop(1, 'rgba(120, 48, 30, 0.12)');
    ctx.fillStyle = warm;
    ctx.fillRect(0, 0, w, h);
  } else if (mood === 'nocturno') {
    const night = ctx.createLinearGradient(0, 0, 0, h);
    night.addColorStop(0, 'rgba(30, 58, 138, 0.18)');
    night.addColorStop(1, 'rgba(8, 12, 26, 0.24)');
    ctx.fillStyle = night;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.restore();
}

export function drawExtraBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  backdrop: StoryBackdrop,
  t: number
): boolean {
  if (backdrop === 'rueda_prensa') {
    const bg = ctx.createLinearGradient(0, 0, 0, h * 0.72);
    bg.addColorStop(0, '#0E1729');
    bg.addColorStop(1, '#1A2842');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Sponsor wall grid pattern
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    const cols = 4;
    const rows = 5;
    const cw = w / cols;
    const ch = (h * 0.5) / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        rr(ctx, c * cw + 14, h * 0.22 + r * ch + 10, cw - 28, ch - 20, 8);
        ctx.fill();
      }
    }

    // Subtle sponsor accent bars
    ctx.fillStyle = 'rgba(255, 212, 71, 0.22)';
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(w * (0.08 + i * 0.23), h * 0.27 + (i % 2) * ch, w * 0.14, 5);
    }

    // Camera flashes
    for (let i = 0; i < 7; i++) {
      const phase = Math.sin(t * 5.2 + i * 2.1);
      if (phase > 0.82) {
        const fx = ((i * 0.17 + 0.08) % 0.9 + 0.05) * w;
        const fy = h * (0.28 + (i % 3) * 0.1);
        const flash = ctx.createRadialGradient(fx, fy, 4, fx, fy, w * 0.22);
        flash.addColorStop(0, 'rgba(255,255,255,0.75)');
        flash.addColorStop(1, 'transparent');
        ctx.fillStyle = flash;
        ctx.beginPath();
        ctx.arc(fx, fy, w * 0.22, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Press desk + microphones silhouette
    ctx.fillStyle = '#0F1521';
    ctx.fillRect(0, h * 0.72, w, h * 0.28);
    ctx.fillStyle = '#25334F';
    ctx.fillRect(0, h * 0.71, w, h * 0.018);

    // Table edge microphones
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = Math.max(3, w * 0.006);
    [0.2, 0.5, 0.8].forEach((mx) => {
      ctx.beginPath();
      ctx.moveTo(w * mx, h * 0.72);
      ctx.lineTo(w * mx, h * 0.675);
      ctx.stroke();
      ctx.fillStyle = '#0B0F19';
      ctx.beginPath();
      ctx.ellipse(w * mx, h * 0.67, w * 0.012, w * 0.018, 0, 0, Math.PI * 2);
      ctx.fill();
    });
    return true;
  }

  if (backdrop === 'podio') {
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.76);
    sky.addColorStop(0, '#0D101B');
    sky.addColorStop(0.55, '#251B30');
    sky.addColorStop(1, '#3B262E');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Golden sweeping spotlights
    [-1, 1].forEach((dir) => {
      const sway = Math.sin(t * 1.1 + dir) * w * 0.08;
      const g = ctx.createLinearGradient(w * (dir < 0 ? 0.2 : 0.8), 0, w * 0.5 + sway, h * 0.76);
      g.addColorStop(0, 'rgba(255, 215, 110, 0.28)');
      g.addColorStop(1, 'transparent');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(w * (dir < 0 ? 0.12 : 0.88), 0);
      ctx.lineTo(w * (dir < 0 ? 0.28 : 0.72), 0);
      ctx.lineTo(w * (dir < 0 ? 0.68 : 0.32) + sway, h * 0.78);
      ctx.lineTo(w * (dir < 0 ? 0.24 : 0.76) + sway, h * 0.78);
      ctx.closePath();
      ctx.fill();
    });

    // Golden arch behind characters
    ctx.strokeStyle = '#F5C453';
    ctx.lineWidth = Math.max(4, w * 0.012);
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.58, w * 0.34, Math.PI, 0);
    ctx.stroke();

    // Confetti rain
    for (let i = 0; i < 28; i++) {
      const cx = ((Math.sin(i * 91.7) * 0.5 + 0.5) * 0.94 + 0.03) * w;
      const cy = (((i * 0.09 + t * (0.1 + (i % 4) * 0.025)) % 1) * h * 0.85);
      const colors = ['#FFD447', '#FFFFFF', '#FF6B6B', '#38BDF8'];
      ctx.save();
      ctx.translate(cx + Math.sin(t * 2.5 + i) * 10, cy);
      ctx.rotate(t * 2.2 + i);
      ctx.fillStyle = colors[i % colors.length];
      ctx.fillRect(-w * 0.008, -w * 0.004, w * 0.016, w * 0.008);
      ctx.restore();
    }

    // Podium steps
    ctx.fillStyle = '#141722';
    ctx.fillRect(0, h * 0.74, w, h * 0.26);
    ctx.fillStyle = '#2B2F42';
    rr(ctx, w * 0.14, h * 0.695, w * 0.72, h * 0.055, 8);
    ctx.fill();
    ctx.fillStyle = '#F5C453';
    ctx.fillRect(w * 0.14, h * 0.695, w * 0.72, h * 0.008);
    return true;
  }

  if (backdrop === 'avion_privado') {
    const cabin = ctx.createLinearGradient(0, 0, 0, h);
    cabin.addColorStop(0, '#1C1B24');
    cabin.addColorStop(0.6, '#2A2633');
    cabin.addColorStop(1, '#18151D');
    ctx.fillStyle = cabin;
    ctx.fillRect(0, 0, w, h);

    // Subtle cream upper paneling
    ctx.fillStyle = '#363240';
    ctx.fillRect(0, h * 0.2, w, h * 0.36);

    // Three luxury oval airplane windows with golden cloud view
    [0.2, 0.5, 0.8].forEach((wx, idx) => {
      const cx = w * wx;
      const cy = h * 0.38;
      const rx = w * 0.105;
      const ry = h * 0.09;

      ctx.save();
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.clip();

      const view = ctx.createLinearGradient(cx, cy - ry, cx, cy + ry);
      view.addColorStop(0, '#2B4C7E');
      view.addColorStop(0.55, '#E48A6A');
      view.addColorStop(1, '#FFD599');
      ctx.fillStyle = view;
      ctx.fillRect(cx - rx, cy - ry, rx * 2, ry * 2);

      // Moving clouds
      const cloudShift = ((t * 16 + idx * 55) % (rx * 2.8)) - rx * 1.4;
      ctx.fillStyle = 'rgba(255,248,236,0.85)';
      ctx.beginPath();
      ctx.ellipse(cx + cloudShift, cy + ry * 0.45, rx * 0.85, ry * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.strokeStyle = '#D4B483';
      ctx.lineWidth = Math.max(4, w * 0.008);
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
    });

    // Warm LED cabin trim strip
    ctx.fillStyle = 'rgba(255, 214, 150, 0.65)';
    ctx.fillRect(0, h * 0.54, w, h * 0.006);

    // Cabin seats silhouette + carpet floor
    ctx.fillStyle = '#4E3B33';
    rr(ctx, w * 0.06, h * 0.58, w * 0.28, h * 0.16, 18);
    ctx.fill();
    rr(ctx, w * 0.66, h * 0.58, w * 0.28, h * 0.16, 18);
    ctx.fill();

    ctx.fillStyle = '#141219';
    ctx.fillRect(0, h * 0.72, w, h * 0.28);
    return true;
  }

  if (backdrop === 'cancha_noche') {
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.7);
    sky.addColorStop(0, '#0B101D');
    sky.addColorStop(0.6, '#182238');
    sky.addColorStop(1, '#262C42');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Distant neighborhood buildings
    const blocks = [
      [0.0, 0.36, 0.22, 0.35],
      [0.24, 0.42, 0.18, 0.29],
      [0.58, 0.34, 0.22, 0.37],
      [0.82, 0.41, 0.2, 0.3],
    ];
    blocks.forEach(([bx, by, bw, bh], i) => {
      ctx.fillStyle = i % 2 === 0 ? '#111829' : '#161F33';
      ctx.fillRect(w * bx, h * by, w * bw, h * bh);
      ctx.fillStyle = 'rgba(255, 200, 120, 0.42)';
      for (let r = 0; r < 5; r++) {
        if ((i + r) % 2 === 0) {
          ctx.fillRect(w * (bx + 0.04), h * (by + 0.04 + r * 0.045), w * 0.03, h * 0.015);
          ctx.fillRect(w * (bx + 0.11), h * (by + 0.04 + r * 0.045), w * 0.03, h * 0.015);
        }
      }
    });

    // Warm sodium street lamp
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = Math.max(5, w * 0.011);
    ctx.beginPath();
    ctx.moveTo(w * 0.5, h * 0.71);
    ctx.lineTo(w * 0.5, h * 0.22);
    ctx.stroke();

    const lampGlow = ctx.createRadialGradient(w * 0.5, h * 0.24, 4, w * 0.5, h * 0.34, w * 0.48);
    lampGlow.addColorStop(0, 'rgba(255, 214, 130, 0.55)');
    lampGlow.addColorStop(0.5, 'rgba(255, 175, 90, 0.14)');
    lampGlow.addColorStop(1, 'transparent');
    ctx.fillStyle = lampGlow;
    ctx.fillRect(0, h * 0.1, w, h * 0.65);

    ctx.fillStyle = '#FFF3C4';
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.22, w * 0.024, 0, Math.PI * 2);
    ctx.fill();

    // Subtle chainlink fence lines
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
    ctx.lineWidth = 1.5;
    for (let x = -h * 0.3; x < w + h * 0.3; x += w * 0.09) {
      ctx.beginPath();
      ctx.moveTo(x, h * 0.48);
      ctx.lineTo(x + h * 0.22, h * 0.72);
      ctx.moveTo(x + h * 0.22, h * 0.48);
      ctx.lineTo(x, h * 0.72);
      ctx.stroke();
    }

    // Concrete street pitch
    ctx.fillStyle = '#1E2430';
    ctx.fillRect(0, h * 0.71, w, h * 0.29);
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.75);
    ctx.lineTo(w, h * 0.75);
    ctx.stroke();
    return true;
  }

  if (backdrop === 'escenario') {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#0B0B14');
    bg.addColorStop(0.65, '#1B1429');
    bg.addColorStop(1, '#0F0D16');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Three dramatic volumetric cones
    [0.18, 0.5, 0.82].forEach((bx, idx) => {
      const sway = Math.sin(t * 0.9 + idx * 1.9) * w * 0.06;
      const g = ctx.createLinearGradient(w * bx, h * 0.1, w * bx + sway, h * 0.78);
      g.addColorStop(
        0,
        idx === 1 ? 'rgba(255, 224, 150, 0.34)' : 'rgba(255, 92, 92, 0.22)'
      );
      g.addColorStop(1, 'transparent');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(w * bx - w * 0.03, 0);
      ctx.lineTo(w * bx + w * 0.03, 0);
      ctx.lineTo(w * bx + w * 0.2 + sway, h * 0.78);
      ctx.lineTo(w * bx - w * 0.2 + sway, h * 0.78);
      ctx.closePath();
      ctx.fill();
    });

    // Subtle crowd heads silhouette along bottom horizon
    ctx.fillStyle = '#090910';
    for (let i = 0; i < 16; i++) {
      const cx = (i / 15) * w;
      const cy = h * 0.715 + Math.sin(i * 4.2) * h * 0.012;
      ctx.beginPath();
      ctx.arc(cx, cy, w * 0.045, 0, Math.PI * 2);
      ctx.fill();
    }

    // Glowing stage floor
    ctx.fillStyle = '#181420';
    ctx.fillRect(0, h * 0.72, w, h * 0.28);
    ctx.fillStyle = 'rgba(255, 212, 71, 0.38)';
    ctx.fillRect(0, h * 0.72, w, h * 0.008);
    return true;
  }

  return false;
}

export function drawSceneProp(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  prop: SceneProp | undefined,
  t: number,
  accent: string
) {
  if (!prop || prop === 'ninguno') return;

  const px = w * 0.5;
  const py = h * 0.43 + Math.sin(t * 3.1) * h * 0.009;
  const r = w * 0.088;

  ctx.save();
  ctx.translate(px, py);

  // Soft badge glow behind prop so it pops cleanly over every backdrop
  const aura = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 1.65);
  aura.addColorStop(0, 'rgba(255, 212, 71, 0.28)');
  aura.addColorStop(1, 'transparent');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.65, 0, Math.PI * 2);
  ctx.fill();

  const stroke = '#111520';
  const lw = Math.max(2.5, r * 0.075);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (prop === 'balon') {
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Clean soccer pentagon pattern
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / 5 + t * 0.6;
      const x = Math.cos(a) * r * 0.28;
      const y = Math.sin(a) * r * 0.28;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
  } else if (prop === 'trofeo') {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.fillStyle = '#FACC15';
    // Handles
    ctx.beginPath();
    ctx.arc(-r * 0.45, -r * 0.16, r * 0.24, Math.PI * 0.5, Math.PI * 1.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(r * 0.45, -r * 0.16, r * 0.24, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.stroke();
    // Cup
    ctx.beginPath();
    ctx.moveTo(-r * 0.42, -r * 0.48);
    ctx.lineTo(r * 0.42, -r * 0.48);
    ctx.quadraticCurveTo(r * 0.36, r * 0.2, 0, r * 0.24);
    ctx.quadraticCurveTo(-r * 0.36, r * 0.2, -r * 0.42, -r * 0.48);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Stem + Base
    ctx.fillRect(-r * 0.1, r * 0.22, r * 0.2, r * 0.22);
    ctx.strokeRect(-r * 0.1, r * 0.22, r * 0.2, r * 0.22);
    ctx.fillStyle = '#1E293B';
    rr(ctx, -r * 0.34, r * 0.42, r * 0.68, r * 0.2, 5);
    ctx.fill();
    ctx.stroke();
  } else if (prop === 'dinero') {
    ctx.rotate(-0.08);
    ctx.fillStyle = '#10B981';
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    rr(ctx, -r * 0.78, -r * 0.44, r * 1.56, r * 0.88, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#065F46';
    rr(ctx, -r * 0.62, -r * 0.28, r * 1.24, r * 0.56, 6);
    ctx.fill();
    ctx.fillStyle = '#ECFDF5';
    ctx.font = `800 ${Math.round(r * 0.52)}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('$', 0, 2);
  } else if (prop === 'contrato') {
    ctx.rotate(-0.06);
    ctx.fillStyle = '#FFFDF7';
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    rr(ctx, -r * 0.56, -r * 0.7, r * 1.12, r * 1.4, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#CBD5E1';
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(-r * 0.36, -r * 0.44 + i * r * 0.22, r * (i === 3 ? 0.42 : 0.72), r * 0.08);
    }
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.arc(r * 0.22, r * 0.4, r * 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (prop === 'corona') {
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(-r * 0.68, r * 0.36);
    ctx.lineTo(-r * 0.74, -r * 0.28);
    ctx.lineTo(-r * 0.26, r * 0.04);
    ctx.lineTo(0, -r * 0.52);
    ctx.lineTo(r * 0.26, r * 0.04);
    ctx.lineTo(r * 0.74, -r * 0.28);
    ctx.lineTo(r * 0.68, r * 0.36);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.arc(0, r * 0.14, r * 0.1, 0, Math.PI * 2);
    ctx.fill();
  } else if (prop === 'reloj') {
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.68, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#EF4444';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(t * 2.4 - Math.PI / 2) * r * 0.46, Math.sin(t * 2.4 - Math.PI / 2) * r * 0.46);
    ctx.stroke();
    ctx.strokeStyle = stroke;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(r * 0.26, -r * 0.18);
    ctx.stroke();
  } else if (prop === 'telefono') {
    ctx.rotate(0.08);
    ctx.fillStyle = '#111827';
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = lw;
    rr(ctx, -r * 0.42, -r * 0.72, r * 0.84, r * 1.44, 14);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#38BDF8';
    rr(ctx, -r * 0.32, -r * 0.56, r * 0.64, r * 1.02, 6);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-r * 0.2, -r * 0.26, r * 0.4, r * 0.1);
    ctx.fillRect(-r * 0.2, -r * 0.06, r * 0.28, r * 0.08);
  } else if (prop === 'microfono') {
    ctx.rotate(-0.2);
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    rr(ctx, -r * 0.14, r * 0.05, r * 0.28, r * 0.65, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#94A3B8';
    ctx.beginPath();
    ctx.arc(0, -r * 0.22, r * 0.36, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(-r * 0.18, r * 0.04, r * 0.36, r * 0.12);
  } else if (prop === 'grafico') {
    ctx.fillStyle = '#0F172A';
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    rr(ctx, -r * 0.74, -r * 0.56, r * 1.48, r * 1.12, 10);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#22C55E';
    ctx.lineWidth = lw * 1.3;
    ctx.beginPath();
    ctx.moveTo(-r * 0.52, r * 0.3);
    ctx.lineTo(-r * 0.18, r * 0.06);
    ctx.lineTo(r * 0.1, r * 0.18);
    ctx.lineTo(r * 0.48, -r * 0.32);
    ctx.stroke();
  } else if (prop === 'corazon_roto') {
    ctx.fillStyle = '#E11D48';
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(0, r * 0.58);
    ctx.bezierCurveTo(-r * 0.9, r * 0.08, -r * 0.78, -r * 0.68, 0, -r * 0.22);
    ctx.bezierCurveTo(r * 0.78, -r * 0.68, r * 0.9, r * 0.08, 0, r * 0.58);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.22);
    ctx.lineTo(-r * 0.14, 0);
    ctx.lineTo(r * 0.12, r * 0.18);
    ctx.lineTo(-r * 0.04, r * 0.52);
    ctx.stroke();
  } else if (prop === 'llave') {
    ctx.rotate(-0.35);
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.arc(-r * 0.36, 0, r * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(-r * 0.36, 0, r * 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(-r * 0.08, -r * 0.09, r * 0.78, r * 0.18);
    ctx.strokeRect(-r * 0.08, -r * 0.09, r * 0.78, r * 0.18);
    ctx.fillRect(r * 0.44, r * 0.08, r * 0.12, r * 0.22);
    ctx.fillRect(r * 0.6, r * 0.08, r * 0.12, r * 0.16);
  } else if (prop === 'maletin') {
    ctx.fillStyle = '#78350F';
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    rr(ctx, -r * 0.26, -r * 0.56, r * 0.52, r * 0.24, 6);
    ctx.stroke();
    rr(ctx, -r * 0.7, -r * 0.38, r * 1.4, r * 0.94, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(-r * 0.14, r * 0.02, r * 0.28, r * 0.18);
  } else if (prop === 'estrella') {
    ctx.fillStyle = accent || '#FFD447';
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5 + Math.sin(t * 2) * 0.06;
      const rad = i % 2 === 0 ? r * 0.72 : r * 0.32;
      const x = Math.cos(a) * rad;
      const y = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (prop === 'fuego') {
    ctx.fillStyle = '#F97316';
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.76);
    ctx.bezierCurveTo(r * 0.68, -r * 0.1, r * 0.56, r * 0.66, 0, r * 0.66);
    ctx.bezierCurveTo(-r * 0.56, r * 0.66, -r * 0.68, -r * 0.1, 0, -r * 0.76);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FDE047';
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.28);
    ctx.bezierCurveTo(r * 0.34, r * 0.06, r * 0.28, r * 0.5, 0, r * 0.5);
    ctx.bezierCurveTo(-r * 0.28, r * 0.5, -r * 0.34, r * 0.06, 0, -r * 0.28);
    ctx.fill();
  }

  ctx.restore();
}
