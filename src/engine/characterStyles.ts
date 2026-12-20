import {
  BodyProportionId,
  CharacterEmotion,
  CharacterPose,
  CharacterStyleId,
  EyeStyleId,
  OutfitArchetype,
  OutlineWeightId,
} from '../types/studio';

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

export interface DrawCharacterArgs {
  ctx: CanvasRenderingContext2D;
  x: number;
  y: number;
  scale: number;
  style: CharacterStyleId;
  eyeStyle: EyeStyleId;
  outlineWeight: OutlineWeightId;
  proportion: BodyProportionId;
  outfit: OutfitArchetype;
  colorOutfit: string;
  skinColor: string;
  hairColor: string;
  eyeColor: string;
  variant: 'A' | 'B';
  jerseyNum?: string;
  emotion: CharacterEmotion;
  pose: CharacterPose;
  isSpeaking: boolean;
  facing: 1 | -1;
  t: number;
  nameBadge?: string;
}

function getOutlinePx(weight: OutlineWeightId): number {
  if (weight === 'ninguno') return 0;
  if (weight === 'fino') return 2.5;
  if (weight === 'grueso') return 6;
  return 4;
}

function drawCleanEyesAndMouth(
  ctx: CanvasRenderingContext2D,
  eyeStyle: EyeStyleId,
  eyeColor: string,
  emotion: CharacterEmotion,
  isSpeaking: boolean,
  facing: 1 | -1,
  t: number,
  headRadius: number,
  isSilhouette: boolean
) {
  const blink = (t + (facing > 0 ? 0 : 1.3)) % 3.6 > 3.46;
  const exOffset = headRadius * 0.34;
  const ey = -headRadius * 0.04;
  const lookShift = facing * headRadius * 0.1;

  // Expressive clean eyebrows (only for visible eyes)
  if (eyeStyle !== 'ninguno' && !isSilhouette) {
    ctx.strokeStyle = '#181B24';
    ctx.lineWidth = Math.max(3, headRadius * 0.095);
    ctx.lineCap = 'round';
    let leftTilt = 0;
    let rightTilt = 0;
    let browLift = -headRadius * 0.28;
    if (emotion === 'enojado') {
      leftTilt = 0.34;
      rightTilt = -0.34;
      browLift = -headRadius * 0.22;
    } else if (emotion === 'triste') {
      leftTilt = -0.28;
      rightTilt = 0.28;
      browLift = -headRadius * 0.25;
    } else if (emotion === 'sorprendido') {
      browLift = -headRadius * 0.4;
    } else if (emotion === 'pensando') {
      leftTilt = -0.14;
      rightTilt = 0.22;
    }
    [-exOffset, exOffset].forEach((bx, idx) => {
      const tilt = idx === 0 ? leftTilt : rightTilt;
      ctx.save();
      ctx.translate(bx + lookShift, browLift);
      ctx.rotate(tilt);
      ctx.beginPath();
      ctx.moveTo(-headRadius * 0.15, 0);
      ctx.lineTo(headRadius * 0.15, 0);
      ctx.stroke();
      ctx.restore();
    });
  }

  // Clean viral eyes — strictly NO anime iris highlights/lashes!
  if (eyeStyle !== 'ninguno') {
    const col = isSilhouette ? '#F8FAFC' : eyeColor || '#151821';
    ctx.fillStyle = col;
    ctx.strokeStyle = col;
    [-exOffset, exOffset].forEach((bx) => {
      const cx = bx + lookShift;
      if (blink) {
        ctx.lineWidth = Math.max(2.5, headRadius * 0.075);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx - headRadius * 0.11, ey);
        ctx.lineTo(cx + headRadius * 0.11, ey);
        ctx.stroke();
      } else if (eyeStyle === 'punto') {
        const r = emotion === 'sorprendido' ? headRadius * 0.1 : headRadius * 0.082;
        ctx.beginPath();
        ctx.arc(cx, ey, r, 0, Math.PI * 2);
        ctx.fill();
      } else if (eyeStyle === 'pildora') {
        const pw = headRadius * 0.12;
        const ph = emotion === 'sorprendido' ? headRadius * 0.24 : headRadius * 0.19;
        rr(ctx, cx - pw * 0.5, ey - ph * 0.5, pw, ph, pw * 0.5);
        ctx.fill();
      } else {
        // minimo: crisp horizontal dash or happy arc
        ctx.lineWidth = Math.max(3, headRadius * 0.08);
        ctx.lineCap = 'round';
        ctx.beginPath();
        if (emotion === 'feliz') {
          ctx.arc(cx, ey + headRadius * 0.04, headRadius * 0.11, Math.PI * 1.15, Math.PI * 1.85);
        } else {
          ctx.moveTo(cx - headRadius * 0.1, ey);
          ctx.lineTo(cx + headRadius * 0.1, ey);
        }
        ctx.stroke();
      }
    });
  }

  // Clean vector mouth with lip-sync pulse when speaking
  if (eyeStyle === 'ninguno' && !isSpeaking && isSilhouette) return;
  const my = headRadius * 0.34;
  const mx = lookShift * 0.8;
  ctx.strokeStyle = isSilhouette ? 'rgba(255,255,255,0.8)' : '#181B24';
  ctx.fillStyle = isSilhouette ? 'rgba(255,255,255,0.85)' : '#181B24';
  ctx.lineWidth = Math.max(3, headRadius * 0.08);
  ctx.lineCap = 'round';

  if (isSpeaking) {
    const openH = headRadius * (0.09 + Math.abs(Math.sin(t * 13)) * 0.14);
    rr(ctx, mx - headRadius * 0.16, my - openH * 0.5, headRadius * 0.32, openH, openH * 0.5);
    ctx.fill();
  } else if (emotion === 'feliz') {
    ctx.beginPath();
    ctx.arc(mx, my - headRadius * 0.08, headRadius * 0.2, 0.22, Math.PI - 0.22);
    ctx.stroke();
  } else if (emotion === 'sorprendido') {
    ctx.beginPath();
    ctx.ellipse(mx, my, headRadius * 0.1, headRadius * 0.13, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (emotion === 'triste' || emotion === 'enojado') {
    ctx.beginPath();
    ctx.arc(mx, my + headRadius * 0.14, headRadius * 0.18, Math.PI + 0.32, Math.PI * 2 - 0.32);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(mx - headRadius * 0.14, my);
    ctx.lineTo(mx + headRadius * 0.14, my);
    ctx.stroke();
  }
}

function getArmAngles(pose: CharacterPose, isSpeaking: boolean, t: number): {
  l1x: number; l1y: number; r1x: number; r1y: number;
} {
  const talk = isSpeaking ? Math.sin(t * 9.5) * 14 : 0;
  const wave = Math.sin(t * 2.8) * 5;
  switch (pose) {
    case 'celebrar':
      return { l1x: -66, l1y: -58 + wave, r1x: 66, r1y: -58 - wave };
    case 'sorpresa':
      return { l1x: -64, l1y: -26, r1x: 64, r1y: -26 };
    case 'senalar':
      return { l1x: -54, l1y: 26, r1x: 82, r1y: -20 + talk * 0.35 };
    case 'pensar':
      return { l1x: -50, l1y: 22, r1x: 24, r1y: -36 + wave * 0.4 };
    case 'brazos_cruzados':
      return { l1x: 18, l1y: 12, r1x: -18, r1y: 18 };
    case 'entregar':
      return { l1x: -44, l1y: 26, r1x: 78, r1y: 4 + wave * 0.4 };
    case 'caminar':
      return { l1x: -48, l1y: 28 + Math.sin(t * 6) * 20, r1x: 48, r1y: 28 - Math.sin(t * 6) * 20 };
    case 'hablar':
      return { l1x: -56, l1y: 12 - talk * 0.4, r1x: 66, r1y: -6 + talk };
    default:
      return { l1x: -54, l1y: 30 + wave * 0.5, r1x: 54, r1y: 30 + talk * 0.6 - wave * 0.4 };
  }
}

function drawHair(
  ctx: CanvasRenderingContext2D,
  hairColor: string,
  variant: 'A' | 'B',
  outfit: OutfitArchetype,
  headR: number,
  lw: number
) {
  ctx.fillStyle = hairColor;
  ctx.strokeStyle = '#141720';
  ctx.lineWidth = lw;

  if (variant === 'B' && (outfit === 'novela' || outfit === 'gala')) {
    // Sleek shoulder-length modern bob
    ctx.beginPath();
    ctx.arc(0, -headR * 0.14, headR * 1.07, Math.PI * 0.9, Math.PI * 2.1);
    ctx.lineTo(headR * 1.08, headR * 0.48);
    ctx.quadraticCurveTo(headR * 0.72, headR * 0.25, headR * 0.62, -headR * 0.34);
    ctx.quadraticCurveTo(0, -headR * 0.62, -headR * 0.62, -headR * 0.34);
    ctx.quadraticCurveTo(-headR * 0.72, headR * 0.25, -headR * 1.08, headR * 0.48);
    ctx.closePath();
    ctx.fill();
    if (lw > 0) ctx.stroke();
  } else {
    // Clean sculpted viral quiff/fade haircut (CR7 / modern creator vibe!)
    ctx.beginPath();
    ctx.moveTo(-headR * 0.98, -headR * 0.16);
    ctx.quadraticCurveTo(-headR * 1.06, -headR * 1.08, -headR * 0.14, -headR * 1.12);
    ctx.quadraticCurveTo(headR * 0.68, -headR * 1.24, headR * 0.98, -headR * 0.52);
    ctx.quadraticCurveTo(headR * 1.05, -headR * 0.18, headR * 0.94, -headR * 0.12);
    ctx.quadraticCurveTo(headR * 0.54, -headR * 0.58, 0, -headR * 0.54);
    ctx.quadraticCurveTo(-headR * 0.56, -headR * 0.58, -headR * 0.98, -headR * 0.16);
    ctx.closePath();
    ctx.fill();
    if (lw > 0) ctx.stroke();
  }
}

export function drawCleanCharacter(args: DrawCharacterArgs) {
  const {
    ctx,
    x,
    y,
    scale,
    style,
    eyeStyle,
    outlineWeight,
    proportion,
    outfit,
    colorOutfit,
    skinColor,
    hairColor,
    eyeColor,
    variant,
    jerseyNum,
    emotion,
    pose,
    isSpeaking,
    facing,
    t,
    nameBadge,
  } = args;

  const propScaleY = proportion === 'compacto' ? 0.9 : proportion === 'alto' ? 1.1 : 1;
  const headR = proportion === 'compacto' ? 54 : proportion === 'alto' ? 44 : 48;
  const lw = getOutlinePx(outlineWeight);
  const breath = Math.sin(t * 2.7 + (variant === 'A' ? 0 : 1.5)) * 3;
  const walkBob = pose === 'caminar' ? Math.abs(Math.sin(t * 6)) * -6 : 0;
  const arms = getArmAngles(pose, isSpeaking, t);

  ctx.save();
  ctx.translate(x, y + breath + walkBob);
  ctx.scale(scale, scale);

  // Ground shadow
  const sh = ctx.createRadialGradient(0, 128 - breath, 6, 0, 128 - breath, 64);
  sh.addColorStop(0, 'rgba(0,0,0,0.42)');
  sh.addColorStop(1, 'transparent');
  ctx.fillStyle = sh;
  ctx.beginPath();
  ctx.ellipse(0, 128 - breath, 62, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  const legSwing = pose === 'caminar' ? Math.sin(t * 6) * 18 : 0;
  const outlineCol = style === 'silueta' ? 'rgba(255,255,255,0.28)' : '#141720';

  if (style === 'monigote') {
    // Cinematic Stick-Pro style (inspired by 35M-view stickman story Shorts!)
    const strokeCol = variant === 'A' ? '#F8FAFC' : '#E2E8F0';
    const limbW = Math.max(10, lw * 2.3);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Outer dark casing for crisp pop over any backdrop
    const drawLimbs = (col: string, width: number) => {
      ctx.strokeStyle = col;
      ctx.lineWidth = width;
      // Legs
      ctx.beginPath();
      ctx.moveTo(0, 52);
      ctx.lineTo(-26 - legSwing * 0.5, 120);
      ctx.moveTo(0, 52);
      ctx.lineTo(26 + legSwing * 0.5, 120);
      ctx.stroke();

      // Torso spine
      ctx.beginPath();
      ctx.moveTo(0, -34 * propScaleY);
      ctx.lineTo(0, 52);
      ctx.stroke();

      // Arms
      ctx.beginPath();
      ctx.moveTo(0, -14 * propScaleY);
      ctx.lineTo(arms.l1x * facing, arms.l1y);
      ctx.moveTo(0, -14 * propScaleY);
      ctx.lineTo(arms.r1x * facing, arms.r1y);
      ctx.stroke();
    };

    drawLimbs('#0B0F17', limbW + 6);
    drawLimbs(strokeCol, limbW);

    // Accent tie / scarf / jersey badge so character identity is instant!
    ctx.fillStyle = colorOutfit;
    if (outfit === 'futbol') {
      rr(ctx, -20, -24 * propScaleY, 40, 54, 10);
      ctx.fill();
      ctx.strokeStyle = '#0B0F17';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 22px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(variant === 'A' ? jerseyNum || '7' : '10', 0, 6);
    } else if (outfit === 'ejecutivo' || outfit === 'gala' || outfit === 'novela') {
      ctx.beginPath();
      ctx.moveTo(0, -28 * propScaleY);
      ctx.lineTo(-9, 26);
      ctx.lineTo(0, 40);
      ctx.lineTo(9, 26);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(0, -26 * propScaleY, 14, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crisp round stick head
    ctx.save();
    ctx.translate(0, -82 * propScaleY);
    if (isSpeaking) ctx.rotate(Math.sin(t * 7) * 0.04 * facing);
    ctx.fillStyle = strokeCol;
    ctx.strokeStyle = '#0B0F17';
    ctx.lineWidth = Math.max(4, lw);
    ctx.beginPath();
    ctx.arc(0, 0, headR * 0.88, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawCleanEyesAndMouth(
      ctx,
      eyeStyle,
      '#111827',
      emotion,
      isSpeaking,
      facing,
      t,
      headR * 0.88,
      false
    );
    ctx.restore();
  } else {
    // 'editorial' (flat viral cartoon) OR 'silueta' (dramatic 2-tone rim silhouette)
    const isSil = style === 'silueta';
    const bodyFill = isSil ? '#111520' : colorOutfit;
    const faceFill = isSil ? '#171C2B' : skinColor;
    const legFill = isSil ? '#0D1019' : outfit === 'futbol' ? '#F8FAFC' : '#1E2434';

    // Legs
    ctx.fillStyle = legFill;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = lw;
    rr(ctx, -26 - legSwing * 0.35, 56, 21, 62, 9);
    ctx.fill();
    if (lw > 0) ctx.stroke();
    rr(ctx, 5 + legSwing * 0.35, 56, 21, 62, 9);
    ctx.fill();
    if (lw > 0) ctx.stroke();

    if (outfit === 'futbol' && !isSil) {
      ctx.fillStyle = colorOutfit;
      rr(ctx, -26 - legSwing * 0.35, 86, 21, 30, 5);
      ctx.fill();
      rr(ctx, 5 + legSwing * 0.35, 86, 21, 30, 5);
      ctx.fill();
    }

    // Shoes
    ctx.fillStyle = isSil ? '#0A0D14' : '#1B1D26';
    rr(ctx, -31 - legSwing * 0.35, 112, 29, 13, 6);
    ctx.fill();
    rr(ctx, 3 + legSwing * 0.35, 112, 29, 13, 6);
    ctx.fill();

    // Arms with smooth rounded outline
    const armFill = isSil ? '#111520' : outfit === 'futbol' ? skinColor : colorOutfit;
    ctx.lineCap = 'round';
    if (lw > 0) {
      ctx.strokeStyle = outlineCol;
      ctx.lineWidth = 20 + lw * 1.4;
      ctx.beginPath();
      ctx.moveTo(-36 * facing, -10 * propScaleY);
      ctx.lineTo(arms.l1x * facing, arms.l1y);
      ctx.moveTo(36 * facing, -10 * propScaleY);
      ctx.lineTo(arms.r1x * facing, arms.r1y);
      ctx.stroke();
    }
    ctx.strokeStyle = armFill;
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.moveTo(-36 * facing, -10 * propScaleY);
    ctx.lineTo(arms.l1x * facing, arms.l1y);
    ctx.moveTo(36 * facing, -10 * propScaleY);
    ctx.lineTo(arms.r1x * facing, arms.r1y);
    ctx.stroke();

    if (outfit === 'futbol' && !isSil) {
      ctx.strokeStyle = colorOutfit;
      ctx.lineWidth = 20;
      ctx.beginPath();
      ctx.moveTo(-36 * facing, -10 * propScaleY);
      ctx.lineTo(-44 * facing, 4);
      ctx.moveTo(36 * facing, -10 * propScaleY);
      ctx.lineTo(44 * facing, 4);
      ctx.stroke();
    }

    // Hands
    ctx.fillStyle = faceFill;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = Math.max(1.5, lw * 0.65);
    ctx.beginPath();
    ctx.arc(arms.l1x * facing, arms.l1y, 10, 0, Math.PI * 2);
    ctx.fill();
    if (lw > 0) ctx.stroke();
    ctx.beginPath();
    ctx.arc(arms.r1x * facing, arms.r1y, 10, 0, Math.PI * 2);
    ctx.fill();
    if (lw > 0) ctx.stroke();

    // Clean flat torso
    const torsoH = 90 * propScaleY;
    const torsoTop = -24 * propScaleY;
    rr(ctx, -42, torsoTop, 84, torsoH, 24);
    ctx.fillStyle = bodyFill;
    ctx.fill();

    // Crisp 2-tone cel shading plane (editorial polish without noisy gradients)
    ctx.save();
    rr(ctx, -42, torsoTop, 84, torsoH, 24);
    ctx.clip();
    ctx.fillStyle = isSil ? colorOutfit : 'rgba(0,0,0,0.16)';
    if (isSil) {
      ctx.globalAlpha = 0.25;
      ctx.fillRect(-42, torsoTop, 10, torsoH);
    } else {
      ctx.fillRect(16, torsoTop, 30, torsoH);
    }
    ctx.restore();

    if (lw > 0) {
      rr(ctx, -42, torsoTop, 84, torsoH, 24);
      ctx.strokeStyle = outlineCol;
      ctx.lineWidth = lw;
      ctx.stroke();
    }

    // Outfit signature details
    if (outfit === 'futbol') {
      ctx.strokeStyle = isSil ? colorOutfit : '#FFD447';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-16, torsoTop);
      ctx.lineTo(0, torsoTop + 20);
      ctx.lineTo(16, torsoTop);
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 32px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(variant === 'A' ? jerseyNum || '7' : '10', 0, torsoTop + 52);
    } else if (outfit === 'ejecutivo' || outfit === 'gala' || outfit === 'novela') {
      ctx.fillStyle = isSil ? 'rgba(255,255,255,0.2)' : '#FFF9F0';
      ctx.beginPath();
      ctx.moveTo(-15, torsoTop);
      ctx.lineTo(0, torsoTop + 34);
      ctx.lineTo(15, torsoTop);
      ctx.closePath();
      ctx.fill();
      if (outfit === 'ejecutivo' || variant === 'A') {
        ctx.fillStyle = isSil ? colorOutfit : '#EF4444';
        ctx.beginPath();
        ctx.moveTo(-5, torsoTop + 14);
        ctx.lineTo(5, torsoTop + 14);
        ctx.lineTo(7, torsoTop + 46);
        ctx.lineTo(0, torsoTop + 56);
        ctx.lineTo(-7, torsoTop + 46);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      // Casual hoodie collar & strings
      ctx.strokeStyle = isSil ? colorOutfit : 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-10, torsoTop + 8);
      ctx.lineTo(-10, torsoTop + 32);
      ctx.moveTo(10, torsoTop + 8);
      ctx.lineTo(10, torsoTop + 32);
      ctx.stroke();
    }

    // Neck
    ctx.fillStyle = faceFill;
    ctx.fillRect(-12, torsoTop - 16, 24, 20);

    // Clean rounded editorial head (ZERO anime eyes/chin!)
    ctx.save();
    ctx.translate(0, torsoTop - headR * 1.15);
    const tilt = isSpeaking
      ? Math.sin(t * 6.5) * 0.04 * facing
      : emotion === 'pensando'
      ? -0.08 * facing
      : 0;
    ctx.rotate(tilt);

    // Ears
    if (!isSil) {
      [-headR * 0.96, headR * 0.96].forEach((ex) => {
        ctx.fillStyle = faceFill;
        ctx.strokeStyle = outlineCol;
        ctx.lineWidth = Math.max(1.5, lw * 0.7);
        ctx.beginPath();
        ctx.arc(ex, 4, headR * 0.2, 0, Math.PI * 2);
        ctx.fill();
        if (lw > 0) ctx.stroke();
      });
    }

    // Rounded clean head silhouette
    ctx.fillStyle = faceFill;
    ctx.beginPath();
    ctx.arc(0, 0, headR, 0, Math.PI * 2);
    ctx.fill();

    // Subtle 2-tone shadow slice on head
    if (!isSil) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, headR, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = 'rgba(0,0,0,0.08)';
      ctx.fillRect(headR * 0.36, -headR, headR, headR * 2);
      ctx.restore();
    }

    if (lw > 0) {
      ctx.strokeStyle = outlineCol;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.arc(0, 0, headR, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Hair cap
    if (!isSil) {
      drawHair(ctx, hairColor, variant, outfit, headR, lw * 0.75);
    }

    drawCleanEyesAndMouth(
      ctx,
      eyeStyle,
      eyeColor,
      emotion,
      isSpeaking,
      facing,
      t,
      headR,
      isSil
    );
    ctx.restore();
  }

  // Optional clean character name badge
  if (nameBadge && nameBadge.trim()) {
    ctx.font = '700 18px "Plus Jakarta Sans", sans-serif';
    const tw = ctx.measureText(nameBadge).width + 24;
    rr(ctx, -tw * 0.5, 134 - breath, tw, 30, 15);
    ctx.fillStyle = 'rgba(12, 14, 22, 0.85)';
    ctx.fill();
    ctx.strokeStyle = colorOutfit;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(nameBadge, 0, 149 - breath);
  }

  ctx.restore();
}
