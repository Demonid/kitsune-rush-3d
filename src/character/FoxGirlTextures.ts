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
  tex.anisotropy = 4;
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
 * 3-step stylized toon ramp texture so Three.js MeshToonMaterial gives crisp
 * warm anime shading without harsh flat black shadows.
 */
function createToonGradient(): THREE.DataTexture {
  // 4-step soft cel ramp (warm-ish mid, bright highlight)
  const data = new Uint8Array([
    158, 158, 158, 255,
    202, 202, 202, 255,
    238, 238, 238, 255,
    255, 255, 255, 255,
  ]);
  const tex = new THREE.DataTexture(data, 4, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Painted anime face canvas (512x512).
 * UV note: mapped onto the front hemisphere of Kira's sculpted head so center
 * of the canvas (x=256, y=268) aligns with the front nose bridge.
 */
function createFaceTexture(expr: FaceExpression): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  const w = canvas.width;
  const h = canvas.height;

  // Base warm peach skin (#fce4d6)
  const skinGrad = ctx.createRadialGradient(w * 0.5, h * 0.45, 40, w * 0.5, h * 0.52, w * 0.56);
  skinGrad.addColorStop(0, '#fff0e6');
  skinGrad.addColorStop(0.55, '#fce4d6');
  skinGrad.addColorStop(1, '#f3cbb8');
  ctx.fillStyle = skinGrad;
  ctx.fillRect(0, 0, w, h);

  // Subtle soft hair shadow along upper forehead
  const foreheadShadow = ctx.createLinearGradient(0, 0, 0, 178);
  foreheadShadow.addColorStop(0, 'rgba(130, 82, 78, 0.36)');
  foreheadShadow.addColorStop(0.6, 'rgba(166, 114, 108, 0.14)');
  foreheadShadow.addColorStop(1, 'rgba(166, 114, 108, 0)');
  ctx.fillStyle = foreheadShadow;
  ctx.fillRect(0, 0, w, 178);

  // Soft rosy anime cheek blush
  const drawBlush = (cx: number, cy: number, intensity: number) => {
    const blush = ctx.createRadialGradient(cx, cy, 4, cx, cy, 50);
    blush.addColorStop(0, `rgba(235, 115, 120, ${intensity})`);
    blush.addColorStop(0.65, `rgba(242, 145, 142, ${intensity * 0.42})`);
    blush.addColorStop(1, 'rgba(242, 145, 142, 0)');
    ctx.fillStyle = blush;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 52, 28, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cute delicate blush strokes
    ctx.strokeStyle = `rgba(220, 95, 105, ${intensity * 0.65})`;
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(cx + i * 13 - 4, cy + 5);
      ctx.lineTo(cx + i * 13 + 3, cy - 4);
      ctx.stroke();
    }
  };
  const blushAmt = expr === 'hurt' ? 0.56 : 0.4;
  drawBlush(148, 326, blushAmt);
  drawBlush(364, 326, blushAmt);

  // Helper to paint one expressive sunset-amber/crimson anime eye
  const drawOpenEye = (side: -1 | 1, narrowed: boolean) => {
    const cx = 256 + side * 86;
    const cy = 262;
    const eyeRx = 52;
    const eyeRy = narrowed ? 44 : 56;

    ctx.save();
    ctx.translate(cx, cy);

    // Subtle soft eyeshadow tint above eye
    const lidGrad = ctx.createRadialGradient(0, -eyeRy * 0.6, 10, 0, -eyeRy * 0.4, eyeRx * 1.4);
    lidGrad.addColorStop(0, 'rgba(196, 120, 118, 0.34)');
    lidGrad.addColorStop(1, 'rgba(196, 120, 118, 0)');
    ctx.fillStyle = lidGrad;
    ctx.beginPath();
    ctx.ellipse(0, -16, eyeRx * 1.25, eyeRy * 0.85, 0, 0, Math.PI * 2);
    ctx.fill();

    // Sclera (warm ivory white) with crisp almond-rounded clip path
    ctx.save();
    ctx.beginPath();
    if (narrowed) {
      ctx.moveTo(-eyeRx * side, -eyeRy * 0.25);
      ctx.quadraticCurveTo(0, -eyeRy * 0.92, eyeRx * side, -eyeRy * 0.55);
      ctx.quadraticCurveTo(eyeRx * 0.95 * side, eyeRy * 0.48, 0, eyeRy * 0.78);
      ctx.quadraticCurveTo(-eyeRx * 0.92 * side, eyeRy * 0.65, -eyeRx * side, -eyeRy * 0.25);
    } else {
      ctx.moveTo(-eyeRx * side, -eyeRy * 0.28);
      ctx.quadraticCurveTo(0, -eyeRy * 1.12, eyeRx * side, -eyeRy * 0.45);
      ctx.quadraticCurveTo(eyeRx * 0.98 * side, eyeRy * 0.68, 0, eyeRy * 0.92);
      ctx.quadraticCurveTo(-eyeRx * 0.96 * side, eyeRy * 0.68, -eyeRx * side, -eyeRy * 0.28);
    }
    ctx.closePath();
    ctx.fillStyle = '#fff9f5';
    ctx.fill();
    ctx.clip();

    // Top sclera shadow
    ctx.fillStyle = 'rgba(155, 118, 128, 0.25)';
    ctx.fillRect(-eyeRx - 10, -eyeRy - 10, eyeRx * 2 + 20, eyeRy * 0.65);

    // Iris: sunset crimson-to-golden-amber gradient matching reference sheet
    const irisRx = 33;
    const irisRy = narrowed ? 36 : 42;
    const irisY = 4;

    const irisGrad = ctx.createLinearGradient(0, irisY - irisRy, 0, irisY + irisRy);
    irisGrad.addColorStop(0, '#2d0c16');
    irisGrad.addColorStop(0.24, '#7d1c2b');
    irisGrad.addColorStop(0.52, '#d94e34');
    irisGrad.addColorStop(0.78, '#f4a640');
    irisGrad.addColorStop(1, '#ffe492');
    ctx.fillStyle = irisGrad;
    ctx.beginPath();
    ctx.ellipse(0, irisY, irisRx, irisRy, 0, 0, Math.PI * 2);
    ctx.fill();

    // Subtle dark iris rim
    ctx.strokeStyle = '#38121c';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.ellipse(0, irisY, irisRx - 1, irisRy - 1, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Radial glow crescent at bottom of iris
    const glowGrad = ctx.createRadialGradient(0, irisY + irisRy * 0.45, 2, 0, irisY + irisRy * 0.45, irisRx * 0.85);
    glowGrad.addColorStop(0, 'rgba(255, 240, 170, 0.92)');
    glowGrad.addColorStop(0.5, 'rgba(255, 190, 95, 0.45)');
    glowGrad.addColorStop(1, 'rgba(255, 160, 60, 0)');
    ctx.fillStyle = glowGrad;
    ctx.beginPath();
    ctx.ellipse(0, irisY + irisRy * 0.35, irisRx * 0.88, irisRy * 0.52, 0, 0, Math.PI * 2);
    ctx.fill();

    // Fine iris radial spokes
    ctx.strokeStyle = 'rgba(255, 224, 150, 0.28)';
    ctx.lineWidth = 2;
    for (let a = 0; a < 10; a++) {
      const ang = (a / 10) * Math.PI + Math.PI * 0.04;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * 14, irisY + Math.sin(ang) * 16);
      ctx.lineTo(Math.cos(ang) * 29, irisY + Math.sin(ang) * 35);
      ctx.stroke();
    }

    // Crisp vertical oval pupil
    ctx.fillStyle = '#220a14';
    ctx.beginPath();
    ctx.ellipse(0, irisY - 2, 11.5, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    // Crisp glowing inner amber diamond spark inside pupil lower edge
    ctx.fillStyle = 'rgba(255, 225, 140, 0.85)';
    ctx.beginPath();
    ctx.ellipse(0, irisY + 12, 5.5, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Upper iris shadow under lashes
    ctx.fillStyle = 'rgba(42, 12, 22, 0.45)';
    ctx.beginPath();
    ctx.ellipse(0, irisY - irisRy * 0.65, irisRx * 1.1, irisRy * 0.58, 0, 0, Math.PI * 2);
    ctx.fill();

    // Large specular catchlight (top-left on both eyes for unified key light)
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(-13, irisY - 15, 10.5, 12.5, -0.35, 0, Math.PI * 2);
    ctx.fill();

    // Secondary smaller crisp catchlight
    ctx.beginPath();
    ctx.arc(14, irisY + 14, 5.2, 0, Math.PI * 2);
    ctx.fill();

    // Tiny third twinkle
    ctx.fillStyle = 'rgba(255, 245, 220, 0.9)';
    ctx.beginPath();
    ctx.arc(12, irisY - 18, 3.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore(); // end sclera clip

    // Thick expressive dark-espresso upper eyelash + winged outer corner
    ctx.fillStyle = '#21151b';
    ctx.beginPath();
    if (narrowed) {
      ctx.moveTo(-eyeRx * 1.04 * side, -eyeRy * 0.34);
      ctx.quadraticCurveTo(0, -eyeRy * 1.05, eyeRx * 1.12 * side, -eyeRy * 0.72);
      ctx.lineTo(eyeRx * 1.38 * side, -eyeRy * 0.92); // sharp wing tip
      ctx.quadraticCurveTo(eyeRx * 1.08 * side, -eyeRy * 0.32, eyeRx * 0.98 * side, -eyeRy * 0.16);
      ctx.quadraticCurveTo(0, -eyeRy * 0.62, -eyeRx * 0.98 * side, -eyeRy * 0.1);
    } else {
      ctx.moveTo(-eyeRx * 1.04 * side, -eyeRy * 0.25);
      ctx.quadraticCurveTo(0, -eyeRy * 1.24, eyeRx * 1.14 * side, -eyeRy * 0.56);
      ctx.lineTo(eyeRx * 1.44 * side, -eyeRy * 0.74); // upper wing
      ctx.lineTo(eyeRx * 1.18 * side, -eyeRy * 0.32);
      ctx.lineTo(eyeRx * 1.34 * side, -eyeRy * 0.32); // secondary lower flare lash
      ctx.quadraticCurveTo(eyeRx * 1.06 * side, -eyeRy * 0.08, eyeRx * 0.96 * side, -eyeRy * 0.14);
      ctx.quadraticCurveTo(0, -eyeRy * 0.82, -eyeRx * 0.98 * side, -eyeRy * 0.08);
    }
    ctx.closePath();
    ctx.fill();

    // Subtle crisp dark lower lash line
    ctx.strokeStyle = '#332028';
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-eyeRx * 0.55 * side, eyeRy * 0.78);
    ctx.quadraticCurveTo(0, eyeRy * 0.94, eyeRx * 0.72 * side, eyeRy * 0.64);
    ctx.stroke();

    // Soft double-eyelid crease line above eye
    ctx.strokeStyle = 'rgba(130, 74, 72, 0.55)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-eyeRx * 0.52 * side, -eyeRy * 0.92);
    ctx.quadraticCurveTo(0, -eyeRy * 1.25, eyeRx * 0.58 * side, -eyeRy * 1.0);
    ctx.stroke();

    ctx.restore();
  };

  // Draw eyes by expression
  if (expr === 'happy') {
    drawOpenEye(-1, false);
    drawOpenEye(1, false);
  } else if (expr === 'determined') {
    drawOpenEye(-1, true);
    drawOpenEye(1, true);
  } else if (expr === 'blink') {
    for (const side of [-1, 1] as const) {
      const cx = 256 + side * 86;
      const cy = 276;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.strokeStyle = '#23161d';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-46 * side, -4);
      ctx.quadraticCurveTo(0, 26, 48 * side, -6);
      ctx.stroke();

      // Wing flick
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(36 * side, 0);
      ctx.lineTo(58 * side, -16);
      ctx.stroke();
      ctx.restore();
    }
  } else {
    // hurt: expressive comic anime > < eyes
    for (const side of [-1, 1] as const) {
      const cx = 256 + side * 86;
      const cy = 268;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.strokeStyle = '#23161d';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(42 * side, -28);
      ctx.lineTo(-26 * side, 0);
      ctx.lineTo(42 * side, 26);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Eyebrows
  ctx.strokeStyle = '#734a49';
  ctx.lineWidth = 5.5;
  ctx.lineCap = 'round';
  for (const side of [-1, 1] as const) {
    const cx = 256 + side * 86;
    ctx.beginPath();
    if (expr === 'determined') {
      ctx.moveTo(cx - 38 * side, 196);
      ctx.quadraticCurveTo(cx, 184, cx + 36 * side, 174);
    } else if (expr === 'hurt') {
      ctx.moveTo(cx - 34 * side, 180);
      ctx.quadraticCurveTo(cx, 188, cx + 36 * side, 206);
    } else if (expr === 'blink') {
      ctx.moveTo(cx - 34 * side, 204);
      ctx.quadraticCurveTo(cx, 192, cx + 34 * side, 204);
    } else {
      ctx.moveTo(cx - 36 * side, 192);
      ctx.quadraticCurveTo(cx, 176, cx + 36 * side, 190);
    }
    ctx.stroke();
  }

  // Tiny cute anime nose dot + soft highlight
  ctx.fillStyle = '#cf9689';
  ctx.beginPath();
  ctx.arc(256, 326, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 250, 245, 0.75)';
  ctx.beginPath();
  ctx.arc(255, 320, 4.5, 0, Math.PI * 2);
  ctx.fill();

  // Expressive anime mouth
  ctx.strokeStyle = '#6c3234';
  ctx.lineWidth = 4.6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (expr === 'happy') {
    // Subtle playful fox-girl smile
    ctx.beginPath();
    ctx.moveTo(234, 368);
    ctx.quadraticCurveTo(256, 388, 278, 368);
    ctx.stroke();
    // tiny warm lip blush below
    ctx.fillStyle = 'rgba(235, 130, 128, 0.25)';
    ctx.beginPath();
    ctx.ellipse(256, 384, 14, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (expr === 'determined') {
    // Confident smirk
    ctx.beginPath();
    ctx.moveTo(232, 374);
    ctx.quadraticCurveTo(258, 382, 282, 363);
    ctx.stroke();
  } else if (expr === 'blink') {
    ctx.beginPath();
    ctx.moveTo(240, 369);
    ctx.quadraticCurveTo(248, 378, 256, 371);
    ctx.quadraticCurveTo(264, 378, 272, 369);
    ctx.stroke();
  } else {
    // hurt wavy O mouth
    ctx.fillStyle = '#c45b63';
    ctx.strokeStyle = '#5c262d';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(256, 374, 16, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // little tongue
    ctx.fillStyle = '#eb8d91';
    ctx.beginPath();
    ctx.ellipse(256, 380, 9, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  return finalizeTexture(canvas);
}

/**
 * Peach-orange ribbed cropped sweater texture.
 * Front version includes the dark criss-cross lace-up corset detail.
 */
function createSweaterTexture(withLaceUp: boolean): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 256);
  const w = canvas.width;
  const h = canvas.height;

  // Warm peach-orange base (#f4a261)
  const baseGrad = ctx.createLinearGradient(0, 0, 0, h);
  baseGrad.addColorStop(0, '#f8be86');
  baseGrad.addColorStop(0.55, '#f4a261');
  baseGrad.addColorStop(1, '#e18644');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, w, h);

  // Vertical ribbed knit channels
  const ribs = 36;
  const ribW = w / ribs;
  for (let i = 0; i < ribs; i++) {
    const x = i * ribW;
    ctx.fillStyle = 'rgba(182, 92, 42, 0.28)';
    ctx.fillRect(x, 0, ribW * 0.34, h);
    ctx.fillStyle = 'rgba(255, 224, 184, 0.28)';
    ctx.fillRect(x + ribW * 0.38, 0, ribW * 0.28, h);

    // Subtle knit V-stitches
    ctx.strokeStyle = 'rgba(190, 96, 46, 0.14)';
    ctx.lineWidth = 1.6;
    for (let y = 0; y < h; y += 14) {
      ctx.beginPath();
      ctx.moveTo(x + ribW * 0.2, y);
      ctx.lineTo(x + ribW * 0.5, y + 7);
      ctx.lineTo(x + ribW * 0.8, y);
      ctx.stroke();
    }
  }

  // Folded off-shoulder top cuff band
  ctx.fillStyle = 'rgba(255, 212, 165, 0.35)';
  ctx.fillRect(0, 0, w, 34);
  ctx.strokeStyle = 'rgba(170, 82, 34, 0.5)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 34);
  ctx.lineTo(w, 34);
  ctx.stroke();

  // Dark charcoal bottom underbust hem trim (#241c20)
  ctx.fillStyle = '#241c20';
  ctx.fillRect(0, h - 28, w, 28);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.fillRect(0, h - 24, w, 4);

  if (withLaceUp) {
    // Centered at x = 0.5 * w (aligned with torso front UV)
    const cx = w * 0.5;
    // Soft dark placket backing
    ctx.fillStyle = 'rgba(42, 24, 28, 0.18)';
    ctx.fillRect(cx - 28, 30, 56, h - 52);

    // Side dark grommet strips
    ctx.fillStyle = '#2c2026';
    ctx.fillRect(cx - 32, 32, 8, h - 54);
    ctx.fillRect(cx + 24, 32, 8, h - 54);

    // Eyelets & criss-cross dark laces
    const eyeletsY = [50, 82, 114, 146, 178, 206];
    ctx.strokeStyle = '#251a1f';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    for (let i = 0; i < eyeletsY.length - 1; i++) {
      const y1 = eyeletsY[i];
      const y2 = eyeletsY[i + 1];
      ctx.beginPath();
      ctx.moveTo(cx - 24, y1);
      ctx.lineTo(cx + 24, y2);
      ctx.moveTo(cx + 24, y1);
      ctx.lineTo(cx - 24, y2);
      ctx.stroke();
    }

    // Metallic eyelet rings
    for (const y of eyeletsY) {
      for (const sx of [-28, 28]) {
        ctx.fillStyle = '#d4c4c8';
        ctx.beginPath();
        ctx.arc(cx + sx, y, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1b1216';
        ctx.beginPath();
        ctx.arc(cx + sx, y, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Little lace bow + dangling strings at bottom
    const bowY = 208;
    ctx.strokeStyle = '#251a1f';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(cx, bowY);
    ctx.quadraticCurveTo(cx - 26, bowY - 14, cx - 18, bowY + 8);
    ctx.quadraticCurveTo(cx - 10, bowY + 12, cx, bowY);
    ctx.quadraticCurveTo(cx + 26, bowY - 14, cx + 18, bowY + 8);
    ctx.quadraticCurveTo(cx + 10, bowY + 12, cx, bowY);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 2, bowY + 2);
    ctx.quadraticCurveTo(cx - 14, bowY + 26, cx - 18, bowY + 42);
    ctx.moveTo(cx + 2, bowY + 2);
    ctx.quadraticCurveTo(cx + 14, bowY + 26, cx + 16, bowY + 42);
    ctx.stroke();
  }

  return finalizeTexture(canvas, {
    wrap: withLaceUp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping,
  });
}

/**
 * Dark forest-green tartan plaid mini-skirt texture (#2b3830 with crimson & cream lines).
 */
function createPlaidTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  const w = canvas.width;
  const h = canvas.height;

  // Base dark forest green
  ctx.fillStyle = '#2b3830';
  ctx.fillRect(0, 0, w, h);

  // Broad tartan weave checks
  const step = 128;
  for (let i = 0; i < w; i += step) {
    ctx.fillStyle = 'rgba(20, 28, 24, 0.45)';
    ctx.fillRect(i, 0, step * 0.42, h);
    ctx.fillStyle = 'rgba(66, 90, 76, 0.34)';
    ctx.fillRect(i + step * 0.42, 0, step * 0.25, h);
  }
  for (let j = 0; j < h; j += step) {
    ctx.fillStyle = 'rgba(20, 28, 24, 0.4)';
    ctx.fillRect(0, j, w, step * 0.42);
    ctx.fillStyle = 'rgba(66, 90, 76, 0.32)';
    ctx.fillRect(0, j + step * 0.42, w, step * 0.25);
  }

  // Crimson & cream double pinstripes (vertical + horizontal)
  for (let i = 0; i < w; i += step) {
    // Crimson stripes
    ctx.fillStyle = 'rgba(176, 56, 68, 0.85)';
    ctx.fillRect(i + 20, 0, 6, h);
    ctx.fillRect(i + 30, 0, 3, h);
    ctx.fillRect(0, i + 20, w, 6);
    ctx.fillRect(0, i + 30, w, 3);

    // Cream accent lines
    ctx.fillStyle = 'rgba(238, 224, 212, 0.82)';
    ctx.fillRect(i + 88, 0, 3.5, h);
    ctx.fillRect(0, i + 88, w, 3.5);

    // Subtle olive secondary line
    ctx.fillStyle = 'rgba(116, 138, 118, 0.38)';
    ctx.fillRect(i + 98, 0, 2, h);
    ctx.fillRect(0, i + 98, w, 2);
  }

  // Subtle vertical pleat crease shading (gives crisp depth even in silhouette)
  const pleats = 16;
  const pw = w / pleats;
  for (let p = 0; p < pleats; p++) {
    const px = p * pw;
    const g = ctx.createLinearGradient(px, 0, px + pw, 0);
    g.addColorStop(0, 'rgba(0, 0, 0, 0.28)');
    g.addColorStop(0.28, 'rgba(255, 255, 255, 0.06)');
    g.addColorStop(0.82, 'rgba(0, 0, 0, 0.04)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0.32)');
    ctx.fillStyle = g;
    ctx.fillRect(px, 0, pw, h);
  }

  // Soft waist shadow at top edge
  const waistGrad = ctx.createLinearGradient(0, 0, 0, 90);
  waistGrad.addColorStop(0, 'rgba(12, 16, 14, 0.55)');
  waistGrad.addColorStop(1, 'rgba(12, 16, 14, 0)');
  ctx.fillStyle = waistGrad;
  ctx.fillRect(0, 0, w, 90);

  return finalizeTexture(canvas, { wrap: THREE.RepeatWrapping, repeatX: 2, repeatY: 1 });
}

/**
 * White scalloped lace petticoat rim texture with alpha cutout.
 */
function createLaceTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 128);
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const scallops = 12;
  const sw = w / scallops;

  ctx.fillStyle = '#fbf4ef';
  ctx.fillRect(0, 0, w, 58);

  for (let i = 0; i < scallops; i++) {
    const cx = (i + 0.5) * sw;
    ctx.beginPath();
    ctx.arc(cx, 58, sw * 0.52, 0, Math.PI, false);
    ctx.fill();
  }

  // Punch decorative lace eyelet holes
  ctx.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < scallops; i++) {
    const cx = (i + 0.5) * sw;
    ctx.beginPath();
    ctx.arc(cx, 56, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx - 11, 34, 4, 0, Math.PI * 2);
    ctx.arc(cx + 11, 34, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';

  // Soft pale-pink scalloped trim outline
  ctx.strokeStyle = 'rgba(220, 185, 192, 0.7)';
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
 * Rose-brown / cocoa-mauve layered anime hair texture with angel-ring highlight.
 */
function createHairTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 512);
  const w = canvas.width;
  const h = canvas.height;

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#966562');
  grad.addColorStop(0.28, '#b88882');
  grad.addColorStop(0.55, '#c69790');
  grad.addColorStop(0.84, '#a6746f');
  grad.addColorStop(1, '#8c5f5d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Delicate vertical hair strand streaks
  for (let x = 0; x < w; x += 6) {
    const alpha = 0.08 + ((x * 13) % 7) * 0.015;
    ctx.strokeStyle = (x / 6) % 2 === 0 ? `rgba(255, 226, 218, ${alpha})` : `rgba(88, 52, 54, ${alpha * 1.4})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + Math.sin(x * 0.08) * 6, h);
    ctx.stroke();
  }

  // Stylized anime angel-ring glossy sheen band
  ctx.fillStyle = 'rgba(255, 232, 224, 0.32)';
  ctx.beginPath();
  ctx.moveTo(0, 148);
  for (let x = 0; x <= w; x += 32) {
    ctx.lineTo(x, 142 + Math.sin((x / w) * Math.PI * 4) * 10);
  }
  for (let x = w; x >= 0; x -= 32) {
    ctx.lineTo(x, 178 + Math.sin((x / w) * Math.PI * 4) * 10);
  }
  ctx.closePath();
  ctx.fill();

  return finalizeTexture(canvas, { wrap: THREE.RepeatWrapping });
}

/**
 * Soft cream-pink inner fox ear fluff texture.
 */
function createEarInnerTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  const w = canvas.width;
  const h = canvas.height;

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#3a2b30'); // slight charcoal tint toward ear tip
  grad.addColorStop(0.28, '#d49aa0');
  grad.addColorStop(0.62, '#f2d9d6');
  grad.addColorStop(1, '#faf0ea');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Feathered fur strokes inside
  ctx.strokeStyle = 'rgba(255, 248, 242, 0.6)';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (let i = 0; i < 16; i++) {
    const x = 38 + (i / 15) * (w - 76);
    const yBase = h - 18 - Math.abs(i - 7.5) * 6;
    ctx.beginPath();
    ctx.moveTo(x, yBase);
    ctx.quadraticCurveTo(w * 0.5, yBase - 45, w * 0.5 + (x - w * 0.5) * 0.45, yBase - 78);
    ctx.stroke();
  }

  return finalizeTexture(canvas);
}

/**
 * Dark charcoal thigh-high stocking with twin crisp cream stripes & top lace band.
 */
function createStockingTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 512);
  const w = canvas.width;
  const h = canvas.height;

  // Base charcoal (#262127)
  const g = ctx.createLinearGradient(0, 0, w, 0);
  g.addColorStop(0, '#1c181d');
  g.addColorStop(0.35, '#342c35');
  g.addColorStop(0.6, '#262127');
  g.addColorStop(1, '#1a151b');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Soft white/pink lace frill along very top edge
  ctx.fillStyle = '#f5ebe6';
  ctx.fillRect(0, 0, w, 20);
  ctx.fillStyle = '#ebd0d4';
  for (let x = 0; x < w; x += 24) {
    ctx.beginPath();
    ctx.arc(x + 12, 20, 12, 0, Math.PI, false);
    ctx.fill();
  }

  // Twin cream horizontal stripes near top band (signature look from sheet!)
  ctx.fillStyle = '#f2e4d8';
  ctx.fillRect(0, 62, w, 22);
  ctx.fillRect(0, 102, w, 22);

  // Subtle shading over stripes so they blend naturally in 3D
  const shade = ctx.createLinearGradient(0, 0, w, 0);
  shade.addColorStop(0, 'rgba(0,0,0,0.28)');
  shade.addColorStop(0.38, 'rgba(255,255,255,0.08)');
  shade.addColorStop(1, 'rgba(0,0,0,0.32)');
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

  // Black vamp base
  ctx.fillStyle = '#251e24';
  ctx.fillRect(0, 0, w, h);

  // Pink top collar band
  ctx.fillStyle = '#e07a90';
  ctx.fillRect(0, 0, w, 58);

  // Pink side stitch stripes
  ctx.strokeStyle = '#e893a6';
  ctx.lineWidth = 4;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.moveTo(0, 66);
  ctx.lineTo(w, 66);
  ctx.moveTo(20, h - 22);
  ctx.lineTo(w - 20, h - 22);
  ctx.stroke();
  ctx.setLineDash([]);

  // Subtle glossy diagonal panel
  ctx.fillStyle = 'rgba(232, 130, 154, 0.22)';
  ctx.beginPath();
  ctx.moveTo(40, h);
  ctx.lineTo(120, 90);
  ctx.lineTo(170, 90);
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
    // Crisp soft contact shadow when on ground
    const g = ctx.createRadialGradient(cx, cy, 12, cx, cy, 108);
    g.addColorStop(0, 'rgba(32, 18, 22, 0.56)');
    g.addColorStop(0.65, 'rgba(38, 22, 26, 0.3)');
    g.addColorStop(1, 'rgba(38, 22, 26, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, 110, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Soft dark drop-shadow center
    const core = ctx.createRadialGradient(cx, cy, 8, cx, cy, 98);
    core.addColorStop(0, 'rgba(26, 12, 16, 0.62)');
    core.addColorStop(0.68, 'rgba(30, 14, 18, 0.34)');
    core.addColorStop(1, 'rgba(30, 14, 18, 0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(cx, cy, 98, 0, Math.PI * 2);
    ctx.fill();

    // Outer glowing warm yellow/peach ring
    ctx.strokeStyle = 'rgba(255, 222, 110, 0.96)';
    ctx.lineWidth = 14;
    ctx.shadowColor = '#ffaa44';
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.arc(cx, cy, 96, 0, Math.PI * 2);
    ctx.stroke();

    // Inner bright cream ring highlight
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255, 248, 214, 0.9)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx, cy, 96, 0, Math.PI * 2);
    ctx.stroke();

    // Subtle secondary inner dashed ring for depth perception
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
 * Swirling peach/amber/cream ribbon trail texture for Kira's tail spin attack & glide.
 */
function createSpinRibbonTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 256);
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  // Multiple layered translucent crescent streaks
  const bands = [
    { y: 58, thickness: 46, color: 'rgba(255, 244, 224, 0.9)' },
    { y: 120, thickness: 64, color: 'rgba(255, 180, 112, 0.85)' },
    { y: 186, thickness: 42, color: 'rgba(244, 128, 96, 0.7)' },
  ];

  for (const band of bands) {
    const grad = ctx.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0)');
    grad.addColorStop(0.28, band.color);
    grad.addColorStop(0.68, band.color);
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;

    ctx.beginPath();
    ctx.moveTo(0, band.y);
    ctx.quadraticCurveTo(w * 0.5, band.y - band.thickness * 0.55, w, band.y);
    ctx.quadraticCurveTo(w * 0.5, band.y + band.thickness * 0.55, 0, band.y);
    ctx.closePath();
    ctx.fill();
  }

  return finalizeTexture(canvas, { wrap: THREE.RepeatWrapping });
}

/**
 * Subtle glowing kitsune-spirit diamond lattice aura texture for Spirit Shield.
 */
function createShieldOrbTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.clearRect(0, 0, 256, 256);

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, 'rgba(255, 242, 200, 0.48)');
  grad.addColorStop(0.5, 'rgba(255, 178, 120, 0.14)');
  grad.addColorStop(1, 'rgba(255, 230, 175, 0.42)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(255, 248, 224, 0.55)';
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
    shieldOrb,
    toonGradient,
    dispose,
  };
}
