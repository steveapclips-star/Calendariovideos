import {
  drawSoftMotes,
  packRr,
  ScenePackOption,
  ScenePackRenderContext,
} from './types';

export const MESSI_PACK_OPTIONS: ScenePackOption[] = [
  { id: 'messi_consultorio', label: 'Consultorio · Regla 1.40 m' },
  { id: 'messi_rosario_noche', label: 'Rosario · Noche de tratamiento' },
  { id: 'messi_porton_river', label: 'Portón cerrado · Rechazo' },
  { id: 'messi_cafe_servilleta', label: 'Café Barcelona · Servilleta' },
  { id: 'messi_aeropuerto', label: 'Aeropuerto · ROS → BCN' },
  { id: 'messi_camp_nou', label: 'Túnel y estadio azulgrana' },
  { id: 'messi_mundial_podio', label: 'Celebración mundial · 0→8' },
  { id: 'messi_mural_amanecer', label: 'Mural de origen · Amanecer' },
];

export function renderMessiScene(p: ScenePackRenderContext): boolean {
  const { ctx, w, h, s, t, localT, scene, shot, drawMainCharacter, drawTrophy, ghostPal } = p;

  if (shot === 'messi_consultorio') {
    // Depth 0: Cold clinical slate-blue wall
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#0E1722');
    bg.addColorStop(0.55, '#192938');
    bg.addColorStop(1, '#101822');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle paneled wall wainscoting
    ctx.fillStyle = '#14202C';
    ctx.fillRect(0, h * 0.62, w, h * 0.22);
    ctx.fillStyle = '#243647';
    ctx.fillRect(0, h * 0.618, w, 4 * s);

    // Floor tile reflection
    const floor = ctx.createLinearGradient(0, h * 0.80, 0, h);
    floor.addColorStop(0, '#0B1119');
    floor.addColorStop(1, '#070A0F');
    ctx.fillStyle = floor;
    ctx.fillRect(0, h * 0.80, w, h * 0.20);

    // Depth 1: Overhead cold fluorescent light cone
    const cone = ctx.createLinearGradient(w * 0.5, 0, w * 0.5, h * 0.82);
    cone.addColorStop(0, 'rgba(186, 230, 253, 0.26)');
    cone.addColorStop(0.55, 'rgba(125, 211, 252, 0.08)');
    cone.addColorStop(1, 'transparent');
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(w * 0.34, 0);
    ctx.lineTo(w * 0.66, 0);
    ctx.lineTo(w * 0.88, h * 0.84);
    ctx.lineTo(w * 0.12, h * 0.84);
    ctx.closePath();
    ctx.fill();

    // Fixture bar
    ctx.fillStyle = '#E0F2FE';
    packRr(ctx, w * 0.36, 12 * s, w * 0.28, 7 * s, 4);
    ctx.fill();

    // Depth 2: Medical growth-chart ruler on right wall ("1.40 m" literal marker)
    const rulerX = w * 0.69;
    const rulerTop = h * 0.27;
    const rulerH = h * 0.53;
    ctx.fillStyle = '#E2E8F0';
    packRr(ctx, rulerX, rulerTop, w * 0.085, rulerH, 6);
    ctx.fill();
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 1.4 * s;
    for (let i = 0; i <= 20; i++) {
      const ty = rulerTop + 18 * s + (i / 20) * (rulerH - 32 * s);
      const major = i % 5 === 0;
      ctx.beginPath();
      ctx.moveTo(rulerX + 4 * s, ty);
      ctx.lineTo(rulerX + (major ? 22 : 12) * s, ty);
      ctx.stroke();
    }

    // Highlighted red-amber threshold line at 1.40 m
    const markY = rulerTop + rulerH * 0.44;
    ctx.save();
    ctx.strokeStyle = '#F87171';
    ctx.lineWidth = 2.5 * s;
    ctx.setLineDash([6 * s, 5 * s]);
    ctx.beginPath();
    ctx.moveTo(w * 0.14, markY);
    ctx.lineTo(rulerX + w * 0.09, markY);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#EF4444';
    packRr(ctx, w * 0.64, markY - 14 * s, w * 0.25, 28 * s, 6);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 ${Math.round(13 * s)}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('1.40 m', w * 0.765, markY);
    ctx.restore();

    // Small clinical exam stool on left
    ctx.fillStyle = '#1E293B';
    packRr(ctx, w * 0.11, h * 0.70, w * 0.16, 12 * s, 5);
    ctx.fill();
    ctx.fillRect(w * 0.135, h * 0.71, 6 * s, h * 0.10);
    ctx.fillRect(w * 0.23, h * 0.71, 6 * s, h * 0.10);

    // Depth 3: Untouched main character standing slightly shorter next to ruler
    drawMainCharacter({
      x: w * 0.42,
      y: h * 0.805,
      scale: s * 0.92,
      facing: 1,
      emotion: scene.emotionA || 'sorprendido',
      pose: scene.poseA || 'idle',
      heldProp: p.activeHeldProp,
    });

    drawSoftMotes(ctx, w, h, t, 'rgba(186,230,253,0.45)', 12);
    return true;
  }

  if (shot === 'messi_rosario_noche') {
    // Depth 0: Humble midnight bedroom in Rosario
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#090D1A');
    bg.addColorStop(0.55, '#13192C');
    bg.addColorStop(1, '#0B0B12');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Depth 1: Bedroom window with Argentine night moon + distant neighborhood roof silhouettes
    const winX = w * 0.10;
    const winY = h * 0.25;
    const winW = w * 0.34;
    const winH = h * 0.24;
    const nightSky = ctx.createLinearGradient(0, winY, 0, winY + winH);
    nightSky.addColorStop(0, '#0F1F3D');
    nightSky.addColorStop(1, '#1E3A5F');
    ctx.fillStyle = nightSky;
    packRr(ctx, winX, winY, winW, winH, 6);
    ctx.fill();
    // Soft moon
    ctx.fillStyle = '#E0F2FE';
    ctx.beginPath();
    ctx.arc(winX + winW * 0.72, winY + winH * 0.28, 16 * s, 0, Math.PI * 2);
    ctx.fill();
    // Distant low houses
    ctx.fillStyle = '#0B1222';
    ctx.fillRect(winX, winY + winH * 0.74, winW * 0.45, winH * 0.26);
    ctx.fillRect(winX + winW * 0.52, winY + winH * 0.66, winW * 0.48, winH * 0.34);
    // Warm lit distant window speck
    ctx.fillStyle = 'rgba(253, 224, 71, 0.75)';
    ctx.fillRect(winX + winW * 0.16, winY + winH * 0.80, 10 * s, 10 * s);
    // Window frame mullions
    ctx.strokeStyle = '#252B3D';
    ctx.lineWidth = 4 * s;
    packRr(ctx, winX, winY, winW, winH, 6);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(winX + winW * 0.5, winY);
    ctx.lineTo(winX + winW * 0.5, winY + winH);
    ctx.moveTo(winX, winY + winH * 0.55);
    ctx.lineTo(winX + winW, winY + winH * 0.55);
    ctx.stroke();

    // Small humble wooden headboard & bed edge on left
    ctx.fillStyle = '#241B17';
    ctx.fillRect(0, h * 0.66, w * 0.35, h * 0.18);
    ctx.fillStyle = '#334155';
    packRr(ctx, -10 * s, h * 0.71, w * 0.38, h * 0.08, 10);
    ctx.fill();
    ctx.fillStyle = '#94A3B8';
    packRr(ctx, 8 * s, h * 0.68, w * 0.16, h * 0.045, 10);
    ctx.fill();

    // Floor
    ctx.fillStyle = '#0D0C12';
    ctx.fillRect(0, h * 0.81, w, h * 0.19);

    // Depth 2: Nightstand on right with warm lamp glow, medicine vial, tiny box & savings jar
    const tblX = w * 0.65;
    const tblY = h * 0.64;
    const lampGlow = ctx.createRadialGradient(tblX + w * 0.14, tblY - 46 * s, 8 * s, tblX + w * 0.14, tblY - 12 * s, 155 * s);
    lampGlow.addColorStop(0, 'rgba(253, 224, 150, 0.42)');
    lampGlow.addColorStop(0.5, 'rgba(217, 155, 76, 0.14)');
    lampGlow.addColorStop(1, 'transparent');
    ctx.fillStyle = lampGlow;
    ctx.fillRect(w * 0.35, h * 0.36, w * 0.65, h * 0.48);

    // Table body
    ctx.fillStyle = '#2B1F19';
    packRr(ctx, tblX, tblY, w * 0.28, h * 0.18, 6);
    ctx.fill();
    ctx.fillStyle = '#3D2C22';
    packRr(ctx, tblX - 6 * s, tblY - 4 * s, w * 0.30, 10 * s, 4);
    ctx.fill();

    // Bedside lamp
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(tblX + w * 0.165, tblY - 38 * s, 4 * s, 34 * s);
    ctx.fillStyle = '#F5DEB3';
    ctx.beginPath();
    ctx.moveTo(tblX + w * 0.11, tblY - 36 * s);
    ctx.lineTo(tblX + w * 0.23, tblY - 36 * s);
    ctx.lineTo(tblX + w * 0.205, tblY - 62 * s);
    ctx.lineTo(tblX + w * 0.135, tblY - 62 * s);
    ctx.closePath();
    ctx.fill();

    // Medicine vial + treatment box + small coin jar (literal detail)
    ctx.fillStyle = '#38BDF8';
    packRr(ctx, tblX + 18 * s, tblY - 26 * s, 14 * s, 22 * s, 3);
    ctx.fill();
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(tblX + 20 * s, tblY - 30 * s, 10 * s, 5 * s);
    // White label band
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillRect(tblX + 19 * s, tblY - 19 * s, 12 * s, 7 * s);
    // Glass savings jar almost empty
    ctx.strokeStyle = 'rgba(226,232,240,0.45)';
    ctx.lineWidth = 1.6 * s;
    packRr(ctx, tblX + 42 * s, tblY - 28 * s, 20 * s, 24 * s, 4);
    ctx.stroke();
    ctx.fillStyle = '#FBBF24';
    ctx.fillRect(tblX + 45 * s, tblY - 9 * s, 14 * s, 4 * s);

    // Subtle memory ghost behind him in cyan
    ctx.save();
    ctx.globalAlpha = 0.22 + 0.08 * Math.sin(t * 2.1);
    drawMainCharacter({
      x: w * 0.28,
      y: h * 0.78,
      scale: s * 0.76,
      facing: 1,
      emotion: 'feliz',
      pose: 'celebrar',
      isGhost: true,
    });
    ctx.restore();

    // Depth 3: Main character
    drawMainCharacter({
      x: w * 0.45,
      y: h * 0.815,
      scale: s * 0.96,
      facing: 1,
      emotion: scene.emotionA || 'triste',
      pose: scene.poseA || 'pensar',
      heldProp: p.activeHeldProp,
    });

    drawSoftMotes(ctx, w, h, t, ghostPal.solidHex, 14);
    return true;
  }

  if (shot === 'messi_porton_river') {
    // Depth 0: Dramatic sunset-to-indigo dusk sky (closed gate rejection)
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.72);
    sky.addColorStop(0, '#10101F');
    sky.addColorStop(0.45, '#311B2D');
    sky.addColorStop(0.78, '#7A3B2E');
    sky.addColorStop(1, '#22151C');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Distant club stadium silhouette beyond the gates
    ctx.fillStyle = '#14111C';
    ctx.beginPath();
    ctx.moveTo(w * 0.06, h * 0.62);
    ctx.lineTo(w * 0.14, h * 0.43);
    ctx.lineTo(w * 0.86, h * 0.43);
    ctx.lineTo(w * 0.94, h * 0.62);
    ctx.closePath();
    ctx.fill();
    // Floodlight towers
    [0.2, 0.8].forEach((tx) => {
      ctx.fillStyle = '#1A1522';
      ctx.fillRect(w * tx - 4 * s, h * 0.25, 8 * s, h * 0.22);
      ctx.fillStyle = 'rgba(254, 243, 199, 0.65)';
      ctx.fillRect(w * tx - 14 * s, h * 0.24, 28 * s, 10 * s);
    });

    // Concrete pavement outside gate
    const road = ctx.createLinearGradient(0, h * 0.70, 0, h);
    road.addColorStop(0, '#1A1721');
    road.addColorStop(1, '#09090D');
    ctx.fillStyle = road;
    ctx.fillRect(0, h * 0.70, w, h * 0.30);

    // Depth 2: Monumental wrought-iron closed gates across the entire mid-ground
    ctx.fillStyle = '#121218';
    ctx.fillRect(0, h * 0.28, w * 0.09, h * 0.46);
    ctx.fillRect(w * 0.91, h * 0.28, w * 0.09, h * 0.46);
    ctx.fillStyle = '#0D0E14';
    ctx.fillRect(w * 0.09, h * 0.34, w * 0.82, 9 * s);
    ctx.fillRect(w * 0.09, h * 0.68, w * 0.82, 10 * s);
    for (let i = 0; i < 15; i++) {
      const gx = w * 0.11 + i * ((w * 0.78) / 14);
      ctx.fillRect(gx - 3 * s, h * 0.31, 6 * s, h * 0.41);
      // Spear tip
      ctx.beginPath();
      ctx.moveTo(gx, h * 0.28);
      ctx.lineTo(gx - 6 * s, h * 0.32);
      ctx.lineTo(gx + 6 * s, h * 0.32);
      ctx.closePath();
      ctx.fill();
    }
    // Padlock & chain on center bars
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 4 * s;
    ctx.beginPath();
    ctx.moveTo(w * 0.46, h * 0.56);
    ctx.lineTo(w * 0.54, h * 0.56);
    ctx.stroke();
    ctx.fillStyle = '#D97706';
    packRr(ctx, w * 0.482, h * 0.56, 20 * s, 22 * s, 4);
    ctx.fill();

    // Small crumpled medical bill paper on pavement
    ctx.save();
    ctx.translate(w * 0.72, h * 0.835);
    ctx.rotate(-0.18);
    ctx.fillStyle = '#E2E8F0';
    packRr(ctx, -20 * s, -12 * s, 40 * s, 24 * s, 3);
    ctx.fill();
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(-13 * s, -5 * s, 26 * s, 3 * s);
    ctx.fillStyle = '#64748B';
    ctx.fillRect(-13 * s, 2 * s, 18 * s, 2.5 * s);
    ctx.restore();

    // Depth 3: Main character walking away past closed gate
    drawMainCharacter({
      x: w * 0.38,
      y: h * 0.82,
      scale: s * 0.96,
      facing: -1,
      emotion: scene.emotionA || 'enojado',
      pose: scene.poseA || 'caminar',
      heldProp: p.activeHeldProp,
    });

    drawSoftMotes(ctx, w, h, t, 'rgba(253,186,116,0.45)', 14);
    return true;
  }

  if (shot === 'messi_cafe_servilleta') {
    // Depth 0: Warm European cafe evening in Barcelona (decisive napkin moment!)
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#1B110D');
    bg.addColorStop(0.52, '#341F16');
    bg.addColorStop(1, '#120B08');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Warm pendant hanging lamp cone over table
    const glow = ctx.createRadialGradient(w * 0.5, h * 0.36, 12 * s, w * 0.5, h * 0.58, w * 0.72);
    glow.addColorStop(0, 'rgba(255, 224, 150, 0.38)');
    glow.addColorStop(0.45, 'rgba(217, 138, 62, 0.14)');
    glow.addColorStop(1, 'transparent');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    // Arched Barcelona cafe window in background with warm city bokeh circles
    const archX = w * 0.15;
    const archY = h * 0.24;
    const archW = w * 0.70;
    const archH = h * 0.34;
    ctx.save();
    ctx.fillStyle = '#121826';
    packRr(ctx, archX, archY, archW, archH, 120 * s);
    ctx.fill();
    [
      [0.26, 0.42, 16, 'rgba(253,224,71,0.35)'],
      [0.44, 0.36, 22, 'rgba(251,146,60,0.28)'],
      [0.62, 0.46, 14, 'rgba(125,211,252,0.28)'],
      [0.74, 0.39, 18, 'rgba(254,240,138,0.32)'],
    ].forEach(([bx, by, br, bc]) => {
      ctx.fillStyle = String(bc);
      ctx.beginPath();
      ctx.arc(w * Number(bx), h * Number(by), Number(br) * s, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.strokeStyle = '#472B1C';
    ctx.lineWidth = 6 * s;
    packRr(ctx, archX, archY, archW, archH, 120 * s);
    ctx.stroke();
    ctx.restore();

    // Pendant lamp cord & shade
    ctx.fillStyle = '#0F0A08';
    ctx.fillRect(w * 0.5 - 2 * s, 0, 4 * s, h * 0.23);
    ctx.fillStyle = '#291811';
    ctx.beginPath();
    ctx.moveTo(w * 0.39, h * 0.28);
    ctx.lineTo(w * 0.61, h * 0.28);
    ctx.lineTo(w * 0.55, h * 0.22);
    ctx.lineTo(w * 0.45, h * 0.22);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.282, 24 * s, 5 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // Main character behind the cafe table
    drawMainCharacter({
      x: w * 0.38,
      y: h * 0.78,
      scale: s * 0.94,
      facing: 1,
      emotion: scene.emotionA || 'pensando',
      pose: scene.poseA || 'entregar',
      heldProp: 'ninguno',
    });

    // Depth 2/3: Wooden cafe table foreground with espresso cup, fountain pen & ICONIC HANDWRITTEN NAPKIN
    const tblGrad = ctx.createLinearGradient(0, h * 0.69, 0, h);
    tblGrad.addColorStop(0, '#5A3621');
    tblGrad.addColorStop(0.22, '#3E2315');
    tblGrad.addColorStop(1, '#1C0F09');
    ctx.fillStyle = tblGrad;
    ctx.fillRect(0, h * 0.71, w, h * 0.29);
    ctx.fillStyle = '#7C4D2E';
    ctx.fillRect(0, h * 0.706, w, 6 * s);

    // Espresso cup & saucer (left)
    ctx.fillStyle = '#E7E5E4';
    ctx.beginPath();
    ctx.ellipse(w * 0.22, h * 0.768, 30 * s, 8 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F5F5F4';
    packRr(ctx, w * 0.175, h * 0.728, 48 * s, 38 * s, 8);
    ctx.fill();
    // Subtle rising steam curls
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 2.2 * s;
    for (let i = 0; i < 2; i++) {
      const sx = w * (0.21 + i * 0.025);
      const drift = Math.sin(t * 1.8 + i * 2) * 5 * s;
      ctx.beginPath();
      ctx.moveTo(sx, h * 0.72);
      ctx.quadraticCurveTo(sx + drift, h * 0.685, sx - drift * 0.5, h * 0.65);
      ctx.stroke();
    }

    // THE ICONIC PAPER NAPKIN (glowing spotlight center-right!)
    const napGlow = ctx.createRadialGradient(w * 0.58, h * 0.77, 10 * s, w * 0.58, h * 0.77, 110 * s);
    napGlow.addColorStop(0, 'rgba(254, 240, 138, 0.34)');
    napGlow.addColorStop(1, 'transparent');
    ctx.fillStyle = napGlow;
    ctx.fillRect(w * 0.34, h * 0.68, w * 0.48, h * 0.22);

    ctx.save();
    ctx.translate(w * 0.58, h * 0.78);
    ctx.rotate(-0.08 + Math.sin(localT * 0.9) * 0.01);
    ctx.fillStyle = '#FAF6EE';
    ctx.shadowColor = 'rgba(0,0,0,0.48)';
    ctx.shadowBlur = 18;
    packRr(ctx, -74 * s, -44 * s, 148 * s, 88 * s, 4);
    ctx.fill();
    ctx.shadowBlur = 0;
    // Napkin fold crease
    ctx.strokeStyle = 'rgba(180, 170, 150, 0.5)';
    ctx.lineWidth = 1.2 * s;
    ctx.beginPath();
    ctx.moveTo(-70 * s, 0);
    ctx.lineTo(70 * s, 0);
    ctx.stroke();
    // Handwritten ink lines & signature flourish
    ctx.strokeStyle = '#1E3A8A';
    ctx.lineWidth = 2.4 * s;
    ctx.lineCap = 'round';
    [-26, -12, 12, 26].forEach((ly, idx) => {
      ctx.beginPath();
      ctx.moveTo(-54 * s, ly * s);
      ctx.lineTo((idx === 3 ? 28 : 48 - idx * 8) * s, (ly - 1.5) * s);
      ctx.stroke();
    });
    // Signature loop
    ctx.strokeStyle = '#1D4ED8';
    ctx.lineWidth = 2.2 * s;
    ctx.beginPath();
    ctx.moveTo(-12 * s, 30 * s);
    ctx.bezierCurveTo(6 * s, 12 * s, 26 * s, 40 * s, 50 * s, 20 * s);
    ctx.stroke();
    ctx.restore();

    // Fountain pen lying diagonally beside napkin
    ctx.save();
    ctx.translate(w * 0.78, h * 0.82);
    ctx.rotate(0.48);
    ctx.fillStyle = '#1E293B';
    packRr(ctx, -36 * s, -4 * s, 68 * s, 8 * s, 4);
    ctx.fill();
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.moveTo(-36 * s, -4 * s);
    ctx.lineTo(-50 * s, 0);
    ctx.lineTo(-36 * s, 4 * s);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    drawSoftMotes(ctx, w, h, t, 'rgba(254,240,138,0.42)', 16);
    return true;
  }

  if (shot === 'messi_aeropuerto') {
    // Depth 0: Nocturnal departure terminal (leaving Rosario for Barcelona)
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.68);
    sky.addColorStop(0, '#070D1B');
    sky.addColorStop(0.6, '#13213D');
    sky.addColorStop(1, '#1A243A');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Runway lights perspective horizon
    for (let i = 0; i < 14; i++) {
      const rx = w * (0.04 + i * 0.072);
      ctx.fillStyle = i % 3 === 0 ? 'rgba(251, 191, 36, 0.85)' : 'rgba(56, 189, 248, 0.65)';
      ctx.beginPath();
      ctx.arc(rx, h * 0.60, 2.8 * s, 0, Math.PI * 2);
      ctx.fill();
    }

    // Distant parked aircraft silhouette
    ctx.fillStyle = '#0D1321';
    ctx.beginPath();
    ctx.ellipse(w * 0.72, h * 0.56, 92 * s, 14 * s, -0.02, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(w * 0.82, h * 0.55);
    ctx.lineTo(w * 0.89, h * 0.44);
    ctx.lineTo(w * 0.91, h * 0.55);
    ctx.closePath();
    ctx.fill();

    // Terminal floor & glass mullions
    ctx.fillStyle = '#0E121B';
    ctx.fillRect(0, h * 0.68, w, h * 0.32);
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 8 * s;
    for (let m = 0; m < 4; m++) {
      const mx = w * (0.14 + m * 0.24);
      ctx.beginPath();
      ctx.moveTo(mx, h * 0.14);
      ctx.lineTo(mx, h * 0.68);
      ctx.stroke();
    }

    // Departure board "ROS → BCN"
    const bdX = w * 0.13;
    const bdY = h * 0.255;
    const bdW = w * 0.74;
    const bdH = 66 * s;
    ctx.fillStyle = '#0A0F18';
    packRr(ctx, bdX, bdY, bdW, bdH, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(56,189,248,0.45)';
    ctx.lineWidth = 1.6 * s;
    packRr(ctx, bdX, bdY, bdW, bdH, 10);
    ctx.stroke();
    ctx.fillStyle = '#FACC15';
    ctx.font = `800 ${Math.round(20 * s)}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ROS  →  BCN', bdX + bdW * 0.42, bdY + bdH * 0.52);
    ctx.fillStyle = '#38BDF8';
    ctx.font = `700 ${Math.round(12 * s)}px "JetBrains Mono", monospace`;
    ctx.fillText('EMBARQUE', bdX + bdW * 0.80, bdY + bdH * 0.52);

    // Subtle cyan memory shadow
    ctx.save();
    ctx.globalAlpha = 0.18;
    drawMainCharacter({
      x: w * 0.64,
      y: h * 0.80,
      scale: s * 0.86,
      facing: 1,
      emotion: 'pensando',
      pose: 'caminar',
      isGhost: true,
    });
    ctx.restore();

    drawMainCharacter({
      x: w * 0.36,
      y: h * 0.815,
      scale: s * 0.96,
      facing: 1,
      emotion: scene.emotionA || 'pensando',
      pose: scene.poseA || 'caminar',
      heldProp: p.activeHeldProp,
    });

    drawSoftMotes(ctx, w, h, t, 'rgba(56,189,248,0.4)', 12);
    return true;
  }

  if (shot === 'messi_camp_nou') {
    // Depth 0: Tunnel opening toward iconic blue-and-garnet tiered stadium bowl
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.62);
    sky.addColorStop(0, '#07122B');
    sky.addColorStop(0.55, '#132B5C');
    sky.addColorStop(1, '#2B142C');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Curved massive stadium tiers (blue & garnet alternating horizontal bands)
    for (let tier = 0; tier < 7; tier++) {
      const ty = h * (0.28 + tier * 0.048);
      ctx.fillStyle = tier % 2 === 0 ? 'rgba(29, 78, 216, 0.45)' : 'rgba(159, 18, 57, 0.42)';
      ctx.beginPath();
      ctx.ellipse(w * 0.5, ty, w * 0.68, 28 * s, 0, Math.PI, Math.PI * 2);
      ctx.fill();
    }

    // Stadium floodlight flares
    [0.18, 0.5, 0.82].forEach((lx) => {
      const flare = ctx.createRadialGradient(w * lx, h * 0.22, 4 * s, w * lx, h * 0.22, 95 * s);
      flare.addColorStop(0, 'rgba(255,255,255,0.85)');
      flare.addColorStop(0.3, 'rgba(147,197,253,0.32)');
      flare.addColorStop(1, 'transparent');
      ctx.fillStyle = flare;
      ctx.fillRect(w * lx - 95 * s, h * 0.05, 190 * s, h * 0.35);
    });

    // Emerald pitch grass
    const turf = ctx.createLinearGradient(0, h * 0.64, 0, h);
    turf.addColorStop(0, '#0F4C3A');
    turf.addColorStop(1, '#08261D');
    ctx.fillStyle = turf;
    ctx.fillRect(0, h * 0.64, w, h * 0.36);
    // Crisp pitch stripe bands
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    for (let st = 0; st < 5; st++) {
      ctx.fillRect(0, h * (0.68 + st * 0.065), w, h * 0.03);
    }

    // Framing dark tunnel walls at sides opening toward light
    ctx.fillStyle = '#09090E';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w * 0.16, 0);
    ctx.lineTo(w * 0.06, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(w, 0);
    ctx.lineTo(w * 0.84, 0);
    ctx.lineTo(w * 0.94, h);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // Classic worn match ball resting near pitch edge (only if NOT holding one)
    if (p.activeHeldProp !== 'balon') {
      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath();
      ctx.arc(w * 0.66, h * 0.84, 18 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(w * 0.66, h * 0.84, 6 * s, 0, Math.PI * 2);
      ctx.fill();
    }

    drawMainCharacter({
      x: w * 0.44,
      y: h * 0.825,
      scale: s * 0.98,
      facing: 1,
      emotion: scene.emotionA || 'feliz',
      pose: scene.poseA || 'caminar',
      heldProp: p.activeHeldProp === 'balon' ? 'ninguno' : p.activeHeldProp,
    });

    drawSoftMotes(ctx, w, h, t, 'rgba(147,197,253,0.45)', 18);
    return true;
  }

  if (shot === 'messi_mundial_podio') {
    // Depth 0: Golden World-Champion celebration sky with sky-blue arch glow
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#0C1730');
    bg.addColorStop(0.5, '#1B2E4E');
    bg.addColorStop(0.82, '#3D2F14');
    bg.addColorStop(1, '#120E08');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Dual golden victory shafts
    [0.24, 0.76].forEach((bx) => {
      const shaft = ctx.createLinearGradient(w * bx, 0, w * 0.5, h * 0.86);
      shaft.addColorStop(0, 'rgba(253, 224, 71, 0.34)');
      shaft.addColorStop(0.55, 'rgba(125, 211, 252, 0.14)');
      shaft.addColorStop(1, 'transparent');
      ctx.fillStyle = shaft;
      ctx.beginPath();
      ctx.moveTo(w * bx - 22 * s, 0);
      ctx.lineTo(w * bx + 22 * s, 0);
      ctx.lineTo(w * 0.72, h * 0.88);
      ctx.lineTo(w * 0.28, h * 0.88);
      ctx.closePath();
      ctx.fill();
    });

    // Clean stepped championship podium
    ctx.fillStyle = '#1E1B16';
    packRr(ctx, w * 0.14, h * 0.79, w * 0.72, h * 0.18, 12);
    ctx.fill();
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(w * 0.16, h * 0.79, w * 0.68, 5 * s);

    // Pedestal on right — draw trophy ONLY if character is NOT holding one!
    const holdsTrophy = p.activeHeldProp === 'trofeo';
    if (!holdsTrophy) {
      ctx.fillStyle = '#2A251D';
      packRr(ctx, w * 0.63, h * 0.65, w * 0.17, h * 0.145, 6);
      ctx.fill();
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(w * 0.63, h * 0.65, w * 0.17, 4 * s);
      drawTrophy(w * 0.715, h * 0.648, s * 1.15, 0.58);
    }

    drawMainCharacter({
      x: w * (holdsTrophy ? 0.48 : 0.40),
      y: h * 0.795,
      scale: s * 0.98,
      facing: 1,
      emotion: scene.emotionA || 'feliz',
      pose: scene.poseA || 'celebrar',
      heldProp: p.activeHeldProp,
    });

    // Sky-blue, white & gold confetti rain (zero ctx.filter lag!)
    const confColors = ['#7DD3FC', '#F8FAFC', '#FACC15', '#38BDF8'];
    for (let i = 0; i < 42; i++) {
      const cx = ((i * 73.1 + Math.sin(t * 1.2 + i) * 28) % w + w) % w;
      const cy = ((i * 59.7 + t * (48 + (i % 5) * 14)) % h + h) % h;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(t * (1.4 + (i % 3) * 0.5) + i);
      ctx.fillStyle = confColors[i % confColors.length];
      ctx.globalAlpha = 0.85;
      ctx.fillRect(-4 * s, -2 * s, 8 * s, 4 * s);
      ctx.restore();
    }
    return true;
  }

  if (shot === 'messi_mural_amanecer') {
    // Depth 0: Warm golden sunrise sky over neighborhood
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.72);
    sky.addColorStop(0, '#1E3A5F');
    sky.addColorStop(0.45, '#5DA2D5');
    sky.addColorStop(0.76, '#F5B971');
    sky.addColorStop(1, '#FDE68A');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Rising sun disc
    const sunGlow = ctx.createRadialGradient(w * 0.72, h * 0.52, 8 * s, w * 0.72, h * 0.52, 165 * s);
    sunGlow.addColorStop(0, 'rgba(255, 251, 235, 0.95)');
    sunGlow.addColorStop(0.35, 'rgba(253, 224, 71, 0.55)');
    sunGlow.addColorStop(1, 'transparent');
    ctx.fillStyle = sunGlow;
    ctx.fillRect(w * 0.35, h * 0.25, w * 0.65, h * 0.5);

    // Depth 2: Painted sky-blue & white neighborhood brick wall on left
    ctx.fillStyle = '#3B2822';
    ctx.fillRect(0, h * 0.38, w * 0.52, h * 0.44);
    ctx.fillStyle = 'rgba(125, 211, 252, 0.52)';
    ctx.fillRect(0, h * 0.43, w * 0.52, h * 0.11);
    ctx.fillStyle = 'rgba(248, 250, 252, 0.58)';
    ctx.fillRect(0, h * 0.54, w * 0.52, h * 0.11);
    ctx.fillStyle = 'rgba(125, 211, 252, 0.52)';
    ctx.fillRect(0, h * 0.65, w * 0.52, h * 0.11);

    // Sunlit cobblestone sidewalk
    const ground = ctx.createLinearGradient(0, h * 0.80, 0, h);
    ground.addColorStop(0, '#3D2F28');
    ground.addColorStop(1, '#1A1310');
    ctx.fillStyle = ground;
    ctx.fillRect(0, h * 0.80, w, h * 0.20);

    // Small worn ball resting near foot (when not held)
    if (p.activeHeldProp !== 'balon') {
      ctx.fillStyle = '#F1F5F9';
      ctx.beginPath();
      ctx.arc(w * 0.64, h * 0.84, 17 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2 * s;
      ctx.stroke();
    }

    drawMainCharacter({
      x: w * 0.44,
      y: h * 0.815,
      scale: s * 0.96,
      facing: 1,
      emotion: scene.emotionA || 'feliz',
      pose: scene.poseA || 'idle',
      heldProp: p.activeHeldProp === 'balon' ? 'ninguno' : p.activeHeldProp,
    });

    drawSoftMotes(ctx, w, h, t, 'rgba(254,240,138,0.55)', 16);
    return true;
  }

  return false;
}
