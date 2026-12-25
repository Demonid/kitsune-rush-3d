import * as THREE from 'three';

export type FaceExpression = 'happy' | 'determined' | 'hurt' | 'blink';

export interface FoxGirlTextureSet {
  faces: Record<FaceExpression, THREE.CanvasTexture>;
  sweater: THREE.CanvasTexture;
  sweaterPlain: THREE.CanvasTexture;
  plaid: THREE.CanvasTexture;
  lace: THREE.CanvasTexture;
  hair: THREE.CanvasTexture;
  earInner: THREE.CanvasTexture;
  stocking: THREE.CanvasTexture;
  sneakerUpper: THREE.CanvasTexture;
  shadowRing: THREE.CanvasTexture;
  shadowGrounded: THREE.CanvasTexture;
  spinRibbon: THREE.CanvasTexture;
  foxfireRibbon: THREE.CanvasTexture;
  feverAura: THREE.CanvasTexture;
  shieldOrb: THREE.CanvasTexture;
  toonGradient: THREE.DataTexture;
  dispose: () => void;
}

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not acquire 2D canvas context for Kira textures');
  }
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  opts: { srgb?: boolean; repeatX?: number; repeatY?: number; wrap?: THREE.Wrapping } = {},
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 8;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  if (opts.srgb !== false) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  if (opts.wrap) {
    tex.wrapS = opts.wrap;
    tex.wrapT = opts.wrap;
  }
  if (opts.repeatX !== undefined || opts.repeatY !== undefined) {
    tex.repeat.set(opts.repeatX ?? 1, opts.repeatY ?? 1);
  }
  tex.needsUpdate = true;
  return tex;
}

/**
 * Smooth 8-step warm cel ramp (kept for compatibility with any toon helpers).
 */
function createToonGradient(): THREE.DataTexture {
  const data = new Uint8Array([
    168, 162, 164, 255,
    188, 182, 182, 255,
    206, 200, 198, 255,
    222, 218, 216, 255,
    236, 232, 230, 255,
    246, 243, 241, 255,
    252, 250, 248, 255,
    255, 255, 255, 255,
  ]);
  const tex = new THREE.DataTexture(data, 8, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Ultra-clean 1024x1024 painted anime face canvas.
 * Mapped onto the curved front hemisphere of Kira's sculpted head so
 * center (512, 512) aligns cleanly with the nose bridge.
 */
function createFaceTexture(expr: FaceExpression): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(1024, 1024);
  const w = canvas.width;
  const h = canvas.height;

  // Warm porcelain-peach skin base tuned so sunlight + ACES tone mapping never blows out
  const skinGrad = ctx.createRadialGradient(w * 0.5, h * 0.44, 90, w * 0.5, h * 0.52, w * 0.58);
  skinGrad.addColorStop(0, '#fbe6d8');
  skinGrad.addColorStop(0.54, '#f4cfb9');
  skinGrad.addColorStop(0.86, '#e8baa3');
  skinGrad.addColorStop(1, '#dda790');
  ctx.fillStyle = skinGrad;
  ctx.fillRect(0, 0, w, h);

  // Soft warm rose-peach forehead tint
  const foreheadTint = ctx.createLinearGradient(0, 0, 0, 310);
  foreheadTint.addColorStop(0, 'rgba(156, 86, 78, 0.28)');
  foreheadTint.addColorStop(0.55, 'rgba(196, 120, 110, 0.10)');
  foreheadTint.addColorStop(1, 'rgba(196, 120, 110, 0)');
  ctx.fillStyle = foreheadTint;
  ctx.fillRect(0, 0, w, 310);

  // Richer rosy anime cheek blush + dainty blush dashes
  const drawBlush = (cx: number, cy: number, intensity: number) => {
    const blush = ctx.createRadialGradient(cx, cy, 10, cx, cy, 116);
    blush.addColorStop(0, `rgba(232, 92, 108, ${intensity})`);
    blush.addColorStop(0.56, `rgba(238, 124, 128, ${intensity * 0.48})`);
    blush.addColorStop(1, 'rgba(238, 124, 128, 0)');
    ctx.fillStyle = blush;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 116, 66, 0, 0, Math.PI * 2);
    ctx.fill();

    // Crisp delicate blush hatches
    ctx.strokeStyle = `rgba(210, 74, 92, ${intensity * 0.68})`;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(cx + i * 28 - 9, cy + 12);
      ctx.lineTo(cx + i * 28 + 7, cy - 10);
      ctx.stroke();
    }
  };
  const blushAmt = expr === 'hurt' ? 0.68 : expr === 'blink' ? 0.56 : 0.5;
  drawBlush(282, 650, blushAmt);
  drawBlush(742, 650, blushAmt);

  // Jewel-like amber-to-crimson sunset gradient anime eye
  const drawOpenEye = (side: -1 | 1, narrowed: boolean) => {
    const cx = 512 + side * 166;
    const cy = 532;
    const eyeRx = 114;
    const eyeRy = narrowed ? 92 : 122;

    ctx.save();
    ctx.translate(cx, cy);

    // Delicate rosy-peach upper eyelid halo
    const lidGrad = ctx.createRadialGradient(0, -eyeRy * 0.55, 18, 0, -eyeRy * 0.35, eyeRx * 1.4);
    lidGrad.addColorStop(0, 'rgba(218, 128, 128, 0.30)');
    lidGrad.addColorStop(1, 'rgba(218, 128, 128, 0)');
    ctx.fillStyle = lidGrad;
    ctx.beginPath();
    ctx.ellipse(0, -24, eyeRx * 1.24, eyeRy * 0.86, 0, 0, Math.PI * 2);
    ctx.fill();

    // Sclera clip path (soft rounded almond shape matching adorable reference eyes)
    ctx.save();
    ctx.beginPath();
    if (narrowed) {
      ctx.moveTo(-eyeRx * 0.96 * side, -eyeRy * 0.22);
      ctx.quadraticCurveTo(0, -eyeRy * 0.92, eyeRx * 0.98 * side, -eyeRy * 0.56);
      ctx.quadraticCurveTo(eyeRx * 0.92 * side, eyeRy * 0.56, 0, eyeRy * 0.86);
      ctx.quadraticCurveTo(-eyeRx * 0.90 * side, eyeRy * 0.68, -eyeRx * 0.96 * side, -eyeRy * 0.22);
    } else {
      ctx.moveTo(-eyeRx * 0.96 * side, -eyeRy * 0.24);
      ctx.quadraticCurveTo(0, -eyeRy * 1.12, eyeRx * 0.98 * side, -eyeRy * 0.44);
      ctx.quadraticCurveTo(eyeRx * 0.96 * side, eyeRy * 0.72, 0, eyeRy * 0.94);
      ctx.quadraticCurveTo(-eyeRx * 0.94 * side, eyeRy * 0.72, -eyeRx * 0.96 * side, -eyeRy * 0.24);
    }
    ctx.closePath();
    ctx.fillStyle = '#fffbf8';
    ctx.fill();
    ctx.clip();

    // Soft cool-lavender shadow under top eyelashes
    const scleraShade = ctx.createLinearGradient(0, -eyeRy, 0, -eyeRy * 0.15);
    scleraShade.addColorStop(0, 'rgba(148, 108, 124, 0.30)');
    scleraShade.addColorStop(1, 'rgba(148, 108, 124, 0)');
    ctx.fillStyle = scleraShade;
    ctx.fillRect(-eyeRx - 20, -eyeRy - 20, eyeRx * 2 + 40, eyeRy * 1.1);

    // Large jewel-like deep sunset iris (high-contrast amber-crimson so it POPS!)
    const irisRx = 78;
    const irisRy = narrowed ? 82 : 96;
    const irisY = 6;

    const irisGrad = ctx.createLinearGradient(0, irisY - irisRy, 0, irisY + irisRy);
    irisGrad.addColorStop(0, '#1f040d');
    irisGrad.addColorStop(0.22, '#6b0c22');
    irisGrad.addColorStop(0.48, '#cb3022');
    irisGrad.addColorStop(0.76, '#ee8824');
    irisGrad.addColorStop(1, '#ffde6b');
    ctx.fillStyle = irisGrad;
    ctx.beginPath();
    ctx.ellipse(0, irisY, irisRx, irisRy, 0, 0, Math.PI * 2);
    ctx.fill();

    // Rich golden inner glow from lower iris
    const glowGrad = ctx.createRadialGradient(0, irisY + irisRy * 0.42, 6, 0, irisY + irisRy * 0.42, irisRx * 0.92);
    glowGrad.addColorStop(0, 'rgba(255, 228, 122, 0.96)');
    glowGrad.addColorStop(0.48, 'rgba(255, 162, 58, 0.62)');
    glowGrad.addColorStop(1, 'rgba(240, 110, 32, 0)');
    ctx.fillStyle = glowGrad;
    ctx.beginPath();
    ctx.ellipse(0, irisY + irisRy * 0.36, irisRx * 0.92, irisRy * 0.56, 0, 0, Math.PI * 2);
    ctx.fill();

    // Delicate luminous radial iris facets
    ctx.strokeStyle = 'rgba(255, 212, 126, 0.42)';
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    for (let a = 0; a < 14; a++) {
      const ang = (a / 14) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * 32, irisY + Math.sin(ang) * 38);
      ctx.lineTo(Math.cos(ang) * 68, irisY + Math.sin(ang) * 80);
      ctx.stroke();
    }

    // Crisp deep-plum outer ring around iris
    ctx.strokeStyle = '#240711';
    ctx.lineWidth = 10.5;
    ctx.beginPath();
    ctx.ellipse(0, irisY, irisRx - 2, irisRy - 2, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Deep velvet vertical jewel pupil
    const pupilGrad = ctx.createLinearGradient(0, irisY - 40, 0, irisY + 40);
    pupilGrad.addColorStop(0, '#100309');
    pupilGrad.addColorStop(0.68, '#260613');
    pupilGrad.addColorStop(1, '#581226');
    ctx.fillStyle = pupilGrad;
    ctx.beginPath();
    ctx.ellipse(0, irisY - 4, 26, 40, 0, 0, Math.PI * 2);
    ctx.fill();

    // Warm golden diamond reflection inside lower pupil
    ctx.fillStyle = 'rgba(255, 232, 148, 0.88)';
    ctx.beginPath();
    ctx.moveTo(0, irisY + 12);
    ctx.lineTo(11, irisY + 24);
    ctx.lineTo(0, irisY + 35);
    ctx.lineTo(-11, irisY + 24);
    ctx.closePath();
    ctx.fill();

    // Deep velvet shadow cast across upper iris
    const topShade = ctx.createLinearGradient(0, irisY - irisRy, 0, irisY - 8);
    topShade.addColorStop(0, 'rgba(38, 10, 22, 0.62)');
    topShade.addColorStop(0.55, 'rgba(64, 14, 28, 0.28)');
    topShade.addColorStop(1, 'rgba(64, 14, 28, 0)');
    ctx.fillStyle = topShade;
    ctx.beginPath();
    ctx.ellipse(0, irisY - irisRy * 0.52, irisRx * 1.12, irisRy * 0.66, 0, 0, Math.PI * 2);
    ctx.fill();

    // Extra luminous golden crescent reflection along lower iris rim (jewel refraction!)
    const crescentGrad = ctx.createRadialGradient(0, irisY + irisRy * 0.56, 4, 0, irisY + irisRy * 0.42, irisRx * 0.78);
    crescentGrad.addColorStop(0, 'rgba(255, 250, 198, 0.98)');
    crescentGrad.addColorStop(0.55, 'rgba(255, 196, 86, 0.58)');
    crescentGrad.addColorStop(1, 'rgba(255, 146, 52, 0)');
    ctx.fillStyle = crescentGrad;
    ctx.beginPath();
    ctx.ellipse(0, irisY + irisRy * 0.48, irisRx * 0.68, irisRy * 0.30, 0, 0, Math.PI * 2);
    ctx.fill();

    // Soft outer luminous halo behind primary catchlight for extra crisp jewel sparkle
    const catchGlow = ctx.createRadialGradient(-28, irisY - 34, 8, -28, irisY - 34, 44);
    catchGlow.addColorStop(0, 'rgba(255, 255, 246, 0.65)');
    catchGlow.addColorStop(0.55, 'rgba(255, 232, 182, 0.22)');
    catchGlow.addColorStop(1, 'rgba(255, 232, 182, 0)');
    ctx.fillStyle = catchGlow;
    ctx.beginPath();
    ctx.arc(-28, irisY - 34, 44, 0, Math.PI * 2);
    ctx.fill();

    // Dual crisp white catchlights (consistent top-left studio key light!)
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(-28, irisY - 34, 24, 28, -0.34, 0, Math.PI * 2);
    ctx.fill();

    // Secondary crisp lower-right specular dot
    ctx.beginPath();
    ctx.arc(31, irisY + 34, 12.5, 0, Math.PI * 2);
    ctx.fill();

    // Crisp 4-point jewel star glint on upper-right iris
    const drawStarGlint = (sx: number, sy: number, outer: number, inner: number, color: string) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const ang = (i * Math.PI) / 4;
        const rad = i % 2 === 0 ? outer : inner;
        const px = sx + Math.cos(ang) * rad;
        const py = sy + Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    };
    drawStarGlint(28, irisY - 39, 13.5, 3.6, 'rgba(255, 252, 238, 0.98)');
    // Delicate lower-left jewel pinpoint
    drawStarGlint(-38, irisY + 26, 8.5, 2.5, 'rgba(255, 244, 194, 0.92)');

    // Crisp subtle warm-white lower iris rim arc
    ctx.strokeStyle = 'rgba(255, 248, 206, 0.78)';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.ellipse(0, irisY + 6, irisRx * 0.74, irisRy * 0.76, 0, 0.28 * Math.PI, 0.72 * Math.PI);
    ctx.stroke();

    ctx.restore(); // end sclera clip

    // Crisp deep-espresso upper eyelash (bold, clean, adorable wing)
    ctx.fillStyle = '#170a0f';
    ctx.beginPath();
    if (narrowed) {
      ctx.moveTo(-eyeRx * 1.00 * side, -eyeRy * 0.28);
      ctx.quadraticCurveTo(0, -eyeRy * 1.08, eyeRx * 1.06 * side, -eyeRy * 0.66);
      ctx.quadraticCurveTo(eyeRx * 1.26 * side, -eyeRy * 0.80, eyeRx * 1.32 * side, -eyeRy * 0.88);
      ctx.quadraticCurveTo(eyeRx * 1.14 * side, -eyeRy * 0.42, eyeRx * 0.98 * side, -eyeRy * 0.18);
      ctx.quadraticCurveTo(0, -eyeRy * 0.62, -eyeRx * 0.94 * side, -eyeRy * 0.10);
    } else {
      ctx.moveTo(-eyeRx * 1.00 * side, -eyeRy * 0.24);
      ctx.quadraticCurveTo(0, -eyeRy * 1.28, eyeRx * 1.06 * side, -eyeRy * 0.56);
      ctx.quadraticCurveTo(eyeRx * 1.24 * side, -eyeRy * 0.70, eyeRx * 1.34 * side, -eyeRy * 0.80);
      ctx.quadraticCurveTo(eyeRx * 1.18 * side, -eyeRy * 0.38, eyeRx * 1.00 * side, -eyeRy * 0.24);
      ctx.quadraticCurveTo(eyeRx * 1.16 * side, -eyeRy * 0.24, eyeRx * 1.20 * side, -eyeRy * 0.30);
      ctx.quadraticCurveTo(eyeRx * 1.06 * side, -eyeRy * 0.08, eyeRx * 0.94 * side, -eyeRy * 0.12);
      ctx.quadraticCurveTo(0, -eyeRy * 0.82, -eyeRx * 0.94 * side, -eyeRy * 0.06);
    }
    ctx.closePath();
    ctx.fill();

    // Crisp dark lower lash line
    ctx.strokeStyle = 'rgba(32, 14, 20, 0.92)';
    ctx.lineWidth = 9.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-eyeRx * 0.46 * side, eyeRy * 0.82);
    ctx.quadraticCurveTo(0, eyeRy * 0.97, eyeRx * 0.68 * side, eyeRy * 0.68);
    ctx.stroke();

    // Soft double-eyelid crease line
    ctx.strokeStyle = 'rgba(116, 54, 54, 0.65)';
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(-eyeRx * 0.48 * side, -eyeRy * 0.98);
    ctx.quadraticCurveTo(0, -eyeRy * 1.26, eyeRx * 0.52 * side, -eyeRy * 1.04);
    ctx.stroke();

    ctx.restore();
  };

  if (expr === 'happy') {
    drawOpenEye(-1, false);
    drawOpenEye(1, false);
  } else if (expr === 'determined') {
    drawOpenEye(-1, true);
    drawOpenEye(1, true);
  } else if (expr === 'blink') {
    for (const side of [-1, 1] as const) {
      const cx = 512 + side * 166;
      const cy = 556;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.strokeStyle = '#2d1a20';
      ctx.lineWidth = 18;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-94 * side, -8);
      ctx.quadraticCurveTo(0, 50, 96 * side, -12);
      ctx.stroke();

      // Delicate lash flick
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.moveTo(76 * side, -2);
      ctx.quadraticCurveTo(106 * side, -20, 118 * side, -34);
      ctx.stroke();
      ctx.restore();
    }
  } else {
    // hurt: expressive adorable > < anime squeeze eyes
    for (const side of [-1, 1] as const) {
      const cx = 512 + side * 166;
      const cy = 544;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.strokeStyle = '#2d1a20';
      ctx.lineWidth = 18;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(86 * side, -56);
      ctx.quadraticCurveTo(10 * side, -16, -54 * side, 0);
      ctx.quadraticCurveTo(10 * side, 16, 86 * side, 54);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Crisp expressive dark cocoa-espresso eyebrows
  ctx.strokeStyle = '#4c2826';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  for (const side of [-1, 1] as const) {
    const cx = 512 + side * 166;
    ctx.beginPath();
    if (expr === 'determined') {
      ctx.moveTo(cx - 82 * side, 392);
      ctx.quadraticCurveTo(cx, 366, cx + 74 * side, 344);
    } else if (expr === 'hurt') {
      ctx.moveTo(cx - 72 * side, 358);
      ctx.quadraticCurveTo(cx, 378, cx + 74 * side, 412);
    } else if (expr === 'blink') {
      ctx.moveTo(cx - 72 * side, 412);
      ctx.quadraticCurveTo(cx, 386, cx + 72 * side, 412);
    } else {
      ctx.moveTo(cx - 76 * side, 386);
      ctx.quadraticCurveTo(cx, 352, cx + 76 * side, 380);
    }
    ctx.stroke();
  }

  // Tiny cute nose dot + soft highlight
  ctx.fillStyle = '#b46e62';
  ctx.beginPath();
  ctx.arc(512, 650, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 250, 244, 0.78)';
  ctx.beginPath();
  ctx.arc(510, 636, 9, 0, Math.PI * 2);
  ctx.fill();

  // Charming crisp mouth matching each state
  ctx.strokeStyle = '#4e1d22';
  ctx.lineWidth = 10.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (expr === 'happy') {
    // Sweet warm fox-girl smile
    ctx.beginPath();
    ctx.moveTo(466, 736);
    ctx.quadraticCurveTo(512, 774, 558, 736);
    ctx.stroke();
    ctx.fillStyle = 'rgba(238, 128, 132, 0.28)';
    ctx.beginPath();
    ctx.ellipse(512, 768, 28, 10, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (expr === 'determined') {
    // Confident playful smirk
    ctx.beginPath();
    ctx.moveTo(462, 746);
    ctx.quadraticCurveTo(518, 762, 566, 724);
    ctx.stroke();
  } else if (expr === 'blink') {
    // Adorable fox :3 smile
    ctx.beginPath();
    ctx.moveTo(476, 736);
    ctx.quadraticCurveTo(494, 756, 512, 740);
    ctx.quadraticCurveTo(530, 756, 548, 736);
    ctx.stroke();
  } else {
    // Hurt cute wavy O mouth
    ctx.fillStyle = '#c85864';
    ctx.strokeStyle = '#5f252d';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.ellipse(512, 748, 32, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ef9398';
    ctx.beginPath();
    ctx.ellipse(512, 760, 18, 9, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  return finalizeTexture(canvas);
}

/**
 * Rich off-shoulder peach ribbed cropped sweater texture (#f4a261).
 */
function createSweaterTexture(withLaceUp: boolean): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 256);
  const w = canvas.width;
  const h = canvas.height;

  const baseGrad = ctx.createLinearGradient(0, 0, 0, h);
  baseGrad.addColorStop(0, '#ffcb98');
  baseGrad.addColorStop(0.5, '#f4a261');
  baseGrad.addColorStop(1, '#dd7e3c');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, w, h);

  // Plush vertical ribbed knit channels
  const ribs = 40;
  const ribW = w / ribs;
  for (let i = 0; i < ribs; i++) {
    const x = i * ribW;
    ctx.fillStyle = 'rgba(176, 86, 36, 0.24)';
    ctx.fillRect(x, 0, ribW * 0.34, h);
    ctx.fillStyle = 'rgba(255, 232, 200, 0.34)';
    ctx.fillRect(x + ribW * 0.38, 0, ribW * 0.28, h);

    ctx.strokeStyle = 'rgba(190, 96, 42, 0.14)';
    ctx.lineWidth = 1.4;
    for (let y = 0; y < h; y += 12) {
      ctx.beginPath();
      ctx.moveTo(x + ribW * 0.2, y);
      ctx.lineTo(x + ribW * 0.5, y + 6);
      ctx.lineTo(x + ribW * 0.8, y);
      ctx.stroke();
    }
  }

  // Soft folded off-shoulder top cuff band
  ctx.fillStyle = 'rgba(255, 224, 184, 0.38)';
  ctx.fillRect(0, 0, w, 30);
  ctx.strokeStyle = 'rgba(166, 78, 30, 0.42)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, 30);
  ctx.lineTo(w, 30);
  ctx.stroke();

  // Dark espresso-charcoal underbust hem trim (#241c20)
  ctx.fillStyle = '#241c20';
  ctx.fillRect(0, h - 26, w, 26);
  ctx.fillStyle = 'rgba(255, 230, 210, 0.10)';
  ctx.fillRect(0, h - 22, w, 3.5);

  if (withLaceUp) {
    const cx = w * 0.5;
    ctx.fillStyle = 'rgba(42, 22, 24, 0.16)';
    ctx.fillRect(cx - 26, 28, 52, h - 48);

    ctx.fillStyle = '#2b1e23';
    ctx.fillRect(cx - 30, 30, 7, h - 50);
    ctx.fillRect(cx + 23, 30, 7, h - 50);

    const eyeletsY = [46, 78, 110, 142, 174, 204];
    ctx.strokeStyle = '#24171d';
    ctx.lineWidth = 4.6;
    ctx.lineCap = 'round';
    for (let i = 0; i < eyeletsY.length - 1; i++) {
      const y1 = eyeletsY[i];
      const y2 = eyeletsY[i + 1];
      ctx.beginPath();
      ctx.moveTo(cx - 23, y1);
      ctx.lineTo(cx + 23, y2);
      ctx.moveTo(cx + 23, y1);
      ctx.lineTo(cx - 23, y2);
      ctx.stroke();
    }

    for (const y of eyeletsY) {
      for (const sx of [-26.5, 26.5]) {
        ctx.fillStyle = '#ebe0e4';
        ctx.beginPath();
        ctx.arc(cx + sx, y, 4.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1d1216';
        ctx.beginPath();
        ctx.arc(cx + sx, y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Dainty lace bow at bottom
    const bowY = 206;
    ctx.strokeStyle = '#24171d';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(cx, bowY);
    ctx.quadraticCurveTo(cx - 24, bowY - 12, cx - 16, bowY + 8);
    ctx.quadraticCurveTo(cx - 9, bowY + 12, cx, bowY);
    ctx.quadraticCurveTo(cx + 24, bowY - 12, cx + 16, bowY + 8);
    ctx.quadraticCurveTo(cx + 9, bowY + 12, cx, bowY);
    ctx.stroke();
  }

  return finalizeTexture(canvas, {
    wrap: withLaceUp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping,
  });
}

/**
 * Crisp dark forest-green tartan plaid skirt texture (#2b3830).
 */
function createPlaidTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  const w = canvas.width;
  const h = canvas.height;

  ctx.fillStyle = '#283930';
  ctx.fillRect(0, 0, w, h);

  const step = 128;
  for (let i = 0; i < w; i += step) {
    ctx.fillStyle = 'rgba(16, 26, 22, 0.48)';
    ctx.fillRect(i, 0, step * 0.42, h);
    ctx.fillStyle = 'rgba(72, 102, 84, 0.36)';
    ctx.fillRect(i + step * 0.42, 0, step * 0.25, h);
  }
  for (let j = 0; j < h; j += step) {
    ctx.fillStyle = 'rgba(16, 26, 22, 0.42)';
    ctx.fillRect(0, j, w, step * 0.42);
    ctx.fillStyle = 'rgba(72, 102, 84, 0.32)';
    ctx.fillRect(0, j + step * 0.42, w, step * 0.25);
  }

  for (let i = 0; i < w; i += step) {
    // Rich crimson double pinstripes
    ctx.fillStyle = 'rgba(196, 62, 74, 0.90)';
    ctx.fillRect(i + 19, 0, 6.5, h);
    ctx.fillRect(i + 30, 0, 3, h);
    ctx.fillRect(0, i + 19, w, 6.5);
    ctx.fillRect(0, i + 30, w, 3);

    // Warm cream accent lines
    ctx.fillStyle = 'rgba(246, 232, 220, 0.88)';
    ctx.fillRect(i + 88, 0, 3.8, h);
    ctx.fillRect(0, i + 88, w, 3.8);

    // Soft sage secondary thread
    ctx.fillStyle = 'rgba(128, 152, 130, 0.42)';
    ctx.fillRect(i + 98, 0, 2.2, h);
    ctx.fillRect(0, i + 98, w, 2.2);
  }

  // Soft vertical pleat crease depth
  const pleats = 16;
  const pw = w / pleats;
  for (let p = 0; p < pleats; p++) {
    const px = p * pw;
    const g = ctx.createLinearGradient(px, 0, px + pw, 0);
    g.addColorStop(0, 'rgba(0, 0, 0, 0.26)');
    g.addColorStop(0.3, 'rgba(255, 255, 255, 0.08)');
    g.addColorStop(0.82, 'rgba(0, 0, 0, 0.04)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0.28)');
    ctx.fillStyle = g;
    ctx.fillRect(px, 0, pw, h);
  }

  const waistGrad = ctx.createLinearGradient(0, 0, 0, 82);
  waistGrad.addColorStop(0, 'rgba(10, 14, 12, 0.48)');
  waistGrad.addColorStop(1, 'rgba(10, 14, 12, 0)');
  ctx.fillStyle = waistGrad;
  ctx.fillRect(0, 0, w, 82);

  return finalizeTexture(canvas, { wrap: THREE.RepeatWrapping, repeatX: 2, repeatY: 1 });
}

/**
 * Clean white scalloped lace petticoat trim with eyelets.
 */
function createLaceTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 128);
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const scallops = 12;
  const sw = w / scallops;

  ctx.fillStyle = '#fdf7f3';
  ctx.fillRect(0, 0, w, 58);

  for (let i = 0; i < scallops; i++) {
    const cx = (i + 0.5) * sw;
    ctx.beginPath();
    ctx.arc(cx, 58, sw * 0.52, 0, Math.PI, false);
    ctx.fill();
  }

  ctx.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < scallops; i++) {
    const cx = (i + 0.5) * sw;
    ctx.beginPath();
    ctx.arc(cx, 56, 7.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx - 11, 34, 3.8, 0, Math.PI * 2);
    ctx.arc(cx + 11, 34, 3.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';

  ctx.strokeStyle = 'rgba(226, 190, 198, 0.72)';
  ctx.lineWidth = 3;
  for (let i = 0; i < scallops; i++) {
    const cx = (i + 0.5) * sw;
    ctx.beginPath();
    ctx.arc(cx, 58, sw * 0.49, 0.1, Math.PI - 0.1, false);
    ctx.stroke();
  }

  return finalizeTexture(canvas, { wrap: THREE.RepeatWrapping, repeatX: 3, repeatY: 1 });
}

/**
 * Silky 512x512 rose-brown / cocoa-mauve anime hair with luminous angel-ring sheen.
 */
function createHairTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  const w = canvas.width;
  const h = canvas.height;

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#9d6b66');
  grad.addColorStop(0.24, '#bf8f88');
  grad.addColorStop(0.56, '#cfa098');
  grad.addColorStop(0.84, '#b37e77');
  grad.addColorStop(1, '#986661');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Fine silky strand highlights & soft warm lowlights
  for (let x = 0; x < w; x += 6) {
    const alpha = 0.06 + ((x * 13) % 7) * 0.012;
    ctx.strokeStyle =
      (x / 6) % 2 === 0 ? `rgba(255, 232, 224, ${alpha * 1.3})` : `rgba(110, 62, 62, ${alpha * 1.1})`;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + Math.sin(x * 0.06) * 8, h);
    ctx.stroke();
  }

  // Luminous soft anime angel-ring sheen band
  ctx.fillStyle = 'rgba(255, 238, 228, 0.36)';
  ctx.beginPath();
  ctx.moveTo(0, 148);
  for (let x = 0; x <= w; x += 32) {
    ctx.lineTo(x, 142 + Math.sin((x / w) * Math.PI * 4) * 10);
  }
  for (let x = w; x >= 0; x -= 32) {
    ctx.lineTo(x, 184 + Math.sin((x / w) * Math.PI * 4) * 10);
  }
  ctx.closePath();
  ctx.fill();

  return finalizeTexture(canvas, { wrap: THREE.RepeatWrapping });
}

/**
 * Velvety cream-pink inner fox ear fluff texture.
 */
function createEarInnerTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  const w = canvas.width;
  const h = canvas.height;

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#443036');
  grad.addColorStop(0.28, '#dda0a8');
  grad.addColorStop(0.60, '#f5dde0');
  grad.addColorStop(1, '#fcf2ec');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(255, 250, 244, 0.65)';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (let i = 0; i < 16; i++) {
    const x = 36 + (i / 15) * (w - 72);
    const yBase = h - 18 - Math.abs(i - 7.5) * 6;
    ctx.beginPath();
    ctx.moveTo(x, yBase);
    ctx.quadraticCurveTo(w * 0.5, yBase - 46, w * 0.5 + (x - w * 0.5) * 0.44, yBase - 80);
    ctx.stroke();
  }

  return finalizeTexture(canvas);
}

/**
 * Smooth dark charcoal thigh-high stocking with twin crisp cream stripes & top lace.
 */
function createStockingTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  const w = canvas.width;
  const h = canvas.height;

  const g = ctx.createLinearGradient(0, 0, w, 0);
  g.addColorStop(0, '#1d181e');
  g.addColorStop(0.36, '#39303b');
  g.addColorStop(0.64, '#272229');
  g.addColorStop(1, '#1b161c');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // White lace frill along top edge
  ctx.fillStyle = '#f8f0eb';
  ctx.fillRect(0, 0, w, 24);
  ctx.fillStyle = '#edd2d6';
  for (let x = 0; x < w; x += 32) {
    ctx.beginPath();
    ctx.arc(x + 16, 24, 16, 0, Math.PI, false);
    ctx.fill();
  }

  // Twin crisp cream horizontal stripes
  ctx.fillStyle = '#f6eae0';
  ctx.fillRect(0, 68, w, 24);
  ctx.fillRect(0, 112, w, 24);

  const shade = ctx.createLinearGradient(0, 0, w, 0);
  shade.addColorStop(0, 'rgba(0,0,0,0.22)');
  shade.addColorStop(0.4, 'rgba(255,255,255,0.10)');
  shade.addColorStop(1, 'rgba(0,0,0,0.26)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, w, h);

  return finalizeTexture(canvas, { wrap: THREE.RepeatWrapping });
}

/**
 * Chunky pink-and-black high-top sneaker upper texture.
 */
function createSneakerUpperTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  const w = canvas.width;
  const h = canvas.height;

  ctx.fillStyle = '#261e25';
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#ea829a';
  ctx.fillRect(0, 0, w, 58);

  ctx.strokeStyle = '#f29eb2';
  ctx.lineWidth = 4;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.moveTo(0, 66);
  ctx.lineTo(w, 66);
  ctx.moveTo(20, h - 22);
  ctx.lineTo(w - 20, h - 22);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = 'rgba(240, 140, 166, 0.26)';
  ctx.beginPath();
  ctx.moveTo(40, h);
  ctx.lineTo(120, 88);
  ctx.lineTo(170, 88);
  ctx.lineTo(110, h);
  ctx.closePath();
  ctx.fill();

  return finalizeTexture(canvas);
}

/**
 * Crash-4-style high-visibility glowing yellow/peach airborne landing ring.
 */
function createShadowRingTexture(grounded: boolean): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  const cx = 128;
  const cy = 128;
  ctx.clearRect(0, 0, 256, 256);

  if (grounded) {
    const g = ctx.createRadialGradient(cx, cy, 12, cx, cy, 108);
    g.addColorStop(0, 'rgba(32, 18, 22, 0.56)');
    g.addColorStop(0.65, 'rgba(38, 22, 26, 0.28)');
    g.addColorStop(1, 'rgba(38, 22, 26, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, 110, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const core = ctx.createRadialGradient(cx, cy, 8, cx, cy, 98);
    core.addColorStop(0, 'rgba(26, 12, 16, 0.62)');
    core.addColorStop(0.68, 'rgba(30, 14, 18, 0.32)');
    core.addColorStop(1, 'rgba(30, 14, 18, 0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(cx, cy, 98, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 224, 116, 0.96)';
    ctx.lineWidth = 14;
    ctx.shadowColor = '#ffaa44';
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.arc(cx, cy, 96, 0, Math.PI * 2);
    ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255, 250, 222, 0.92)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx, cy, 96, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 178, 102, 0.72)';
    ctx.lineWidth = 4;
    ctx.setLineDash([14, 14]);
    ctx.beginPath();
    ctx.arc(cx, cy, 66, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  return finalizeTexture(canvas);
}

/**
 * Swirling peach/gold/cream ribbon trail texture for spin attack & tail glide (bloom-friendly!).
 */
function createSpinRibbonTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 256);
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const bands = [
    { y: 54, thickness: 48, color: 'rgba(255, 248, 224, 0.95)' },
    { y: 120, thickness: 68, color: 'rgba(255, 192, 108, 0.90)' },
    { y: 188, thickness: 46, color: 'rgba(250, 140, 104, 0.78)' },
  ];

  for (const band of bands) {
    const grad = ctx.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0)');
    grad.addColorStop(0.24, band.color);
    grad.addColorStop(0.72, band.color);
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;

    ctx.beginPath();
    ctx.moveTo(0, band.y);
    ctx.quadraticCurveTo(w * 0.5, band.y - band.thickness * 0.58, w, band.y);
    ctx.quadraticCurveTo(w * 0.5, band.y + band.thickness * 0.58, 0, band.y);
    ctx.closePath();
    ctx.fill();
  }

  return finalizeTexture(canvas, { wrap: THREE.RepeatWrapping });
}

/**
 * Luminous peach-gold foxfire ribbon texture for Kira's dynamic world-space tail trail.
 * U runs 0 (oldest tail fade) -> 1 (bright fresh tail tip); V runs edge -> core -> edge.
 */
function createFoxfireRibbonTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 128);
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  // Outer warm peach-amber flame sheath
  const outerGrad = ctx.createLinearGradient(0, 0, 0, h);
  outerGrad.addColorStop(0, 'rgba(255, 118, 62, 0)');
  outerGrad.addColorStop(0.22, 'rgba(255, 152, 74, 0.58)');
  outerGrad.addColorStop(0.5, 'rgba(255, 240, 182, 1)');
  outerGrad.addColorStop(0.78, 'rgba(255, 152, 74, 0.58)');
  outerGrad.addColorStop(1, 'rgba(255, 118, 62, 0)');
  ctx.fillStyle = outerGrad;
  ctx.fillRect(0, 0, w, h);

  // Inner bright cream-gold ribbon core
  const coreGrad = ctx.createLinearGradient(0, h * 0.24, 0, h * 0.76);
  coreGrad.addColorStop(0, 'rgba(255, 252, 224, 0)');
  coreGrad.addColorStop(0.5, 'rgba(255, 255, 240, 0.95)');
  coreGrad.addColorStop(1, 'rgba(255, 252, 224, 0)');
  ctx.fillStyle = coreGrad;
  ctx.fillRect(0, h * 0.24, w, h * 0.52);

  // Delicate silky sparkle streaks along ribbon length
  ctx.strokeStyle = 'rgba(255, 250, 220, 0.65)';
  ctx.lineCap = 'round';
  for (let i = 0; i < 8; i++) {
    const sy = 26 + ((i * 37) % 76);
    const sx = ((i * 93) % 360) + 20;
    const len = 46 + (i % 3) * 28;
    ctx.lineWidth = 2.2 + (i % 2) * 1.4;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + len, sy + Math.sin(i * 1.9) * 5);
    ctx.stroke();
  }

  // Smooth fade-out mask toward tail end (x = 0) and crisp soft cap at tip (x = w)
  ctx.globalCompositeOperation = 'destination-in';
  const maskGrad = ctx.createLinearGradient(0, 0, w, 0);
  maskGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
  maskGrad.addColorStop(0.32, 'rgba(255, 255, 255, 0.58)');
  maskGrad.addColorStop(0.84, 'rgba(255, 255, 255, 1)');
  maskGrad.addColorStop(1, 'rgba(255, 255, 255, 0.35)');
  ctx.fillStyle = maskGrad;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'source-over';

  return finalizeTexture(canvas, { wrap: THREE.ClampToEdgeWrapping });
}

/**
 * Rising golden shimmer strands & sparkle motes for ¡Fiebre Kitsune! aura.
 */
function createFeverAuraTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  // Soft golden flame curtain strongest near bottom/middle, fading cleanly at top
  const baseGrad = ctx.createLinearGradient(0, h, 0, 0);
  baseGrad.addColorStop(0, 'rgba(255, 204, 92, 0.0)');
  baseGrad.addColorStop(0.18, 'rgba(255, 214, 112, 0.62)');
  baseGrad.addColorStop(0.55, 'rgba(255, 178, 86, 0.34)');
  baseGrad.addColorStop(1, 'rgba(255, 244, 180, 0.0)');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, w, h);

  // Vertical golden shimmer ribbons
  for (let i = 0; i < 10; i++) {
    const x = (i + 0.5) * (w / 10);
    const rg = ctx.createLinearGradient(x, h, x, 0);
    rg.addColorStop(0, 'rgba(255, 248, 200, 0)');
    rg.addColorStop(0.32, 'rgba(255, 246, 186, 0.85)');
    rg.addColorStop(0.76, 'rgba(255, 188, 92, 0.45)');
    rg.addColorStop(1, 'rgba(255, 248, 200, 0)');
    ctx.strokeStyle = rg;
    ctx.lineWidth = 4 + (i % 3) * 2.5;
    ctx.beginPath();
    ctx.moveTo(x, h);
    ctx.bezierCurveTo(
      x + Math.sin(i * 1.7) * 14,
      h * 0.66,
      x - Math.cos(i * 1.3) * 14,
      h * 0.34,
      x,
      0,
    );
    ctx.stroke();
  }

  // Crisp rising 4-point star sparkles
  ctx.fillStyle = 'rgba(255, 255, 232, 0.96)';
  for (let i = 0; i < 14; i++) {
    const sx = ((i * 53 + 17) % (w - 20)) + 10;
    const sy = ((i * 71 + 23) % (h - 40)) + 20;
    const r = 4.5 + (i % 3) * 2.2;
    ctx.beginPath();
    ctx.moveTo(sx, sy - r);
    ctx.lineTo(sx + r * 0.32, sy - r * 0.32);
    ctx.lineTo(sx + r, sy);
    ctx.lineTo(sx + r * 0.32, sy + r * 0.32);
    ctx.lineTo(sx, sy + r);
    ctx.lineTo(sx - r * 0.32, sy + r * 0.32);
    ctx.lineTo(sx - r, sy);
    ctx.lineTo(sx - r * 0.32, sy - r * 0.32);
    ctx.closePath();
    ctx.fill();
  }

  return finalizeTexture(canvas, { wrap: THREE.RepeatWrapping });
}

/**
 * Glowing kitsune-spirit diamond lattice aura texture for Spirit Shield.
 */
function createShieldOrbTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.clearRect(0, 0, 256, 256);

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, 'rgba(255, 244, 206, 0.52)');
  grad.addColorStop(0.5, 'rgba(255, 184, 124, 0.16)');
  grad.addColorStop(1, 'rgba(255, 232, 178, 0.44)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(255, 250, 228, 0.62)';
  ctx.lineWidth = 3;
  for (let i = -256; i < 512; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 256, 256);
    ctx.moveTo(i + 256, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
  }

  return finalizeTexture(canvas, { wrap: THREE.RepeatWrapping });
}

export function createFoxGirlTextures(): FoxGirlTextureSet {
  const faces: Record<FaceExpression, THREE.CanvasTexture> = {
    happy: createFaceTexture('happy'),
    determined: createFaceTexture('determined'),
    hurt: createFaceTexture('hurt'),
    blink: createFaceTexture('blink'),
  };
  const sweater = createSweaterTexture(true);
  const sweaterPlain = createSweaterTexture(false);
  const plaid = createPlaidTexture();
  const lace = createLaceTexture();
  const hair = createHairTexture();
  const earInner = createEarInnerTexture();
  const stocking = createStockingTexture();
  const sneakerUpper = createSneakerUpperTexture();
  const shadowRing = createShadowRingTexture(false);
  const shadowGrounded = createShadowRingTexture(true);
  const spinRibbon = createSpinRibbonTexture();
  const foxfireRibbon = createFoxfireRibbonTexture();
  const feverAura = createFeverAuraTexture();
  const shieldOrb = createShieldOrbTexture();
  const toonGradient = createToonGradient();

  const dispose = () => {
    Object.values(faces).forEach((t) => t.dispose());
    sweater.dispose();
    sweaterPlain.dispose();
    plaid.dispose();
    lace.dispose();
    hair.dispose();
    earInner.dispose();
    stocking.dispose();
    sneakerUpper.dispose();
    shadowRing.dispose();
    shadowGrounded.dispose();
    spinRibbon.dispose();
    foxfireRibbon.dispose();
    feverAura.dispose();
    shieldOrb.dispose();
    toonGradient.dispose();
  };

  return {
    faces,
    sweater,
    sweaterPlain,
    plaid,
    lace,
    hair,
    earInner,
    stocking,
    sneakerUpper,
    shadowRing,
    shadowGrounded,
    spinRibbon,
    foxfireRibbon,
    feverAura,
    shieldOrb,
    toonGradient,
    dispose,
  };
}
