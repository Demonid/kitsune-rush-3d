import * as THREE from 'three';

export interface WorldTextureSet {
  // Terrain & architectural surfaces
  woodGrain: THREE.CanvasTexture;
  rockAmber: THREE.CanvasTexture;
  amberFoliage: THREE.CanvasTexture;
  grassAmber: THREE.CanvasTexture;
  grassMoss: THREE.CanvasTexture;
  stoneMasonry: THREE.CanvasTexture;
  cedarLacquer: THREE.CanvasTexture;
  twilightRunes: THREE.CanvasTexture;
  ironRivets: THREE.CanvasTexture;
  obsidianMagma: THREE.CanvasTexture;
  celestialGold: THREE.CanvasTexture;
  wallJump: THREE.CanvasTexture;
  conveyor: THREE.CanvasTexture;
  water: THREE.CanvasTexture;
  waterfall: THREE.CanvasTexture;
  lava: THREE.CanvasTexture;
  lavaWaterfall: THREE.CanvasTexture;
  // Subtle PBR relief bump maps
  rockBump: THREE.CanvasTexture;
  stoneBump: THREE.CanvasTexture;
  woodBump: THREE.CanvasTexture;
  ironBump: THREE.CanvasTexture;
  // Biome deluxe props & sprites
  vineCurtain: THREE.CanvasTexture;
  runeMonolith: THREE.CanvasTexture;
  mapleLeaf: THREE.CanvasTexture;
  sakuraPetal: THREE.CanvasTexture;
  foamMist: THREE.CanvasTexture;
  confettiPiece: THREE.CanvasTexture;
  // Crate faces
  crateWood: THREE.CanvasTexture;
  crateBounce: THREE.CanvasTexture;
  crateTnt: THREE.CanvasTexture;
  crateNitro: THREE.CanvasTexture;
  crateIron: THREE.CanvasTexture;
  crateIronBounce: THREE.CanvasTexture;
  crateCheckpoint: THREE.CanvasTexture;
  crateDetonator: THREE.CanvasTexture;
  // Blast barrel & Sawblade
  barrelWood: THREE.CanvasTexture;
  barrelArrow: THREE.CanvasTexture;
  sawBlade: THREE.CanvasTexture;
  // Atmospheric & particle sprites
  softParticle: THREE.CanvasTexture;
  starParticle: THREE.CanvasTexture;
  ringParticle: THREE.CanvasTexture;
  godRay: THREE.CanvasTexture;
  mistPuff: THREE.CanvasTexture;
  dispose: () => void;
}

let cachedTextures: WorldTextureSet | null = null;

function createCanvas(size = 512): [HTMLCanvasElement, CanvasRenderingContext2D] {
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
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/** Deterministic PRNG so textures always render identically */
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

// ---------- Terrain & Architectural Textures ----------

function buildWoodGrain(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(512);
  const rand = mulberry32(101);
  ctx.fillStyle = '#8b532c';
  ctx.fillRect(0, 0, 512, 512);

  const plankCount = 4;
  const ph = 512 / plankCount;
  for (let p = 0; p < plankCount; p++) {
    const y0 = p * ph;
    const tone = (rand() - 0.5) * 20;
    const pg = ctx.createLinearGradient(0, y0, 0, y0 + ph);
    pg.addColorStop(0, `rgb(${156 + tone}, ${96 + tone * 0.65}, ${54 + tone * 0.4})`);
    pg.addColorStop(0.5, `rgb(${132 + tone}, ${78 + tone * 0.6}, ${42 + tone * 0.35})`);
    pg.addColorStop(1, `rgb(${108 + tone}, ${62 + tone * 0.5}, ${34 + tone * 0.3})`);
    ctx.fillStyle = pg;
    ctx.fillRect(0, y0, 512, ph);

    // Rich organic timber grain fibers
    for (let i = 0; i < 36; i++) {
      const gy = y0 + (i / 36) * ph;
      ctx.strokeStyle = i % 4 === 0 ? 'rgba(52,26,12,0.28)' : 'rgba(232,174,108,0.12)';
      ctx.lineWidth = 1.2 + rand() * 2.2;
      ctx.beginPath();
      for (let x = 0; x <= 512; x += 24) {
        const wy = gy + Math.sin(x * 0.025 + i * 0.9 + p * 2.3) * 3.5;
        if (x === 0) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();
    }

    // Subtle knot
    if (rand() > 0.3) {
      const kx = 120 + rand() * 280;
      const ky = y0 + ph * (0.35 + rand() * 0.3);
      for (let r = 18; r > 3; r -= 5) {
        ctx.strokeStyle = 'rgba(58,28,12,0.26)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(kx, ky, r * 1.9, r * 0.65, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Deep plank bevel seam + warm specular top edge
    ctx.fillStyle = 'rgba(34,16,8,0.82)';
    ctx.fillRect(0, y0, 512, 6);
    ctx.fillStyle = 'rgba(244,196,136,0.25)';
    ctx.fillRect(0, y0 + 6, 512, 3);

    // Vertical end nails / brass rivets
    for (const nx of [26, 486]) {
      for (const ny of [y0 + ph * 0.28, y0 + ph * 0.72]) {
        ctx.fillStyle = '#2d211d';
        ctx.beginPath();
        ctx.arc(nx, ny, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,222,180,0.35)';
        ctx.beginPath();
        ctx.arc(nx - 1.5, ny - 1.5, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  return finalizeTexture(c, true);
}

function buildRockAmber(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(512);
  const rand = mulberry32(115);

  const bg = ctx.createLinearGradient(0, 0, 0, 512);
  bg.addColorStop(0, '#62412e');
  bg.addColorStop(0.45, '#4c3224');
  bg.addColorStop(1, '#2f1e16');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 512);

  // Layered sedimentary cliff strata with sunlit top bevels & AO under-shadows
  for (let y = 0; y < 512; y += 34 + rand() * 32) {
    const h = 24 + rand() * 36;
    const warm = (rand() - 0.5) * 28;
    const sg = ctx.createLinearGradient(0, y, 0, y + h);
    sg.addColorStop(0, `rgba(${122 + warm}, ${80 + warm * 0.7}, ${54 + warm * 0.45}, 0.72)`);
    sg.addColorStop(0.55, `rgba(${90 + warm}, ${60 + warm * 0.65}, ${42 + warm * 0.45}, 0.62)`);
    sg.addColorStop(1, `rgba(${42 + warm * 0.4}, ${26 + warm * 0.3}, ${18 + warm * 0.2}, 0.68)`);
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= 512; x += 32) {
      ctx.lineTo(x, y + Math.sin(x * (Math.PI * 2 / 512) * 2 + y * 0.08) * 9);
    }
    for (let x = 512; x >= 0; x -= 32) {
      ctx.lineTo(x, y + h + Math.cos(x * (Math.PI * 2 / 512) * 2 + y * 0.07) * 10);
    }
    ctx.closePath();
    ctx.fill();

    // Warm sunlit bevel rim edge on top of stratum
    ctx.strokeStyle = 'rgba(232,172,110,0.28)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = 0; x <= 512; x += 32) {
      const py = y + Math.sin(x * (Math.PI * 2 / 512) * 2 + y * 0.08) * 9;
      if (x === 0) ctx.moveTo(x, py);
      else ctx.lineTo(x, py);
    }
    ctx.stroke();

    // Deep ambient-occlusion overhang shadow beneath stratum
    ctx.strokeStyle = 'rgba(18,10,6,0.45)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let x = 0; x <= 512; x += 32) {
      const py = y + h + Math.cos(x * (Math.PI * 2 / 512) * 2 + y * 0.07) * 10;
      if (x === 0) ctx.moveTo(x, py);
      else ctx.lineTo(x, py);
    }
    ctx.stroke();
  }

  // Angular rock facets, warm lichen dabs & mineral speckles
  for (let i = 0; i < 82; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const w = 18 + rand() * 48;
    const h = 10 + rand() * 24;
    const pick = rand();
    ctx.fillStyle =
      pick > 0.65
        ? 'rgba(198,144,92,0.22)'
        : pick > 0.25
          ? 'rgba(24,14,10,0.30)'
          : 'rgba(112,146,68,0.18)';
    roundRect(ctx, x - w * 0.5, y - h * 0.5, w, h, 6);
    ctx.fill();
  }

  // Lush mossy overhanging lip along the top edge for organic ground-to-cliff transition
  for (let x = 0; x <= 512; x += 18) {
    const drop = 16 + Math.sin(x * 0.09) * 10 + rand() * 22;
    const mg = ctx.createLinearGradient(0, 0, 0, drop + 12);
    mg.addColorStop(0, 'rgba(98,148,54,0.92)');
    mg.addColorStop(0.6, 'rgba(68,108,42,0.75)');
    mg.addColorStop(1, 'rgba(46,72,28,0)');
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.ellipse(x, drop * 0.45, 16 + rand() * 10, drop * 0.68, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Hanging roots/vines dripping from upper edge
  for (let i = 0; i < 16; i++) {
    const x = rand() * 512;
    const len = 70 + rand() * 125;
    ctx.strokeStyle = rand() > 0.4 ? 'rgba(68,104,40,0.7)' : 'rgba(96,62,34,0.55)';
    ctx.lineWidth = 3.5 + rand() * 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.quadraticCurveTo(x + (rand() - 0.5) * 32, len * 0.45, x + (rand() - 0.5) * 24, len);
    ctx.stroke();
  }

  // Vertical crevice cracks with subtle shadow edges
  for (let i = 0; i < 20; i++) {
    let cx = rand() * 512;
    let cy = rand() * 380;
    ctx.strokeStyle = 'rgba(18,9,6,0.52)';
    ctx.lineWidth = 2 + rand() * 2.5;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    for (let s = 0; s < 5; s++) {
      cx += (rand() - 0.5) * 18;
      cy += 20 + rand() * 24;
      ctx.lineTo(cx, cy);
    }
    ctx.stroke();
  }

  return finalizeTexture(c, true);
}

function buildAmberFoliage(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(256);
  const rand = mulberry32(142);
  ctx.fillStyle = '#8e2d14';
  ctx.fillRect(0, 0, 256, 256);

  // Dark interior occlusion pockets for lush layered canopy depth
  for (let i = 0; i < 42; i++) {
    ctx.fillStyle = 'rgba(58,16,8,0.42)';
    ctx.beginPath();
    ctx.arc(rand() * 256, rand() * 256, 14 + rand() * 18, 0, Math.PI * 2);
    ctx.fill();
  }

  const palette = ['#e86826', '#f29f29', '#cc3624', '#ffd04d', '#b5281e', '#ff8234'];
  for (let i = 0; i < 240; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const r = 7 + rand() * 13;
    const col = palette[Math.floor(rand() * palette.length)];
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rand() * Math.PI * 2);
    ctx.fillStyle = col;
    // Scalloped 3-lobe autumn maple leaf cluster
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.15);
    ctx.quadraticCurveTo(r * 0.45, -r * 0.35, r, -r * 0.25);
    ctx.quadraticCurveTo(r * 0.45, r * 0.25, r * 0.5, r * 0.72);
    ctx.quadraticCurveTo(0, r * 0.42, -r * 0.5, r * 0.72);
    ctx.quadraticCurveTo(-r * 0.45, r * 0.25, -r, -r * 0.25);
    ctx.quadraticCurveTo(-r * 0.45, -r * 0.35, 0, -r * 1.15);
    ctx.closePath();
    ctx.fill();
    // Sunlit tip accent on top-layer leaves
    if (i > 165) {
      ctx.fillStyle = 'rgba(255,244,185,0.22)';
      ctx.beginPath();
      ctx.arc(0, -r * 0.4, r * 0.32, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  return finalizeTexture(c, true);
}

function buildGrassSurface(amber: boolean): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(512);
  const rand = mulberry32(amber ? 202 : 203);

  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  if (amber) {
    grad.addColorStop(0, '#5a8f37');
    grad.addColorStop(0.5, '#6da13e');
    grad.addColorStop(1, '#4c7c2e');
  } else {
    grad.addColorStop(0, '#2a6e54');
    grad.addColorStop(0.5, '#378765');
    grad.addColorStop(1, '#215843');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Lush layered mossy patches
  for (let i = 0; i < 90; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const r = 18 + rand() * 44;
    ctx.fillStyle = amber
      ? rand() > 0.68
        ? 'rgba(222,148,54,0.26)'
        : 'rgba(138,196,74,0.22)'
      : 'rgba(84,188,142,0.2)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Stylized grass blades & fallen golden leaves
  for (let i = 0; i < 380; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    ctx.strokeStyle = amber
      ? rand() > 0.86
        ? '#f28b3b'
        : rand() > 0.45
          ? '#a8d45a'
          : '#385e24'
      : rand() > 0.45
        ? '#7ce0b0'
        : '#1a4734';
    ctx.lineWidth = 2.5 + rand() * 1.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rand() - 0.5) * 10, y - 9 - rand() * 10);
    ctx.stroke();
  }

  // Scattered autumn maple petals or wet jade pebbles
  for (let i = 0; i < 42; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    ctx.fillStyle = amber
      ? rand() > 0.5
        ? 'rgba(245,120,42,0.85)'
        : 'rgba(255,204,76,0.85)'
      : 'rgba(160,224,205,0.45)';
    ctx.beginPath();
    ctx.ellipse(x, y, amber ? 7 : 5, amber ? 4 : 3.5, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  return finalizeTexture(c, true);
}

function buildStoneMasonry(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(512);
  const rand = mulberry32(303);
  // Deep damp mossy mortar with strong ambient occlusion
  ctx.fillStyle = '#1f2b2e';
  ctx.fillRect(0, 0, 512, 512);

  const rows = 4;
  const rh = 512 / rows;
  for (let r = 0; r < rows; r++) {
    const cols = 2;
    const cw = 512 / cols;
    const offset = r % 2 === 0 ? 0 : cw * 0.5;
    for (let col = -1; col <= cols; col++) {
      const x = col * cw + offset + 7;
      const y = r * rh + 7;
      const w = cw - 14;
      const h = rh - 14;

      // Strong recessed mortar AO halo around each block
      ctx.fillStyle = 'rgba(10,16,20,0.65)';
      roundRect(ctx, x - 4, y - 4, w + 8, h + 8, 16);
      ctx.fill();

      const shade = 92 + (rand() - 0.5) * 26;
      const sg = ctx.createLinearGradient(x, y, x, y + h);
      sg.addColorStop(0, `rgb(${shade + 22}, ${shade + 34}, ${shade + 38})`);
      sg.addColorStop(0.45, `rgb(${shade + 2}, ${shade + 14}, ${shade + 18})`);
      sg.addColorStop(1, `rgb(${shade - 24}, ${shade - 12}, ${shade - 8})`);
      ctx.fillStyle = sg;
      roundRect(ctx, x, y, w, h, 14);
      ctx.fill();

      // Chiseled outer bevel highlights (top/left lit, bottom/right shaded)
      ctx.strokeStyle = 'rgba(225,252,250,0.34)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x + 12, y + h - 14);
      ctx.lineTo(x + 12, y + 12);
      ctx.lineTo(x + w - 14, y + 12);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(14,24,28,0.48)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(x + w - 6, y + 16);
      ctx.lineTo(x + w - 6, y + h - 8);
      ctx.lineTo(x + 14, y + h - 8);
      ctx.stroke();

      // Carved inner temple relief double-frame
      ctx.strokeStyle = 'rgba(190,242,235,0.22)';
      ctx.lineWidth = 3;
      roundRect(ctx, x + 20, y + 20, w - 40, h - 40, 6);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(18,32,36,0.34)';
      ctx.lineWidth = 2;
      roundRect(ctx, x + 23, y + 23, w - 46, h - 46, 5);
      ctx.stroke();

      // Subtle glowing turquoise carved hairline accent on occasional stones
      if (rand() > 0.62) {
        ctx.save();
        ctx.strokeStyle = 'rgba(80,245,235,0.36)';
        ctx.shadowColor = '#3af2e5';
        ctx.shadowBlur = 8;
        ctx.lineWidth = 2.5;
        const cx = x + w * 0.5;
        const cy = y + h * 0.5;
        ctx.beginPath();
        ctx.moveTo(cx - 26, cy);
        ctx.lineTo(cx, cy - 14);
        ctx.lineTo(cx + 26, cy);
        ctx.lineTo(cx, cy + 14);
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
      }

      // Lush emerald moss creeping across top lip & mortar corners
      if (rand() > 0.22) {
        const mx = x + rand() * (w - 30) + 15;
        const mg = ctx.createLinearGradient(0, y - 4, 0, y + 22);
        mg.addColorStop(0, 'rgba(64,168,108,0.72)');
        mg.addColorStop(1, 'rgba(34,98,64,0)');
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.ellipse(mx, y + 4, 24 + rand() * 36, 12 + rand() * 9, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Fine chiseled hairline crack
      if (rand() > 0.48) {
        ctx.strokeStyle = 'rgba(16,24,28,0.46)';
        ctx.lineWidth = 2;
        const cx = x + 36 + rand() * (w - 72);
        ctx.beginPath();
        ctx.moveTo(cx, y + 8);
        ctx.lineTo(cx + (rand() - 0.5) * 20, y + h * 0.45);
        ctx.lineTo(cx + (rand() - 0.5) * 24, y + h * 0.8);
        ctx.stroke();
      }

      // Stone grain speckles
      for (let s = 0; s < 32; s++) {
        ctx.fillStyle = rand() > 0.45 ? 'rgba(255,255,255,0.09)' : 'rgba(12,20,24,0.22)';
        ctx.beginPath();
        ctx.arc(x + 10 + rand() * (w - 20), y + 10 + rand() * (h - 20), 1.4 + rand() * 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  return finalizeTexture(c, true);
}

function buildCedarLacquer(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(512);
  const rand = mulberry32(380);
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#441a2e');
  grad.addColorStop(0.5, '#331223');
  grad.addColorStop(1, '#240c1a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle horizontal lacquered planks
  for (let p = 0; p < 4; p++) {
    const y0 = p * 128;
    ctx.fillStyle = 'rgba(18,6,14,0.85)';
    ctx.fillRect(0, y0, 512, 6);
    ctx.fillStyle = 'rgba(244,120,165,0.18)';
    ctx.fillRect(0, y0 + 6, 512, 3);
    for (let i = 0; i < 18; i++) {
      ctx.strokeStyle = rand() > 0.5 ? 'rgba(140,42,78,0.22)' : 'rgba(22,8,18,0.28)';
      ctx.lineWidth = 2;
      const gy = y0 + 12 + i * 6.2;
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(170, gy + (rand() - 0.5) * 6, 340, gy + (rand() - 0.5) * 6, 512, gy);
      ctx.stroke();
    }
  }
  // Subtle gold corner studs
  for (let y = 64; y < 512; y += 128) {
    for (const x of [24, 488]) {
      ctx.fillStyle = '#e0a94c';
      ctx.beginPath();
      ctx.arc(x, y, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return finalizeTexture(c, true);
}

function buildTwilightRunes(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(512);
  const rand = mulberry32(404);
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#322254');
  grad.addColorStop(0.5, '#241840');
  grad.addColorStop(1, '#140e28');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Carved stone shrine grid with recessed AO & subtle rim bevels
  for (let i = 0; i <= 512; i += 128) {
    ctx.strokeStyle = 'rgba(10,6,22,0.72)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(170,122,248,0.28)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(i + 4, 0);
    ctx.lineTo(i + 4, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i + 4);
    ctx.lineTo(512, i + 4);
    ctx.stroke();
  }

  // Luminous side pilaster glyphs
  ctx.save();
  ctx.strokeStyle = 'rgba(90,242,255,0.62)';
  ctx.shadowColor = '#53f3ff';
  ctx.shadowBlur = 10;
  ctx.lineWidth = 3.5;
  for (const gx of [42, 470]) {
    for (let gy = 54; gy <= 454; gy += 80) {
      ctx.beginPath();
      ctx.moveTo(gx - 12, gy);
      ctx.lineTo(gx, gy - 16);
      ctx.lineTo(gx + 12, gy);
      ctx.lineTo(gx, gy + 16);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(gx, gy - 26);
      ctx.lineTo(gx, gy + 26);
      ctx.stroke();
    }
  }
  ctx.restore();

  // Mystic dust speckles
  for (let i = 0; i < 95; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(220,145,255,0.26)' : 'rgba(98,242,255,0.24)';
    ctx.beginPath();
    ctx.arc(rand() * 512, rand() * 512, 1.4 + rand() * 2.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Glowing ornamental diamond sakura spirit emblem
  ctx.save();
  ctx.translate(256, 256);
  ctx.strokeStyle = '#e066ff';
  ctx.shadowColor = '#d94dff';
  ctx.shadowBlur = 18;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(0, -155);
  ctx.lineTo(155, 0);
  ctx.lineTo(0, 155);
  ctx.lineTo(-155, 0);
  ctx.closePath();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255,190,248,0.45)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, -132);
  ctx.lineTo(132, 0);
  ctx.lineTo(0, 132);
  ctx.lineTo(-132, 0);
  ctx.closePath();
  ctx.stroke();

  ctx.strokeStyle = '#53f3ff';
  ctx.shadowColor = '#53f3ff';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(0, 0, 82, 0, Math.PI * 2);
  ctx.stroke();

  // Five-petal glowing sakura spirit core
  ctx.shadowBlur = 14;
  ctx.fillStyle = 'rgba(255,210,248,0.92)';
  for (let a = 0; a < 5; a++) {
    ctx.save();
    ctx.rotate((a * Math.PI * 2) / 5);
    ctx.beginPath();
    ctx.moveTo(0, -64);
    ctx.quadraticCurveTo(22, -26, 0, -10);
    ctx.quadraticCurveTo(-22, -26, 0, -64);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#fff9d6';
  ctx.beginPath();
  ctx.arc(0, 0, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  return finalizeTexture(c, true);
}

function buildIronRivets(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(512);
  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, '#44424c');
  grad.addColorStop(0.5, '#2f2d36');
  grad.addColorStop(1, '#1d1b22');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle brushed metal scratches & heat-scorch patina
  const rand = mulberry32(490);
  for (let i = 0; i < 160; i++) {
    ctx.strokeStyle = rand() > 0.45 ? 'rgba(255,218,178,0.08)' : 'rgba(0,0,0,0.26)';
    ctx.lineWidth = 1.2 + rand() * 1.4;
    const y = rand() * 512;
    ctx.beginPath();
    ctx.moveTo(rand() * 100, y);
    ctx.lineTo(390 + rand() * 122, y + (rand() - 0.5) * 9);
    ctx.stroke();
  }

  // Warm orange forge reflection along lower edge of each plate quadrant
  for (const py of [246, 504]) {
    const fg = ctx.createLinearGradient(0, py - 48, 0, py);
    fg.addColorStop(0, 'rgba(255,104,24,0)');
    fg.addColorStop(1, 'rgba(255,112,32,0.16)');
    ctx.fillStyle = fg;
    ctx.fillRect(0, py - 48, 512, 48);
  }

  // Heavy beveled plate frame
  ctx.strokeStyle = '#121016';
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, 498, 498);
  ctx.strokeStyle = 'rgba(255,186,120,0.26)';
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 18, 476, 476);

  // Recessed cross seams with specular bevel lip
  ctx.fillStyle = '#121016';
  ctx.fillRect(0, 248, 512, 16);
  ctx.fillRect(248, 0, 16, 512);
  ctx.fillStyle = 'rgba(235,230,245,0.2)';
  ctx.fillRect(0, 264, 512, 3);
  ctx.fillRect(264, 0, 3, 512);

  // Dome rivets along outer & center seams with rust rings + crisp highlights
  const drawRivet = (rx: number, ry: number) => {
    ctx.fillStyle = 'rgba(130,52,24,0.34)';
    ctx.beginPath();
    ctx.arc(rx, ry, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#121016';
    ctx.beginPath();
    ctx.arc(rx, ry, 9.5, 0, Math.PI * 2);
    ctx.fill();
    const rg = ctx.createRadialGradient(rx - 2.5, ry - 2.5, 1, rx, ry, 8);
    rg.addColorStop(0, '#c8c4d0');
    rg.addColorStop(0.55, '#686470');
    rg.addColorStop(1, '#26232a');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(rx, ry, 7.2, 0, Math.PI * 2);
    ctx.fill();
  };
  for (let i = 36; i <= 476; i += 64) {
    drawRivet(i, 32);
    drawRivet(i, 480);
    drawRivet(32, i);
    drawRivet(480, i);
    if (Math.abs(i - 256) > 36) {
      drawRivet(i, 232);
      drawRivet(i, 280);
    }
  }
  return finalizeTexture(c, true);
}

function buildObsidianMagma(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(512);
  const rand = mulberry32(505);
  ctx.fillStyle = '#1a141b';
  ctx.fillRect(0, 0, 512, 512);

  // Cracked angular basalt plates
  for (let i = 0; i < 60; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const w = 36 + rand() * 68;
    const h = 28 + rand() * 58;
    ctx.fillStyle = `rgba(${38 + rand() * 20}, ${30 + rand() * 14}, ${38 + rand() * 18}, 0.72)`;
    roundRect(ctx, x - w * 0.5, y - h * 0.5, w, h, 8);
    ctx.fill();
  }

  // Thin crisp glowing magma veins (looks awesome with UnrealBloom!)
  const drawCrack = (sx: number, sy: number, ex: number, ey: number, width: number) => {
    ctx.save();
    ctx.strokeStyle = '#ff4411';
    ctx.shadowColor = '#ff7b24';
    ctx.shadowBlur = 16;
    ctx.lineWidth = width * 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    const steps = 7;
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      ctx.lineTo(sx + (ex - sx) * t + (rand() - 0.5) * 44, sy + (ey - sy) * t + (rand() - 0.5) * 44);
    }
    ctx.lineTo(ex, ey);
    ctx.stroke();

    ctx.strokeStyle = '#ffdf70';
    ctx.shadowBlur = 0;
    ctx.lineWidth = width * 0.65;
    ctx.stroke();
    ctx.restore();
  };

  drawCrack(0, 96, 512, 224, 5.5);
  drawCrack(110, 0, 350, 512, 4.5);
  drawCrack(0, 415, 480, 340, 4);
  drawCrack(415, 0, 175, 512, 3.5);

  ctx.strokeStyle = 'rgba(255,104,36,0.34)';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 504, 504);

  return finalizeTexture(c, true);
}

function buildCelestialGold(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(512);
  const rand = mulberry32(601);
  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, '#faf6ff');
  grad.addColorStop(0.5, '#e2dcfb');
  grad.addColorStop(1, '#c8c4f2');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Polished ivory-pearl marble veins
  for (let i = 0; i < 12; i++) {
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(205,176,104,0.22)' : 'rgba(130,126,204,0.2)';
    ctx.lineWidth = 2 + (i % 3) * 2.2;
    ctx.beginPath();
    ctx.moveTo(0, i * 44);
    ctx.bezierCurveTo(170, i * 44 + 42, 340, i * 44 - 38, 512, i * 44 + 20);
    ctx.stroke();
  }

  // Subtle gold dust sheen speckles
  for (let i = 0; i < 65; i++) {
    ctx.fillStyle = 'rgba(255,232,148,0.28)';
    ctx.beginPath();
    ctx.arc(rand() * 512, rand() * 512, 1 + rand() * 2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crisp beveled antique gold filigree frame
  ctx.strokeStyle = '#9f6e1c';
  ctx.lineWidth = 26;
  ctx.strokeRect(13, 13, 486, 486);
  ctx.strokeStyle = '#d9a43b';
  ctx.lineWidth = 14;
  ctx.strokeRect(14, 14, 484, 484);
  ctx.strokeStyle = '#fff0a8';
  ctx.lineWidth = 5;
  ctx.strokeRect(26, 26, 460, 460);
  ctx.strokeStyle = 'rgba(182,130,34,0.62)';
  ctx.lineWidth = 4;
  ctx.strokeRect(48, 48, 416, 416);

  // Corner star medallions with diamond frames
  for (const [cx, cy] of [
    [48, 48],
    [464, 48],
    [48, 464],
    [464, 464],
  ]) {
    ctx.fillStyle = '#9f6e1c';
    ctx.beginPath();
    ctx.arc(cx, cy, 24, 0, Math.PI * 2);
    ctx.fill();
    drawFourPointStar(ctx, cx, cy, 21, 7, '#ffe685');
  }

  // Center celestial astrolabe compass with radial degree ticks
  ctx.save();
  ctx.translate(256, 256);
  ctx.strokeStyle = 'rgba(195,140,38,0.72)';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(0, 0, 114, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,238,158,0.72)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 90, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const len = i % 3 === 0 ? 16 : 9;
    ctx.strokeStyle = 'rgba(205,150,42,0.62)';
    ctx.lineWidth = i % 3 === 0 ? 3.5 : 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * (96), Math.sin(a) * (96));
    ctx.lineTo(Math.cos(a) * (96 + len), Math.sin(a) * (96 + len));
    ctx.stroke();
  }
  drawFourPointStar(ctx, 0, 0, 82, 18, 'rgba(245,197,66,0.68)');
  drawFourPointStar(ctx, 0, 0, 44, 12, 'rgba(255,246,196,0.75)');
  ctx.restore();

  return finalizeTexture(c, true);
}

function buildWallJump(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(512);
  const grad = ctx.createLinearGradient(0, 0, 512, 0);
  grad.addColorStop(0, '#2a3647');
  grad.addColorStop(0.5, '#3b4c63');
  grad.addColorStop(1, '#263242');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Horizontal grip grooves
  for (let y = 0; y < 512; y += 48) {
    ctx.fillStyle = '#1b2430';
    ctx.fillRect(0, y, 512, 12);
    ctx.fillStyle = '#5c7491';
    ctx.fillRect(0, y + 12, 512, 5);
  }

  // Bright amber upward chevrons so wall-jump walls pop cleanly in 2.5D!
  ctx.strokeStyle = '#ffbc42';
  ctx.shadowColor = '#ff8c1a';
  ctx.shadowBlur = 16;
  ctx.lineWidth = 18;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const y of [136, 268, 400]) {
    ctx.beginPath();
    ctx.moveTo(128, y + 48);
    ctx.lineTo(256, y - 42);
    ctx.lineTo(384, y + 48);
    ctx.stroke();
  }
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#ffd98a';
  ctx.lineWidth = 10;
  ctx.strokeRect(6, 6, 500, 500);

  return finalizeTexture(c, true);
}

function buildConveyor(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(512);
  ctx.fillStyle = '#202229';
  ctx.fillRect(0, 0, 512, 512);

  // Metallic slats
  for (let x = 0; x < 512; x += 64) {
    ctx.fillStyle = '#2c303a';
    ctx.fillRect(x + 4, 34, 56, 444);
    ctx.fillStyle = '#14161b';
    ctx.fillRect(x, 34, 6, 444);
  }

  // Hazard caution trim strips top & bottom (visible in 2.5D side-view!)
  ctx.fillStyle = '#f2b705';
  ctx.fillRect(0, 0, 512, 34);
  ctx.fillRect(0, 478, 512, 34);
  ctx.fillStyle = '#1b1d24';
  for (let x = 0; x < 512; x += 64) {
    ctx.fillRect(x, 0, 32, 34);
    ctx.fillRect(x, 478, 32, 34);
  }

  // Glowing horizontal right-arrow chevrons for clear scroll direction!
  ctx.strokeStyle = '#ff9824';
  ctx.shadowColor = '#ff7300';
  ctx.shadowBlur = 14;
  ctx.lineWidth = 22;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const x of [96, 256, 416]) {
    ctx.beginPath();
    ctx.moveTo(x - 42, 140);
    ctx.lineTo(x + 42, 256);
    ctx.lineTo(x - 42, 372);
    ctx.stroke();
  }
  ctx.shadowBlur = 0;

  return finalizeTexture(c, true);
}

/** Realistic dark-teal reflective water (ZERO loud cyan cartoon swirls!) */
function buildWater(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(512);
  const rand = mulberry32(606);
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#103b4a');
  grad.addColorStop(0.5, '#175463');
  grad.addColorStop(1, '#0e3442');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Soft horizontal shimmering ripple streaks
  for (let i = 0; i < 120; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const w = 38 + rand() * 96;
    const h = 2 + rand() * 5;
    ctx.fillStyle = rand() > 0.35 ? 'rgba(130,214,224,0.12)' : 'rgba(220,248,255,0.14)';
    roundRect(ctx, x, y, w, h, h * 0.5);
    ctx.fill();
    if (x + w > 512) {
      roundRect(ctx, x - 512, y, w, h, h * 0.5);
      ctx.fill();
    }
  }
  return finalizeTexture(c, true);
}

/** Silky blue-teal shimmering vertical waterfall streaks */
function buildWaterfall(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(512);
  const rand = mulberry32(607);
  const grad = ctx.createLinearGradient(0, 0, 512, 0);
  grad.addColorStop(0, 'rgba(64,174,196,0.22)');
  grad.addColorStop(0.18, 'rgba(110,218,232,0.68)');
  grad.addColorStop(0.5, 'rgba(205,250,255,0.88)');
  grad.addColorStop(0.82, 'rgba(110,218,232,0.68)');
  grad.addColorStop(1, 'rgba(64,174,196,0.22)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Seamless vertical silk streaks
  for (let i = 0; i < 84; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const w = 4 + rand() * 14;
    const h = 80 + rand() * 170;
    const sg = ctx.createLinearGradient(0, y, 0, y + h);
    sg.addColorStop(0, 'rgba(255,255,255,0)');
    sg.addColorStop(0.35, rand() > 0.3 ? 'rgba(235,253,255,0.52)' : 'rgba(130,238,248,0.42)');
    sg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sg;
    ctx.fillRect(x, y, w, h);
    if (y + h > 512) ctx.fillRect(x, y - 512, w, h);
  }
  return finalizeTexture(c, true);
}

/** Rich glowing molten magma river with smooth flowing amber/crimson veins (no polka-dots!) */
function buildLava(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(512);
  const rand = mulberry32(707);
  const bg = ctx.createLinearGradient(0, 0, 0, 512);
  bg.addColorStop(0, '#5a1308');
  bg.addColorStop(0.5, '#8c220a');
  bg.addColorStop(1, '#4f1006');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 512);

  // Flowing horizontal molten magma rivers
  for (let i = 0; i < 42; i++) {
    const y = rand() * 512;
    const h = 14 + rand() * 34;
    const g = ctx.createLinearGradient(0, y - h * 0.5, 0, y + h * 0.5);
    g.addColorStop(0, 'rgba(255,95,24,0)');
    g.addColorStop(0.5, rand() > 0.35 ? 'rgba(255,132,32,0.72)' : 'rgba(255,212,92,0.68)');
    g.addColorStop(1, 'rgba(255,95,24,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, y - h * 0.5);
    for (let x = 0; x <= 512; x += 32) {
      ctx.lineTo(x, y - h * 0.5 + Math.sin(x * 0.025 + i * 1.1) * 14);
    }
    for (let x = 512; x >= 0; x -= 32) {
      ctx.lineTo(x, y + h * 0.5 + Math.sin(x * 0.025 + i * 1.1) * 14);
    }
    ctx.closePath();
    ctx.fill();
  }

  // Soft glowing core highlights
  for (let i = 0; i < 24; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const rx = 45 + rand() * 85;
    const ry = 8 + rand() * 16;
    const g = ctx.createRadialGradient(x, y, 2, x, y, rx);
    g.addColorStop(0, 'rgba(255,232,128,0.62)');
    g.addColorStop(0.5, 'rgba(255,112,24,0.28)');
    g.addColorStop(1, 'rgba(120,20,8,0)');
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  return finalizeTexture(c, true);
}

/** Silky vertical molten lava waterfall streaks (seamless & bloom-ready) */
function buildLavaWaterfall(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(512);
  const rand = mulberry32(733);
  const grad = ctx.createLinearGradient(0, 0, 512, 0);
  grad.addColorStop(0, 'rgba(140,22,8,0.5)');
  grad.addColorStop(0.18, 'rgba(235,74,16,0.88)');
  grad.addColorStop(0.5, 'rgba(255,196,68,0.96)');
  grad.addColorStop(0.82, 'rgba(235,74,16,0.88)');
  grad.addColorStop(1, 'rgba(140,22,8,0.5)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 72; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const w = 5 + rand() * 14;
    const h = 95 + rand() * 185;
    const sg = ctx.createLinearGradient(0, y, 0, y + h);
    sg.addColorStop(0, 'rgba(255,215,96,0)');
    sg.addColorStop(0.4, rand() > 0.3 ? 'rgba(255,232,128,0.58)' : 'rgba(255,96,18,0.55)');
    sg.addColorStop(1, 'rgba(255,140,32,0)');
    ctx.fillStyle = sg;
    ctx.fillRect(x, y, w, h);
    if (y + h > 512) ctx.fillRect(x, y - 512, w, h);
  }
  return finalizeTexture(c, true);
}

// ---------- Subtle PBR Relief Bump Maps ----------

function buildRockBump(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(256);
  const rand = mulberry32(811);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 22) {
    ctx.fillStyle = `rgb(${95 + rand() * 70},${95 + rand() * 70},${95 + rand() * 70})`;
    ctx.fillRect(0, y, 256, 14 + rand() * 10);
  }
  for (let i = 0; i < 180; i++) {
    const v = 50 + Math.floor(rand() * 165);
    ctx.fillStyle = `rgba(${v},${v},${v},0.45)`;
    ctx.beginPath();
    ctx.arc(rand() * 256, rand() * 256, 3 + rand() * 12, 0, Math.PI * 2);
    ctx.fill();
  }
  return finalizeTexture(c, true, false);
}

function buildStoneBump(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(256);
  ctx.fillStyle = '#c8c8c8';
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = '#202020';
  for (let r = 0; r < 4; r++) {
    const y = r * 64;
    ctx.fillRect(0, y, 256, 6);
    const off = r % 2 === 0 ? 0 : 64;
    ctx.fillRect(off, y, 6, 64);
    ctx.fillRect((off + 128) % 256, y, 6, 64);
  }
  return finalizeTexture(c, true, false);
}

function buildWoodBump(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(256);
  const rand = mulberry32(822);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  for (let p = 0; p < 4; p++) {
    const y0 = p * 64;
    ctx.fillStyle = '#1f1f1f';
    ctx.fillRect(0, y0, 256, 4);
    for (let i = 0; i < 18; i++) {
      const v = 100 + Math.floor(rand() * 65);
      ctx.strokeStyle = `rgb(${v},${v},${v})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, y0 + 6 + i * 3.1);
      ctx.lineTo(256, y0 + 6 + i * 3.1 + (rand() - 0.5) * 4);
      ctx.stroke();
    }
  }
  return finalizeTexture(c, true, false);
}

function buildIronBump(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(256);
  ctx.fillStyle = '#8c8c8c';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#181818';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 248, 248);
  ctx.fillStyle = '#181818';
  ctx.fillRect(0, 124, 256, 8);
  ctx.fillRect(124, 0, 8, 256);
  for (let i = 18; i <= 238; i += 32) {
    for (const [rx, ry] of [
      [i, 16],
      [i, 240],
      [16, i],
      [240, i],
    ]) {
      const rg = ctx.createRadialGradient(rx - 1, ry - 1, 1, rx, ry, 6);
      rg.addColorStop(0, '#f5f5f5');
      rg.addColorStop(1, '#262626');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(rx, ry, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return finalizeTexture(c, true, false);
}

// ---------- Biome Deluxe Props & Sprites ----------

/** Lush hanging emerald ivy/vine curtain for W2 stone aqueduct arches */
function buildVineCurtain(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(256);
  ctx.clearRect(0, 0, 256, 256);
  const rand = mulberry32(920);
  const strands = 9;
  for (let s = 0; s < strands; s++) {
    const sx = (s + 0.5) * (256 / strands) + (rand() - 0.5) * 12;
    const maxLen = 115 + rand() * 130;
    ctx.strokeStyle = '#1f5e3e';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(sx, 0);
    for (let y = 16; y <= maxLen; y += 22) {
      ctx.lineTo(sx + Math.sin(y * 0.06 + s * 1.4) * 9, y);
    }
    ctx.stroke();

    // Lush emerald heart-shaped leaves along each hanging vine
    for (let y = 12; y < maxLen - 6; y += 16 + rand() * 10) {
      const vx = sx + Math.sin(y * 0.06 + s * 1.4) * 9;
      const side = rand() > 0.5 ? 1 : -1;
      const lr = 7 + rand() * 7;
      ctx.save();
      ctx.translate(vx + side * 6, y);
      ctx.rotate(side * (0.45 + rand() * 0.45));
      ctx.fillStyle = rand() > 0.35 ? '#2f9e66' : '#58d68d';
      ctx.beginPath();
      ctx.ellipse(0, 0, lr * 1.25, lr * 0.65, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Tiny glowing aqua spirit blossom at tip of select vines
    if (rand() > 0.58) {
      const tx = sx + Math.sin(maxLen * 0.06 + s * 1.4) * 9;
      ctx.fillStyle = '#a8fff6';
      ctx.beginPath();
      ctx.arc(tx, maxLen, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return finalizeTexture(c, false);
}

/** Glowing carved turquoise glyphs on mossy temple monoliths (W2) */
function buildRuneMonolith(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(256);
  const bg = ctx.createLinearGradient(0, 0, 0, 256);
  bg.addColorStop(0, '#3a575b');
  bg.addColorStop(0.5, '#2b4348');
  bg.addColorStop(1, '#1d2f34');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(20,34,38,0.65)';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 236, 236);

  ctx.save();
  ctx.strokeStyle = '#58fff4';
  ctx.shadowColor = '#28f0e4';
  ctx.shadowBlur = 16;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Top wave diamond rune
  ctx.beginPath();
  ctx.moveTo(128, 36);
  ctx.lineTo(166, 68);
  ctx.lineTo(128, 100);
  ctx.lineTo(90, 68);
  ctx.closePath();
  ctx.stroke();

  // Center pillar rune
  ctx.beginPath();
  ctx.moveTo(128, 114);
  ctx.lineTo(128, 224);
  ctx.moveTo(84, 146);
  ctx.lineTo(128, 126);
  ctx.lineTo(172, 146);
  ctx.moveTo(96, 188);
  ctx.lineTo(160, 188);
  ctx.stroke();
  ctx.restore();

  return finalizeTexture(c, false);
}

/** Crisp painted autumn maple leaf sprite for W1 ambient breeze */
function buildMapleLeaf(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(64);
  ctx.clearRect(0, 0, 64, 64);
  ctx.save();
  ctx.translate(32, 34);
  const g = ctx.createLinearGradient(0, -24, 0, 20);
  g.addColorStop(0, '#fff2b2');
  g.addColorStop(0.5, '#ffaa4a');
  g.addColorStop(1, '#f05528');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, -26);
  ctx.lineTo(7, -10);
  ctx.lineTo(24, -12);
  ctx.lineTo(13, 0);
  ctx.lineTo(20, 12);
  ctx.lineTo(4, 10);
  ctx.lineTo(2, 22);
  ctx.lineTo(-2, 22);
  ctx.lineTo(-4, 10);
  ctx.lineTo(-20, 12);
  ctx.lineTo(-13, 0);
  ctx.lineTo(-24, -12);
  ctx.lineTo(-7, -10);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  return finalizeTexture(c, false);
}

/** Delicate notched pink sakura petal sprite for W3 twilight breeze */
function buildSakuraPetal(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(64);
  ctx.clearRect(0, 0, 64, 64);
  ctx.save();
  ctx.translate(32, 34);
  const g = ctx.createRadialGradient(0, 4, 2, 0, -4, 26);
  g.addColorStop(0, '#fff4fa');
  g.addColorStop(0.6, '#ffc2e8');
  g.addColorStop(1, '#ff7bc4');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, 22);
  ctx.bezierCurveTo(22, 12, 24, -16, 8, -22);
  ctx.lineTo(0, -14);
  ctx.lineTo(-8, -22);
  ctx.bezierCurveTo(-24, -16, -22, 12, 0, 22);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  return finalizeTexture(c, false);
}

/** Frothy churning waterfall foam puff for W2 cascade bases */
function buildFoamMist(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(128);
  ctx.clearRect(0, 0, 128, 128);
  const rand = mulberry32(931);
  for (let i = 0; i < 16; i++) {
    const x = 64 + (rand() - 0.5) * 44;
    const y = 64 + (rand() - 0.5) * 28;
    const r = 18 + rand() * 24;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, 'rgba(255,255,255,0.88)');
    g.addColorStop(0.55, 'rgba(210,252,255,0.42)');
    g.addColorStop(1, 'rgba(200,250,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  return finalizeTexture(c, false);
}

function buildConfettiPiece(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(32);
  ctx.clearRect(0, 0, 32, 32);
  ctx.fillStyle = '#ffffff';
  roundRect(ctx, 4, 8, 24, 16, 4);
  ctx.fill();
  return finalizeTexture(c, false);
}

// ---------- Crash-Style Chunky Crates ----------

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

  for (let i = 0; i < 4; i++) {
    const y = i * 64;
    ctx.fillStyle = plankDark;
    ctx.fillRect(0, y, 256, 4);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(0, y + 4, 256, 3);
  }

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

  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 34;
  ctx.strokeRect(17, 17, 222, 222);

  ctx.strokeStyle = 'rgba(0,0,0,0.38)';
  ctx.lineWidth = 5;
  ctx.strokeRect(35, 35, 186, 186);

  ctx.strokeStyle = highlightColor;
  ctx.lineWidth = 4;
  ctx.strokeRect(5, 5, 246, 246);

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
    ctx.fillStyle = 'rgba(255,255,255,0.48)';
    ctx.beginPath();
    ctx.arc(nx - 2, ny - 2, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function buildCrateWood(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(256);
  drawCrateBase(ctx, '#c8803c', '#8e511e', '#9c5b24', '#f4c47e', true);
  return finalizeTexture(c, false);
}

function buildCrateBounce(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(256);
  drawCrateBase(ctx, '#d48d3f', '#8c531b', '#1fa19c', '#ffe285', false);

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

  ctx.fillStyle = '#1f1616';
  ctx.fillRect(28, 86, 200, 84);
  ctx.strokeStyle = '#ffcb3d';
  ctx.lineWidth = 4;
  ctx.strokeRect(28, 86, 200, 84);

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

  ctx.fillStyle = '#142618';
  ctx.fillRect(26, 86, 204, 84);
  ctx.strokeStyle = '#c8ff3d';
  ctx.lineWidth = 4;
  ctx.strokeRect(26, 86, 204, 84);

  ctx.fillStyle = '#b9ff4a';
  for (let x = 32; x < 220; x += 28) {
    ctx.fillRect(x, 42, 12, 14);
    ctx.fillRect(x, 200, 12, 14);
  }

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
  grad.addColorStop(0, '#96a2b0');
  grad.addColorStop(0.5, '#687482');
  grad.addColorStop(1, '#4c5664');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#3b4550';
  ctx.lineWidth = 24;
  ctx.strokeRect(18, 18, 220, 220);

  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath();
  ctx.moveTo(40, 256);
  ctx.lineTo(130, 0);
  ctx.lineTo(175, 0);
  ctx.lineTo(85, 256);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#c0ccd8';
  ctx.lineWidth = 4;
  ctx.strokeRect(34, 34, 188, 188);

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
      ctx.fillStyle = '#d4dee8';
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

  ctx.fillStyle = '#1d2d1f';
  roundRect(ctx, 46, 46, 164, 164, 18);
  ctx.fill();
  ctx.strokeStyle = '#b9ff4a';
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.font = '900 132px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#0f1f10';
  ctx.fillText('!', 132, 136);
  ctx.fillStyle = '#ffe44d';
  ctx.fillText('!', 128, 132);

  return finalizeTexture(c, false);
}

// ---------- Barrel & Serrated Sawblade ----------

function buildBarrelWood(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(256);
  ctx.fillStyle = '#8b5226';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 8; i++) {
    const x = i * 32;
    const tone = i % 2 === 0 ? 14 : -10;
    ctx.fillStyle = `rgb(${144 + tone}, ${84 + tone * 0.6}, ${38 + tone * 0.35})`;
    ctx.fillRect(x, 0, 32, 256);
    ctx.fillStyle = 'rgba(38,18,6,0.72)';
    ctx.fillRect(x, 0, 3, 256);
  }

  // Brushed gold/bronze barrel hoops
  for (const hy of [22, 206]) {
    const g = ctx.createLinearGradient(0, hy, 0, hy + 28);
    g.addColorStop(0, '#ffd466');
    g.addColorStop(0.5, '#c98828');
    g.addColorStop(1, '#784e12');
    ctx.fillStyle = g;
    ctx.fillRect(0, hy, 256, 28);
    for (let x = 16; x < 256; x += 32) {
      ctx.fillStyle = '#fff0b3';
      ctx.beginPath();
      ctx.arc(x, hy + 14, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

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

function buildSawBlade(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(256);
  ctx.clearRect(0, 0, 256, 256);
  ctx.save();
  ctx.translate(128, 128);

  // Gleaming radial metallic disc
  const g = ctx.createRadialGradient(0, 0, 12, 0, 0, 110);
  g.addColorStop(0, '#444b54');
  g.addColorStop(0.28, '#cbd5e1');
  g.addColorStop(0.65, '#94a3b8');
  g.addColorStop(0.88, '#e2e8f0');
  g.addColorStop(1, '#ff4d4d');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, 108, 0, Math.PI * 2);
  ctx.fill();

  // Subtle radial spin streaks
  for (let i = 0; i < 16; i++) {
    ctx.save();
    ctx.rotate((i / 16) * Math.PI * 2);
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,255,255,0.28)' : 'rgba(30,41,59,0.22)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(32, 0);
    ctx.lineTo(96, 12);
    ctx.stroke();
    ctx.restore();
  }

  // Danger crimson ring
  ctx.strokeStyle = '#ef233c';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(0, 0, 96, 0, Math.PI * 2);
  ctx.stroke();

  // Inner dark metallic hub + bolts
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(0, 0, 32, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.fillStyle = '#ff6b4a';
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 20, Math.sin(a) * 20, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  return finalizeTexture(c, false);
}

// ---------- Atmospheric & Particle Sprites ----------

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

function buildGodRay(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(256);
  ctx.clearRect(0, 0, 256, 256);
  const hg = ctx.createLinearGradient(0, 0, 256, 0);
  hg.addColorStop(0, 'rgba(255,255,255,0)');
  hg.addColorStop(0.32, 'rgba(255,248,220,0.42)');
  hg.addColorStop(0.5, 'rgba(255,252,235,0.85)');
  hg.addColorStop(0.68, 'rgba(255,248,220,0.42)');
  hg.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = hg;
  ctx.fillRect(0, 0, 256, 256);

  // Fade top and bottom smoothly via destination-in mask
  ctx.globalCompositeOperation = 'destination-in';
  const vg = ctx.createLinearGradient(0, 0, 0, 256);
  vg.addColorStop(0, 'rgba(255,255,255,0.95)');
  vg.addColorStop(0.55, 'rgba(255,255,255,0.52)');
  vg.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, 256, 256);
  ctx.globalCompositeOperation = 'source-over';
  return finalizeTexture(c, false);
}

function buildMistPuff(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(128);
  ctx.clearRect(0, 0, 128, 128);
  const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  g.addColorStop(0, 'rgba(255,255,255,0.82)');
  g.addColorStop(0.5, 'rgba(255,255,255,0.34)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return finalizeTexture(c, false);
}

export function getWorldTextures(): WorldTextureSet {
  if (cachedTextures) return cachedTextures;

  const crateIron = buildCrateIron();
  const set: WorldTextureSet = {
    woodGrain: buildWoodGrain(),
    rockAmber: buildRockAmber(),
    amberFoliage: buildAmberFoliage(),
    grassAmber: buildGrassSurface(true),
    grassMoss: buildGrassSurface(false),
    stoneMasonry: buildStoneMasonry(),
    cedarLacquer: buildCedarLacquer(),
    twilightRunes: buildTwilightRunes(),
    ironRivets: buildIronRivets(),
    obsidianMagma: buildObsidianMagma(),
    celestialGold: buildCelestialGold(),
    wallJump: buildWallJump(),
    conveyor: buildConveyor(),
    water: buildWater(),
    waterfall: buildWaterfall(),
    lava: buildLava(),
    lavaWaterfall: buildLavaWaterfall(),
    rockBump: buildRockBump(),
    stoneBump: buildStoneBump(),
    woodBump: buildWoodBump(),
    ironBump: buildIronBump(),
    vineCurtain: buildVineCurtain(),
    runeMonolith: buildRuneMonolith(),
    mapleLeaf: buildMapleLeaf(),
    sakuraPetal: buildSakuraPetal(),
    foamMist: buildFoamMist(),
    confettiPiece: buildConfettiPiece(),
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
    sawBlade: buildSawBlade(),
    softParticle: buildSoftParticle(),
    starParticle: buildStarParticle(),
    ringParticle: buildRingParticle(),
    godRay: buildGodRay(),
    mistPuff: buildMistPuff(),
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
