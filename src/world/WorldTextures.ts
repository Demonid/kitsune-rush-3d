import * as THREE from 'three';

export interface WorldTextureSet {
  // Terrain & architectural surfaces
  woodGrain: THREE.CanvasTexture;
  grassAmber: THREE.CanvasTexture;
  grassMoss: THREE.CanvasTexture;
  stoneMasonry: THREE.CanvasTexture;
  twilightRunes: THREE.CanvasTexture;
  obsidianMagma: THREE.CanvasTexture;
  celestialGold: THREE.CanvasTexture;
  wallJump: THREE.CanvasTexture;
  conveyor: THREE.CanvasTexture;
  water: THREE.CanvasTexture;
  waterfall: THREE.CanvasTexture;
  lava: THREE.CanvasTexture;
  // Crate faces
  crateWood: THREE.CanvasTexture;
  crateBounce: THREE.CanvasTexture;
  crateTnt: THREE.CanvasTexture;
  crateNitro: THREE.CanvasTexture;
  crateIron: THREE.CanvasTexture;
  crateIronBounce: THREE.CanvasTexture;
  crateCheckpoint: THREE.CanvasTexture;
  crateDetonator: THREE.CanvasTexture;
  // Blast barrel
  barrelWood: THREE.CanvasTexture;
  barrelArrow: THREE.CanvasTexture;
  // Particle sprites
  softParticle: THREE.CanvasTexture;
  starParticle: THREE.CanvasTexture;
  ringParticle: THREE.CanvasTexture;
  dispose: () => void;
}

let cachedTextures: WorldTextureSet | null = null;

function createCanvas(size = 256): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  repeat = false,
  srgb = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/** Deterministic PRNG so textures always look identical and crisp */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildWoodGrain(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(256);
  const rand = mulberry32(101);
  ctx.fillStyle = '#9c6234';
  ctx.fillRect(0, 0, 256, 256);

  const plankCount = 4;
  const ph = 256 / plankCount;
  for (let p = 0; p < plankCount; p++) {
    const y0 = p * ph;
    const tone = (rand() - 0.5) * 18;
    ctx.fillStyle = `rgb(${156 + tone}, ${98 + tone * 0.7}, ${52 + tone * 0.45})`;
    ctx.fillRect(0, y0, 256, ph);

    // Subtle grain waves
    for (let i = 0; i < 24; i++) {
      const gy = y0 + (i / 24) * ph;
      ctx.strokeStyle = i % 3 === 0 ? 'rgba(65,34,14,0.22)' : 'rgba(218,162,98,0.14)';
      ctx.lineWidth = 1 + rand() * 1.6;
      ctx.beginPath();
      for (let x = 0; x <= 256; x += 16) {
        const wy = gy + Math.sin(x * 0.04 + i + p * 2.1) * 2.2;
        if (x === 0) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();
    }

    // Plank seam + highlight
    ctx.fillStyle = 'rgba(48,24,10,0.65)';
    ctx.fillRect(0, y0, 256, 3);
    ctx.fillStyle = 'rgba(235,186,122,0.24)';
    ctx.fillRect(0, y0 + 3, 256, 2);

    // Nail heads
    ctx.fillStyle = '#3c2e28';
    for (const nx of [14, 242]) {
      ctx.beginPath();
      ctx.arc(nx, y0 + ph * 0.35, 3, 0, Math.PI * 2);
      ctx.arc(nx, y0 + ph * 0.7, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return finalizeTexture(c, true);
}

function buildGrassSurface(amber: boolean): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(256);
  const rand = mulberry32(amber ? 202 : 203);

  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  if (amber) {
    grad.addColorStop(0, '#6ba34a');
    grad.addColorStop(0.5, '#7cb342');
    grad.addColorStop(1, '#5d913c');
  } else {
    grad.addColorStop(0, '#3a8b68');
    grad.addColorStop(0.5, '#4aa374');
    grad.addColorStop(1, '#2f7256');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Soft mossy patches
  for (let i = 0; i < 48; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const r = 10 + rand() * 24;
    ctx.fillStyle = amber
      ? rand() > 0.72
        ? 'rgba(234,158,64,0.26)'
        : 'rgba(138,198,82,0.22)'
      : 'rgba(92,204,152,0.18)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Stylized grass tufts / autumn petals
  for (let i = 0; i < 160; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    ctx.strokeStyle = amber
      ? rand() > 0.85
        ? '#f28b3b'
        : rand() > 0.5
          ? '#a8d65e'
          : '#436e2c'
      : rand() > 0.5
        ? '#7ce0a8'
        : '#245840';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rand() - 0.5) * 6, y - 5 - rand() * 6);
    ctx.stroke();
  }

  // Crisp border frame highlight for readability
  ctx.strokeStyle = amber ? 'rgba(255,235,160,0.3)' : 'rgba(180,255,220,0.28)';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 248, 248);

  return finalizeTexture(c, true);
}

function buildStoneMasonry(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(256);
  const rand = mulberry32(303);
  ctx.fillStyle = '#4e555e';
  ctx.fillRect(0, 0, 256, 256);

  const rows = 4;
  const rh = 256 / rows;
  for (let r = 0; r < rows; r++) {
    const cols = 2;
    const cw = 256 / cols;
    const offset = r % 2 === 0 ? 0 : cw * 0.5;
    for (let col = -1; col <= cols; col++) {
      const x = col * cw + offset + 3;
      const y = r * rh + 3;
      const w = cw - 6;
      const h = rh - 6;
      const shade = 128 + (rand() - 0.5) * 32;
      ctx.fillStyle = `rgb(${shade}, ${shade + 4}, ${shade + 10})`;
      roundRect(ctx, x, y, w, h, 8);
      ctx.fill();

      // Top highlight
      ctx.fillStyle = 'rgba(240,245,255,0.18)';
      ctx.fillRect(x + 6, y + 3, w - 12, 5);
      // Bottom shade
      ctx.fillStyle = 'rgba(30,36,44,0.28)';
      ctx.fillRect(x + 6, y + h - 7, w - 12, 5);

      // Subtle speckles
      for (let s = 0; s < 14; s++) {
        ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.09)' : 'rgba(25,30,38,0.12)';
        ctx.beginPath();
        ctx.arc(x + 6 + rand() * (w - 12), y + 6 + rand() * (h - 12), 1.5 + rand() * 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  return finalizeTexture(c, true);
}

function buildTwilightRunes(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(256);
  const rand = mulberry32(404);
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#372a57');
  grad.addColorStop(1, '#1f1938');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle carved tile grid
  ctx.strokeStyle = 'rgba(130, 100, 200, 0.25)';
  ctx.lineWidth = 3;
  for (let i = 0; i <= 256; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }

  // Stars & dust
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(196,155,255,0.22)' : 'rgba(110,235,255,0.18)';
    ctx.beginPath();
    ctx.arc(rand() * 256, rand() * 256, 1 + rand() * 2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Glowing ornamental diamond runes
  ctx.save();
  ctx.translate(128, 128);
  ctx.strokeStyle = '#d96bff';
  ctx.shadowColor = '#d96bff';
  ctx.shadowBlur = 12;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, -82);
  ctx.lineTo(82, 0);
  ctx.lineTo(0, 82);
  ctx.lineTo(-82, 0);
  ctx.closePath();
  ctx.stroke();

  ctx.strokeStyle = '#53f3ff';
  ctx.shadowColor = '#53f3ff';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 44, 0, Math.PI * 2);
  ctx.stroke();

  // Inner four-petal kitsune motif
  ctx.fillStyle = 'rgba(255,235,255,0.75)';
  for (let a = 0; a < 4; a++) {
    ctx.save();
    ctx.rotate((a * Math.PI) / 2);
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.quadraticCurveTo(10, -10, 0, -4);
    ctx.quadraticCurveTo(-10, -10, 0, -34);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  return finalizeTexture(c, true);
}

function buildObsidianMagma(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(256);
  const rand = mulberry32(505);
  ctx.fillStyle = '#1e1920';
  ctx.fillRect(0, 0, 256, 256);

  // Basalt plates
  for (let i = 0; i < 36; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    ctx.fillStyle = `rgba(${46 + rand() * 22}, ${38 + rand() * 14}, ${48 + rand() * 16}, 0.55)`;
    ctx.beginPath();
    ctx.arc(x, y, 16 + rand() * 28, 0, Math.PI * 2);
    ctx.fill();
  }

  // Molten cracks
  const drawCrack = (sx: number, sy: number, ex: number, ey: number, width: number) => {
    ctx.save();
    ctx.strokeStyle = '#ff4d1a';
    ctx.shadowColor = '#ff7b24';
    ctx.shadowBlur = 10;
    ctx.lineWidth = width * 2.1;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    const steps = 6;
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      ctx.lineTo(sx + (ex - sx) * t + (rand() - 0.5) * 28, sy + (ey - sy) * t + (rand() - 0.5) * 28);
    }
    ctx.lineTo(ex, ey);
    ctx.stroke();

    ctx.strokeStyle = '#ffe17d';
    ctx.shadowBlur = 0;
    ctx.lineWidth = width * 0.7;
    ctx.stroke();
    ctx.restore();
  };

  drawCrack(0, 40, 256, 120, 4);
  drawCrack(50, 0, 180, 256, 3.5);
  drawCrack(0, 210, 240, 175, 3);
  drawCrack(210, 0, 90, 256, 2.5);

  // Edge trim glow
  ctx.strokeStyle = 'rgba(255,115,36,0.38)';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 250, 250);

  return finalizeTexture(c, true);
}

function buildCelestialGold(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(256);
  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, '#f3f1ff');
  grad.addColorStop(0.5, '#dcd8fa');
  grad.addColorStop(1, '#c5c7f4');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle marble veins
  ctx.strokeStyle = 'rgba(130,140,210,0.22)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(0, i * 44);
    ctx.bezierCurveTo(85, i * 44 + 26, 170, i * 44 - 22, 256, i * 44 + 12);
    ctx.stroke();
  }

  // Ornate gold border & inner frame
  ctx.strokeStyle = '#d9a441';
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, 242, 242);
  ctx.strokeStyle = '#ffe58f';
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 18, 220, 220);

  // Corner star medallions
  for (const [cx, cy] of [
    [24, 24],
    [232, 24],
    [24, 232],
    [232, 232],
  ]) {
    drawFourPointStar(ctx, cx, cy, 12, 4, '#f5c542');
  }

  // Center celestial compass
  ctx.save();
  ctx.translate(128, 128);
  ctx.strokeStyle = 'rgba(217,164,65,0.65)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 56, 0, Math.PI * 2);
  ctx.stroke();
  drawFourPointStar(ctx, 0, 0, 42, 11, 'rgba(245,197,66,0.55)');
  ctx.restore();

  return finalizeTexture(c, true);
}

function buildWallJump(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(256);
  ctx.fillStyle = '#3b4a5e';
  ctx.fillRect(0, 0, 256, 256);

  // Horizontal grip grooves
  for (let y = 0; y < 256; y += 32) {
    ctx.fillStyle = '#2b3747';
    ctx.fillRect(0, y, 256, 8);
    ctx.fillStyle = '#536880';
    ctx.fillRect(0, y + 8, 256, 4);
  }

  // Bright upward chevron markings so wall-jump walls read instantly!
  ctx.strokeStyle = '#ffbe4f';
  ctx.shadowColor = '#ff9824';
  ctx.shadowBlur = 10;
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const y of [70, 134, 198]) {
    ctx.beginPath();
    ctx.moveTo(64, y + 26);
    ctx.lineTo(128, y - 22);
    ctx.lineTo(192, y + 26);
    ctx.stroke();
  }
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#ffd884';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 248, 248);

  return finalizeTexture(c, true);
}

function buildConveyor(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(256);
  ctx.fillStyle = '#262932';
  ctx.fillRect(0, 0, 256, 256);

  // Yellow hazard edges
  ctx.fillStyle = '#f2b705';
  ctx.fillRect(0, 0, 18, 256);
  ctx.fillRect(238, 0, 18, 256);
  ctx.fillStyle = '#1b1d24';
  for (let y = 0; y < 256; y += 32) {
    ctx.fillRect(0, y, 18, 16);
    ctx.fillRect(238, y, 18, 16);
  }

  // Scrolling chevrons
  ctx.strokeStyle = '#ff9933';
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let y = 32; y < 256; y += 64) {
    ctx.beginPath();
    ctx.moveTo(48, y + 22);
    ctx.lineTo(128, y - 22);
    ctx.lineTo(208, y + 22);
    ctx.stroke();
  }

  return finalizeTexture(c, true);
}

function buildWater(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(256);
  const rand = mulberry32(606);
  ctx.fillStyle = '#1d9bbf';
  ctx.fillRect(0, 0, 256, 256);

  // Stylized caustic rings
  for (let i = 0; i < 34; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const r = 14 + rand() * 28;
    ctx.strokeStyle = rand() > 0.4 ? 'rgba(148,244,255,0.34)' : 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 3 + rand() * 3;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.6, rand() * Math.PI, 0, Math.PI * 2);
    ctx.stroke();
  }
  return finalizeTexture(c, true);
}

function buildWaterfall(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(256);
  const rand = mulberry32(607);
  const grad = ctx.createLinearGradient(0, 0, 256, 0);
  grad.addColorStop(0, 'rgba(92,220,250,0.4)');
  grad.addColorStop(0.5, 'rgba(190,248,255,0.85)');
  grad.addColorStop(1, 'rgba(92,220,250,0.4)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 42; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const h = 40 + rand() * 90;
    ctx.fillStyle = 'rgba(255,255,255,0.42)';
    ctx.fillRect(x, y, 3 + rand() * 8, h);
    if (y + h > 256) ctx.fillRect(x, 0, 3 + rand() * 8, y + h - 256);
  }
  return finalizeTexture(c, true);
}

function buildLava(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(256);
  const rand = mulberry32(707);
  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, '#c82b0c');
  grad.addColorStop(0.5, '#ff5912');
  grad.addColorStop(1, '#d9370f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 40; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const r = 12 + rand() * 30;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, 'rgba(255,235,112,0.85)');
    g.addColorStop(0.5, 'rgba(255,140,28,0.45)');
    g.addColorStop(1, 'rgba(180,30,10,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Dark cooled crust flecks
  for (let i = 0; i < 18; i++) {
    ctx.fillStyle = 'rgba(48,14,12,0.52)';
    ctx.beginPath();
    ctx.ellipse(rand() * 256, rand() * 256, 10 + rand() * 22, 6 + rand() * 12, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  return finalizeTexture(c, true);
}

/** Shared Crash-style chunky framed crate helper */
function drawCrateBase(
  ctx: CanvasRenderingContext2D,
  baseColor: string,
  plankDark: string,
  borderColor: string,
  highlightColor: string,
  crossBrace = true
): void {
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 256, 256);

  // Horizontal planks
  for (let i = 0; i < 4; i++) {
    const y = i * 64;
    ctx.fillStyle = plankDark;
    ctx.fillRect(0, y, 256, 4);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(0, y + 4, 256, 3);
  }

  // Diagonal cross brace
  if (crossBrace) {
    ctx.save();
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.moveTo(28, 28);
    ctx.lineTo(228, 228);
    ctx.stroke();
    ctx.strokeStyle = highlightColor;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(24, 34);
    ctx.lineTo(222, 232);
    ctx.stroke();
    ctx.restore();
  }

  // Chunky outer frame
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 34;
  ctx.strokeRect(17, 17, 222, 222);

  // Crisp inner bevel
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 5;
  ctx.strokeRect(35, 35, 186, 186);

  ctx.strokeStyle = highlightColor;
  ctx.lineWidth = 4;
  ctx.strokeRect(5, 5, 246, 246);

  // Corner iron nails / rivets
  for (const [nx, ny] of [
    [19, 19],
    [237, 19],
    [19, 237],
    [237, 237],
  ]) {
    ctx.fillStyle = '#2d2420';
    ctx.beginPath();
    ctx.arc(nx, ny, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.arc(nx - 2, ny - 2, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function buildCrateWood(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(256);
  drawCrateBase(ctx, '#c8803c', '#8e511e', '#a15f26', '#f2bd78', true);
  return finalizeTexture(c, false);
}

function buildCrateBounce(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(256);
  drawCrateBase(ctx, '#d48d3f', '#8c531b', '#22a6a0', '#ffe082', false);

  // Upward double bounce chevrons
  ctx.strokeStyle = '#1b3d3a';
  ctx.lineWidth = 22;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const y of [108, 166]) {
    ctx.beginPath();
    ctx.moveTo(68, y + 26);
    ctx.lineTo(128, y - 24);
    ctx.lineTo(188, y + 26);
    ctx.stroke();
  }
  ctx.strokeStyle = '#fff176';
  ctx.lineWidth = 12;
  for (const y of [108, 166]) {
    ctx.beginPath();
    ctx.moveTo(68, y + 26);
    ctx.lineTo(128, y - 24);
    ctx.lineTo(188, y + 26);
    ctx.stroke();
  }
  return finalizeTexture(c, false);
}

function buildCrateTnt(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(256);
  drawCrateBase(ctx, '#d62828', '#8a1414', '#9e1919', '#ff7a7a', false);

  // Black center band
  ctx.fillStyle = '#1f1616';
  ctx.fillRect(28, 86, 200, 84);
  ctx.strokeStyle = '#ffcb3d';
  ctx.lineWidth = 4;
  ctx.strokeRect(28, 86, 200, 84);

  // Bold TNT label
  ctx.font = '900 72px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#2b0808';
  ctx.fillText('TNT', 132, 134);
  ctx.fillStyle = '#ffd54a';
  ctx.fillText('TNT', 128, 130);

  return finalizeTexture(c, false);
}

function buildCrateNitro(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(256);
  drawCrateBase(ctx, '#2bb848', '#15752a', '#1d8a34', '#98ff80', false);

  // Dark hazard band
  ctx.fillStyle = '#142618';
  ctx.fillRect(26, 86, 204, 84);
  ctx.strokeStyle = '#c8ff3d';
  ctx.lineWidth = 4;
  ctx.strokeRect(26, 86, 204, 84);

  // Diagonal lime stripes top/bottom
  ctx.fillStyle = '#b9ff4a';
  for (let x = 32; x < 220; x += 28) {
    ctx.fillRect(x, 42, 12, 14);
    ctx.fillRect(x, 200, 12, 14);
  }

  // Bold NITRO text
  ctx.font = '900 50px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#07220c';
  ctx.fillText('NITRO', 131, 133);
  ctx.fillStyle = '#d4ff47';
  ctx.fillText('NITRO', 128, 130);

  return finalizeTexture(c, false);
}

function buildCrateIron(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(256);
  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, '#8d99a6');
  grad.addColorStop(0.5, '#64707d');
  grad.addColorStop(1, '#4a5561');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Cross steel braces
  ctx.strokeStyle = '#3b4550';
  ctx.lineWidth = 24;
  ctx.strokeRect(18, 18, 220, 220);

  // Brushed highlight diagonal sheen
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.beginPath();
  ctx.moveTo(40, 256);
  ctx.lineTo(130, 0);
  ctx.lineTo(175, 0);
  ctx.lineTo(85, 256);
  ctx.closePath();
  ctx.fill();

  // Inner plate bevel
  ctx.strokeStyle = '#b4c0cc';
  ctx.lineWidth = 4;
  ctx.strokeRect(34, 34, 188, 188);

  // Chunky steel bolts around perimeter
  for (const pos of [20, 88, 168, 236]) {
    for (const [bx, by] of [
      [pos, 20],
      [pos, 236],
      [20, pos],
      [236, pos],
    ]) {
      ctx.fillStyle = '#2b323b';
      ctx.beginPath();
      ctx.arc(bx, by, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#cbd5e0';
      ctx.beginPath();
      ctx.arc(bx - 2, by - 2, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return finalizeTexture(c, false);
}

function buildCrateIronBounce(ironTex: THREE.CanvasTexture): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(256);
  ctx.drawImage(ironTex.image as HTMLCanvasElement, 0, 0);

  // Glowing cyan/gold spring emblem
  ctx.save();
  ctx.translate(128, 128);
  ctx.fillStyle = '#1b3545';
  ctx.beginPath();
  ctx.arc(0, 0, 68, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#53f3ff';
  ctx.lineWidth = 8;
  ctx.stroke();

  ctx.strokeStyle = '#ffe57f';
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-36, 18);
  ctx.lineTo(0, -24);
  ctx.lineTo(36, 18);
  ctx.stroke();
  ctx.restore();

  return finalizeTexture(c, false);
}

function buildCrateCheckpoint(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(256);
  drawCrateBase(ctx, '#f2ead8', '#c8b89a', '#d99b26', '#fff6d6', false);

  // Golden crest circle + "C"
  ctx.fillStyle = '#33261a';
  ctx.beginPath();
  ctx.arc(128, 128, 66, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffcb3d';
  ctx.lineWidth = 8;
  ctx.stroke();

  ctx.font = '900 84px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffe278';
  ctx.fillText('C', 128, 132);

  return finalizeTexture(c, false);
}

function buildCrateDetonator(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(256);
  drawCrateBase(ctx, '#388e3c', '#1b5e20', '#5b6770', '#d7e2ea', false);

  // Center bright switch plate
  ctx.fillStyle = '#1d2d1f';
  roundRect(ctx, 46, 46, 164, 164, 18);
  ctx.fill();
  ctx.strokeStyle = '#b9ff4a';
  ctx.lineWidth = 6;
  ctx.stroke();

  // Giant !
  ctx.font = '900 132px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#0f1f10';
  ctx.fillText('!', 132, 136);
  ctx.fillStyle = '#ffe44d';
  ctx.fillText('!', 128, 132);

  return finalizeTexture(c, false);
}

function buildBarrelWood(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(256);
  ctx.fillStyle = '#8b5226';
  ctx.fillRect(0, 0, 256, 256);

  // Vertical barrel staves
  for (let i = 0; i < 8; i++) {
    const x = i * 32;
    const tone = i % 2 === 0 ? 12 : -8;
    ctx.fillStyle = `rgb(${139 + tone}, ${82 + tone * 0.6}, ${38 + tone * 0.35})`;
    ctx.fillRect(x, 0, 32, 256);
    ctx.fillStyle = 'rgba(42,20,8,0.65)';
    ctx.fillRect(x, 0, 3, 256);
  }

  // Iron hoops
  for (const hy of [22, 206]) {
    const g = ctx.createLinearGradient(0, hy, 0, hy + 28);
    g.addColorStop(0, '#5a6370');
    g.addColorStop(0.5, '#2f353d');
    g.addColorStop(1, '#1d2228');
    ctx.fillStyle = g;
    ctx.fillRect(0, hy, 256, 28);
    for (let x = 16; x < 256; x += 32) {
      ctx.fillStyle = '#aab4c0';
      ctx.beginPath();
      ctx.arc(x, hy + 14, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Center golden star emblem band
  for (const cx of [64, 192]) {
    ctx.save();
    ctx.translate(cx, 128);
    ctx.fillStyle = '#ffbe3d';
    ctx.beginPath();
    ctx.arc(0, 0, 36, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#9e2a2b';
    ctx.beginPath();
    ctx.arc(0, 0, 29, 0, Math.PI * 2);
    ctx.fill();
    drawFivePointStar(ctx, 0, 0, 22, 9, '#fff1a8');
    ctx.restore();
  }

  return finalizeTexture(c, true);
}

function buildBarrelArrow(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(128);
  ctx.clearRect(0, 0, 128, 128);
  ctx.fillStyle = '#ffe159';
  ctx.strokeStyle = '#ff6b1a';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(64, 10);
  ctx.lineTo(116, 66);
  ctx.lineTo(84, 66);
  ctx.lineTo(84, 116);
  ctx.lineTo(44, 116);
  ctx.lineTo(44, 66);
  ctx.lineTo(12, 66);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  return finalizeTexture(c, false);
}

function buildSoftParticle(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(64);
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.45, 'rgba(255,255,255,0.65)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return finalizeTexture(c, false);
}

function buildStarParticle(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(64);
  ctx.clearRect(0, 0, 64, 64);
  const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 26);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.6, 'rgba(255,255,255,0.45)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  drawFourPointStar(ctx, 32, 32, 28, 6, '#ffffff');
  return finalizeTexture(c, false);
}

function buildRingParticle(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(128);
  ctx.clearRect(0, 0, 128, 128);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 14;
  ctx.shadowColor = '#ffffff';
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.arc(64, 64, 46, 0, Math.PI * 2);
  ctx.stroke();
  return finalizeTexture(c, false);
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  color: string
): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / 4;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
}

function drawFivePointStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  color: string
): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
}

export function getWorldTextures(): WorldTextureSet {
  if (cachedTextures) return cachedTextures;

  const crateIron = buildCrateIron();
  const set: WorldTextureSet = {
    woodGrain: buildWoodGrain(),
    grassAmber: buildGrassSurface(true),
    grassMoss: buildGrassSurface(false),
    stoneMasonry: buildStoneMasonry(),
    twilightRunes: buildTwilightRunes(),
    obsidianMagma: buildObsidianMagma(),
    celestialGold: buildCelestialGold(),
    wallJump: buildWallJump(),
    conveyor: buildConveyor(),
    water: buildWater(),
    waterfall: buildWaterfall(),
    lava: buildLava(),
    crateWood: buildCrateWood(),
    crateBounce: buildCrateBounce(),
    crateTnt: buildCrateTnt(),
    crateNitro: buildCrateNitro(),
    crateIron,
    crateIronBounce: buildCrateIronBounce(crateIron),
    crateCheckpoint: buildCrateCheckpoint(),
    crateDetonator: buildCrateDetonator(),
    barrelWood: buildBarrelWood(),
    barrelArrow: buildBarrelArrow(),
    softParticle: buildSoftParticle(),
    starParticle: buildStarParticle(),
    ringParticle: buildRingParticle(),
    dispose: () => {
      if (!cachedTextures) return;
      const values = Object.values(cachedTextures);
      for (const v of values) {
        if (v instanceof THREE.Texture) v.dispose();
      }
      cachedTextures = null;
    },
  };

  cachedTextures = set;
  return set;
}
