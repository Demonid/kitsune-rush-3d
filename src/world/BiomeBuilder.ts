import * as THREE from 'three';
import type { BiomeId } from '../types';
import { getWorldTextures } from './WorldTextures';

export interface BiomeEnvHandle {
  update: (
    dt: number,
    time: number,
    playerPos: THREE.Vector3 | { x: number; y: number; z: number }
  ) => void;
  dispose: () => void;
}

interface BiomeConfig {
  skyTop: string;
  skyMid: string;
  skyHorizon: string;
  skyLow: string;
  fogColor: number;
  fogNear: number;
  fogFar: number;
  sunColor: number;
  sunIntensity: number;
  sunPos: [number, number, number];
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  rimColor: number;
  rimIntensity: number;
  farMountainColor: number;
  midMountainColor: number;
  particleColor: number;
  particleCount: number;
  particleSpeedX: number;
  particleSpeedY: number;
  particleSize: number;
  hasStars: boolean;
  hasAurora: boolean;
  hasCrescent: boolean;
  celestialColor: string;
  celestialX: number;
  celestialY: number;
  godRayColor: number;
  godRayOpacity: number;
  liquidKind: 'water' | 'lava' | 'cloud' | 'mist';
  liquidY: number;
  mistBandColor: number;
}

const BIOME_CONFIGS: Record<BiomeId, BiomeConfig> = {
  amber_forest: {
    skyTop: '#244b7a',
    skyMid: '#7d6e8f',
    skyHorizon: '#f29e5e',
    skyLow: '#ffd08f',
    fogColor: 0xe3a572,
    fogNear: 46,
    fogFar: 175,
    sunColor: 0xffe8c2,
    sunIntensity: 2.35,
    sunPos: [28, 34, 24],
    hemiSky: 0xffd7a8,
    hemiGround: 0x3b4d2b,
    hemiIntensity: 1.05,
    rimColor: 0xffa45b,
    rimIntensity: 1.25,
    farMountainColor: 0x8f5b58,
    midMountainColor: 0x5c3c36,
    particleColor: 0xff9d42,
    particleCount: 150,
    particleSpeedX: -1.1,
    particleSpeedY: -0.95,
    particleSize: 0.42,
    hasStars: false,
    hasAurora: false,
    hasCrescent: false,
    celestialColor: '#fff3c4',
    celestialX: 0.68,
    celestialY: 0.56,
    godRayColor: 0xffdc9c,
    godRayOpacity: 0.14,
    liquidKind: 'water',
    liquidY: -13.5,
    mistBandColor: 0xf7c58c,
  },
  cascade_ruins: {
    skyTop: '#0f4768',
    skyMid: '#2c8fa3',
    skyHorizon: '#87d6d9',
    skyLow: '#c6f0ea',
    fogColor: 0x62b4be,
    fogNear: 48,
    fogFar: 185,
    sunColor: 0xf5fdff,
    sunIntensity: 2.25,
    sunPos: [-22, 42, 26],
    hemiSky: 0xbaf5ff,
    hemiGround: 0x244a42,
    hemiIntensity: 1.15,
    rimColor: 0x62f2ff,
    rimIntensity: 1.1,
    farMountainColor: 0x2c6e78,
    midMountainColor: 0x1e4d52,
    particleColor: 0xdffcff,
    particleCount: 165,
    particleSpeedX: -0.35,
    particleSpeedY: 0.45,
    particleSize: 0.34,
    hasStars: false,
    hasAurora: false,
    hasCrescent: false,
    celestialColor: '#ffffff',
    celestialX: 0.32,
    celestialY: 0.68,
    godRayColor: 0xc2f9ff,
    godRayOpacity: 0.12,
    liquidKind: 'water',
    liquidY: -13.8,
    mistBandColor: 0xaef0f2,
  },
  twilight_shrine: {
    skyTop: '#120a2c',
    skyMid: '#3a1a5e',
    skyHorizon: '#9e3c78',
    skyLow: '#e8789e',
    fogColor: 0x3b1f54,
    fogNear: 44,
    fogFar: 170,
    sunColor: 0xf2d9ff,
    sunIntensity: 1.75,
    sunPos: [20, 32, 22],
    hemiSky: 0xbf8cff,
    hemiGround: 0x24163d,
    hemiIntensity: 0.95,
    rimColor: 0x53f3ff,
    rimIntensity: 1.45,
    farMountainColor: 0x2a1847,
    midMountainColor: 0x1d1136,
    particleColor: 0xffb3e6,
    particleCount: 175,
    particleSpeedX: -0.5,
    particleSpeedY: 0.42,
    particleSize: 0.42,
    hasStars: true,
    hasAurora: true,
    hasCrescent: true,
    celestialColor: '#fff2d6',
    celestialX: 0.64,
    celestialY: 0.66,
    godRayColor: 0xd980ff,
    godRayOpacity: 0.1,
    liquidKind: 'mist',
    liquidY: -14.2,
    mistBandColor: 0x7a3d9c,
  },
  volcanic_foundry: {
    skyTop: '#160a10',
    skyMid: '#4a1414',
    skyHorizon: '#a82f16',
    skyLow: '#ff6e2b',
    fogColor: 0x4c1711,
    fogNear: 42,
    fogFar: 162,
    sunColor: 0xffbc80,
    sunIntensity: 2.05,
    sunPos: [-26, 30, 22],
    hemiSky: 0xff804d,
    hemiGround: 0x300b06,
    hemiIntensity: 0.95,
    rimColor: 0xff4e1f,
    rimIntensity: 1.55,
    farMountainColor: 0x2d1014,
    midMountainColor: 0x1f0c10,
    particleColor: 0xffa633,
    particleCount: 195,
    particleSpeedX: -0.25,
    particleSpeedY: 1.9,
    particleSize: 0.36,
    hasStars: false,
    hasAurora: false,
    hasCrescent: false,
    celestialColor: '#ff9c54',
    celestialX: 0.52,
    celestialY: 0.48,
    godRayColor: 0xff7b29,
    godRayOpacity: 0.11,
    liquidKind: 'lava',
    liquidY: -12.8,
    mistBandColor: 0xc94218,
  },
  starlight_citadel: {
    skyTop: '#070a24',
    skyMid: '#1f2363',
    skyHorizon: '#565cc4',
    skyLow: '#9ea6ff',
    fogColor: 0x22265e,
    fogNear: 52,
    fogFar: 205,
    sunColor: 0xf7f3ff,
    sunIntensity: 2.15,
    sunPos: [26, 38, 26],
    hemiSky: 0xc9d0ff,
    hemiGround: 0x2a2457,
    hemiIntensity: 1.15,
    rimColor: 0xffd76a,
    rimIntensity: 1.45,
    farMountainColor: 0x1f2259,
    midMountainColor: 0x171845,
    particleColor: 0xffe885,
    particleCount: 205,
    particleSpeedX: -0.2,
    particleSpeedY: 0.32,
    particleSize: 0.44,
    hasStars: true,
    hasAurora: true,
    hasCrescent: false,
    celestialColor: '#fff5cf',
    celestialX: 0.62,
    celestialY: 0.68,
    godRayColor: 0xffea9f,
    godRayOpacity: 0.11,
    liquidKind: 'cloud',
    liquidY: -15.0,
    mistBandColor: 0x6f7bf0,
  },
};

function makeSeededRand(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createSkyBackdropTexture(cfg: BiomeConfig): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const rand = makeSeededRand(cfg.hasStars ? 919 : 717);

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, cfg.skyTop);
  grad.addColorStop(0.42, cfg.skyMid);
  grad.addColorStop(0.72, cfg.skyHorizon);
  grad.addColorStop(0.92, cfg.skyLow);
  grad.addColorStop(1.0, cfg.skyMid);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  // Soft distant clouds near horizon for warm atmospheric painterly feel
  if (!cfg.hasStars || cfg.liquidKind === 'cloud') {
    for (let i = 0; i < 24; i++) {
      const x = rand() * 1024;
      const y = 240 + rand() * 145;
      const w = 90 + rand() * 190;
      const h = 18 + rand() * 34;
      ctx.fillStyle =
        cfg.liquidKind === 'lava'
          ? 'rgba(196,68,32,0.14)'
          : cfg.liquidKind === 'cloud'
            ? 'rgba(182,190,255,0.12)'
            : 'rgba(255,244,225,0.18)';
      ctx.beginPath();
      ctx.ellipse(x, y, w * 0.5, h * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (cfg.hasStars) {
    for (let i = 0; i < 360; i++) {
      const x = rand() * 1024;
      const y = rand() * 320;
      const r = 0.6 + rand() * 1.9;
      ctx.fillStyle = `rgba(255,250,235,${0.35 + rand() * 0.65})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (cfg.hasAurora) {
    for (let b = 0; b < 3; b++) {
      ctx.save();
      const ag = ctx.createLinearGradient(0, 60 + b * 38, 1024, 150 + b * 38);
      ag.addColorStop(0, 'rgba(83,243,255,0)');
      ag.addColorStop(0.32, b % 2 === 0 ? 'rgba(83,243,255,0.24)' : 'rgba(220,115,255,0.24)');
      ag.addColorStop(0.68, b % 2 === 0 ? 'rgba(255,215,112,0.22)' : 'rgba(128,255,220,0.22)');
      ag.addColorStop(1, 'rgba(83,243,255,0)');
      ctx.fillStyle = ag;
      ctx.beginPath();
      ctx.moveTo(0, 110 + b * 36);
      for (let x = 0; x <= 1024; x += 48) {
        ctx.lineTo(x, 100 + b * 36 + Math.sin(x * 0.012 + b * 1.9) * 28);
      }
      ctx.lineTo(1024, 210 + b * 36);
      ctx.lineTo(0, 210 + b * 36);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  // Painted luminous sun or moon disc
  const cx = cfg.celestialX * 1024;
  const cy = (1 - cfg.celestialY) * 340 + 36;
  const halo = ctx.createRadialGradient(cx, cy, 12, cx, cy, 175);
  halo.addColorStop(0, cfg.celestialColor);
  halo.addColorStop(0.24, 'rgba(255,244,205,0.48)');
  halo.addColorStop(0.55, 'rgba(255,220,175,0.14)');
  halo.addColorStop(1, 'rgba(255,220,175,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, 175, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = cfg.celestialColor;
  ctx.beginPath();
  ctx.arc(cx, cy, cfg.hasCrescent ? 34 : 38, 0, Math.PI * 2);
  ctx.fill();

  if (cfg.hasCrescent) {
    ctx.fillStyle = cfg.skyMid;
    ctx.beginPath();
    ctx.arc(cx + 14, cy - 8, 30, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Creates a wide, seamless sculpted mountain ridge strip for far parallax */
function createMountainRidge(
  width: number,
  baseY: number,
  minH: number,
  maxH: number,
  color: number,
  seed: number,
  jaggedness = 0.55
): THREE.Mesh {
  const rand = makeSeededRand(seed);
  const segs = 40;
  const shape = new THREE.Shape();
  shape.moveTo(-width * 0.5, baseY - 24);
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const x = -width * 0.5 + t * width;
    // Tile-friendly periodic wave + jagged ridge detail
    const wave =
      Math.sin(t * Math.PI * 4) * 0.4 +
      Math.cos(t * Math.PI * 6 + seed * 0.3) * 0.35 +
      Math.sin(t * Math.PI * 10 + 1.2) * 0.25;
    const spike = (rand() - 0.5) * jaggedness;
    const edgeLoop = i === 0 || i === segs ? 0 : 1;
    const h = minH + ((wave * 0.5 + 0.5) + spike * edgeLoop) * (maxH - minH);
    shape.lineTo(x, baseY + h);
  }
  shape.lineTo(width * 0.5, baseY - 24);
  shape.closePath();

  const geo = new THREE.ShapeGeometry(shape);
  const mat = new THREE.MeshBasicMaterial({ color, fog: true });
  return new THREE.Mesh(geo, mat);
}

function buildToriiMesh(color = 0xc92c2a, accent = 0x241822, scale = 1, glow = false): THREE.Group {
  const g = new THREE.Group();
  const redMat = new THREE.MeshStandardMaterial({
    color,
    emissive: glow ? color : 0x000000,
    emissiveIntensity: glow ? 0.22 : 0,
    roughness: 0.48,
    metalness: 0.08,
  });
  const darkMat = new THREE.MeshStandardMaterial({ color: accent, roughness: 0.55 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xffcf59,
    emissive: 0xc27b00,
    emissiveIntensity: 0.45,
    metalness: 0.6,
    roughness: 0.26,
  });

  const pillarGeo = new THREE.CylinderGeometry(0.42, 0.56, 9.2, 12);
  const left = new THREE.Mesh(pillarGeo, redMat);
  left.position.set(-3.4, 4.6, 0);
  const right = new THREE.Mesh(pillarGeo, redMat);
  right.position.set(3.4, 4.6, 0);

  const baseGeo = new THREE.BoxGeometry(1.4, 0.9, 1.4);
  const lb = new THREE.Mesh(baseGeo, darkMat);
  lb.position.set(-3.4, 0.45, 0);
  const rb = new THREE.Mesh(baseGeo, darkMat);
  rb.position.set(3.4, 0.45, 0);

  const lowerBeam = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.68, 0.78), redMat);
  lowerBeam.position.set(0, 7.2, 0);

  const upperBeam = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.92, 1.15), redMat);
  upperBeam.position.set(0, 9.1, 0);

  const capBeam = new THREE.Mesh(new THREE.BoxGeometry(12.4, 0.44, 1.45), darkMat);
  capBeam.position.set(0, 9.72, 0);

  const plaque = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.45, 0.36), goldMat);
  plaque.position.set(0, 8.12, 0);

  g.add(left, right, lb, rb, lowerBeam, upperBeam, capBeam, plaque);
  g.scale.setScalar(scale);
  return g;
}

function buildPagoda(tiers = 3, wallColor = 0x2a1d3d, roofColor = 0x9c2838, glowColor = 0xffc86b): THREE.Group {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.7 });
  const roofMat = new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.55 });
  const winMat = new THREE.MeshBasicMaterial({ color: glowColor });

  let curY = 0;
  for (let i = 0; i < tiers; i++) {
    const s = 1 - i * 0.18;
    const h = 3.2 * s;
    const body = new THREE.Mesh(new THREE.BoxGeometry(4.8 * s, h, 4.8 * s), wallMat);
    body.position.y = curY + h * 0.5;
    g.add(body);

    // Glowing paper shoji windows facing camera
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.4 * s, 1.2 * s), winMat);
    win.position.set(0, curY + h * 0.52, 2.42 * s);
    g.add(win);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(4.6 * s, 1.75 * s, 4), roofMat);
    roof.position.y = curY + h + 0.55 * s;
    roof.rotation.y = Math.PI * 0.25;
    g.add(roof);

    curY += h + 0.85 * s;
  }
  const spire = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.28, 3.2, 8),
    new THREE.MeshStandardMaterial({ color: 0xffd76a, emissive: 0xb8860b, emissiveIntensity: 0.5 })
  );
  spire.position.y = curY + 1.5;
  g.add(spire);
  return g;
}

/** Real sculpted autumn maple tree with curved trunk, branches & layered foliage clusters */
function buildSculptedAutumnTree(
  rand: () => number,
  foliageTex: THREE.Texture,
  palette: number[],
  darkSilhouette = false
): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({
    color: darkSilhouette ? 0x1d1414 : 0x4f2e1e,
    roughness: 0.92,
  });

  // Curved tapering trunk using TubeGeometry
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3((rand() - 0.5) * 1.1, 3.0, (rand() - 0.5) * 0.5),
    new THREE.Vector3((rand() - 0.5) * 1.6, 6.2 + rand() * 2.5, (rand() - 0.5) * 0.6),
  ]);
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.68, 8, false), trunkMat);
  g.add(trunk);

  // Two spreading branches
  const topPt = curve.getPoint(0.75);
  for (const side of [-1, 1]) {
    const bCurve = new THREE.CatmullRomCurve3([
      topPt,
      new THREE.Vector3(topPt.x + side * (1.8 + rand() * 0.8), topPt.y + 1.4, (rand() - 0.5) * 0.8),
      new THREE.Vector3(topPt.x + side * (3.1 + rand() * 1.1), topPt.y + 2.4, (rand() - 0.5) * 1.2),
    ]);
    const branch = new THREE.Mesh(new THREE.TubeGeometry(bCurve, 6, 0.28, 6, false), trunkMat);
    g.add(branch);
  }

  // Layered flattened maple leaf canopies (looks organic, NOT lollipop spheres!)
  const leafColor = darkSilhouette ? 0x261314 : palette[Math.floor(rand() * palette.length)];
  const leafParams: THREE.MeshStandardMaterialParameters = {
    color: leafColor,
    roughness: 0.78,
  };
  if (!darkSilhouette) leafParams.map = foliageTex;
  const leafMat = new THREE.MeshStandardMaterial(leafParams);
  const topEnd = curve.getPoint(1);
  const clusters: Array<[number, number, number, number, number]> = [
    [topEnd.x, topEnd.y + 1.2, topEnd.z, 3.5, 1.55],
    [topEnd.x - 2.6, topEnd.y + 0.2, topEnd.z + 0.5, 2.7, 1.25],
    [topEnd.x + 2.5, topEnd.y + 0.4, topEnd.z - 0.4, 2.8, 1.3],
    [topEnd.x + 0.6, topEnd.y + 2.4, topEnd.z + 0.3, 2.4, 1.15],
  ];
  for (const [cx, cy, cz, rx, ry] of clusters) {
    const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 2), leafMat);
    puff.scale.set(rx * (0.85 + rand() * 0.3), ry * (0.85 + rand() * 0.25), rx * 0.72);
    puff.position.set(cx, cy, cz);
    g.add(puff);
  }

  return g;
}

function buildGlowingLanternPost(color = 0xffcf70, height = 4.2): THREE.Group {
  const g = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({ color: 0x3b2620, roughness: 0.85 });
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0xfff5d6,
    emissive: color,
    emissiveIntensity: 1.6,
    roughness: 0.3,
  });
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, height, 8), postMat);
  post.position.y = height * 0.5;
  const arm = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.16, 0.18), postMat);
  arm.position.set(0.45, height - 0.1, 0);
  const paper = new THREE.Mesh(new THREE.SphereGeometry(0.44, 12, 10), glowMat);
  paper.scale.set(0.88, 1.28, 0.88);
  paper.position.set(0.92, height - 0.82, 0);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.26, 8), postMat);
  cap.position.set(0.92, height - 0.28, 0);
  g.add(post, arm, paper, cap);
  return g;
}

function buildFloatingLantern(color = 0xffa8e2): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(0.5, 12, 10),
    new THREE.MeshStandardMaterial({
      color: 0xfff4fc,
      emissive: color,
      emissiveIntensity: 1.75,
      roughness: 0.25,
    })
  );
  body.scale.set(0.88, 1.25, 0.88);
  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.36, 0.14, 8),
    new THREE.MeshStandardMaterial({ color: 0x261430 })
  );
  cap.position.y = 0.62;
  const base = cap.clone();
  base.position.y = -0.62;
  g.add(body, cap, base);
  return g;
}

function buildGear(radius: number, teeth: number, mat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const rim = new THREE.Mesh(new THREE.TorusGeometry(radius, radius * 0.16, 8, 28), mat);
  g.add(rim);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.26, radius * 0.26, radius * 0.32, 14), mat);
  hub.rotation.x = Math.PI * 0.5;
  g.add(hub);
  for (let i = 0; i < 4; i++) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(radius * 1.9, radius * 0.16, radius * 0.18), mat);
    spoke.rotation.z = (i * Math.PI) / 4;
    g.add(spoke);
  }
  const toothGeo = new THREE.BoxGeometry(radius * 0.26, radius * 0.34, radius * 0.22);
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    const t = new THREE.Mesh(toothGeo, mat);
    t.position.set(Math.cos(a) * (radius + radius * 0.18), Math.sin(a) * (radius + radius * 0.18), 0);
    t.rotation.z = a - Math.PI * 0.5;
    g.add(t);
  }
  return g;
}

export function buildBiomeEnvironment(scene: THREE.Scene, biome: BiomeId): BiomeEnvHandle {
  const cfg = BIOME_CONFIGS[biome];
  const textures = getWorldTextures();
  const root = new THREE.Group();
  root.name = `biome-${biome}`;
  scene.add(root);

  const disposableGeos: THREE.BufferGeometry[] = [];
  const disposableMats: THREE.Material[] = [];
  const disposableTex: THREE.Texture[] = [];

  const prevFog = scene.fog;
  const prevBg = scene.background;
  scene.fog = new THREE.Fog(cfg.fogColor, cfg.fogNear, cfg.fogFar);
  scene.background = new THREE.Color(cfg.fogColor);

  // ---------- LAYER 0: Sky Backdrop Plane + Soft God Rays ----------
  const skyTex = createSkyBackdropTexture(cfg);
  disposableTex.push(skyTex);
  const skyGeo = new THREE.PlaneGeometry(380, 175);
  const skyMat = new THREE.MeshBasicMaterial({
    map: skyTex,
    fog: false,
    depthWrite: false,
  });
  const skyPlane = new THREE.Mesh(skyGeo, skyMat);
  skyPlane.position.set(0, 26, -110);
  root.add(skyPlane);
  disposableGeos.push(skyGeo);
  disposableMats.push(skyMat);

  // Subtle angled atmospheric sunbeams / god rays behind gameplay lane
  const godRaysGroup = new THREE.Group();
  const rayGeo = new THREE.PlaneGeometry(14, 72);
  const rayMat = new THREE.MeshBasicMaterial({
    map: textures.godRay,
    color: cfg.godRayColor,
    transparent: true,
    opacity: cfg.godRayOpacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  disposableGeos.push(rayGeo);
  disposableMats.push(rayMat);
  const rayMeshes: Array<{ mesh: THREE.Mesh; baseX: number; phase: number }> = [];
  for (let i = 0; i < 6; i++) {
    const ray = new THREE.Mesh(rayGeo, rayMat);
    const bx = -75 + i * 32;
    ray.position.set(bx, 18, -22 - (i % 2) * 8);
    ray.rotation.z = biome === 'cascade_ruins' || biome === 'volcanic_foundry' ? 0.34 : -0.34;
    godRaysGroup.add(ray);
    rayMeshes.push({ mesh: ray, baseX: bx, phase: i * 1.1 });
  }
  root.add(godRaysGroup);

  // ---------- Lighting Rig (Hero-Readable 2.5D) ----------
  const hemi = new THREE.HemisphereLight(cfg.hemiSky, cfg.hemiGround, cfg.hemiIntensity);
  root.add(hemi);

  const sun = new THREE.DirectionalLight(cfg.sunColor, cfg.sunIntensity);
  sun.position.set(cfg.sunPos[0], cfg.sunPos[1], cfg.sunPos[2]);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 6;
  sun.shadow.camera.far = 160;
  const d = 38;
  sun.shadow.camera.left = -d;
  sun.shadow.camera.right = d;
  sun.shadow.camera.top = d;
  sun.shadow.camera.bottom = -d;
  sun.shadow.bias = -0.0005;
  root.add(sun);
  root.add(sun.target);

  const rim = new THREE.DirectionalLight(cfg.rimColor, cfg.rimIntensity);
  rim.position.set(-14, 18, -24);
  root.add(rim);

  // ---------- Distant Reflective Valley Plane (NO ugly loud cyan swirls!) ----------
  const planeGeo = new THREE.PlaneGeometry(520, 180, 1, 1);
  let liquidMat: THREE.MeshStandardMaterial | THREE.MeshBasicMaterial;
  let scrollTex: THREE.CanvasTexture | null = null;
  if (cfg.liquidKind === 'water') {
    scrollTex = textures.water.clone();
    scrollTex.needsUpdate = true;
    scrollTex.repeat.set(16, 6);
    disposableTex.push(scrollTex);
    liquidMat = new THREE.MeshStandardMaterial({
      map: scrollTex,
      roughness: 0.22,
      metalness: 0.35,
      transparent: true,
      opacity: 0.88,
    });
  } else if (cfg.liquidKind === 'lava') {
    scrollTex = textures.lava.clone();
    scrollTex.needsUpdate = true;
    scrollTex.repeat.set(14, 5);
    disposableTex.push(scrollTex);
    liquidMat = new THREE.MeshBasicMaterial({ map: scrollTex });
  } else if (cfg.liquidKind === 'mist') {
    liquidMat = new THREE.MeshBasicMaterial({
      color: 0x2a1647,
      transparent: true,
      opacity: 0.72,
    });
  } else {
    liquidMat = new THREE.MeshBasicMaterial({
      color: 0x3f4799,
      transparent: true,
      opacity: 0.56,
    });
  }
  const liquidPlane = new THREE.Mesh(planeGeo, liquidMat);
  liquidPlane.rotation.x = -Math.PI / 2;
  liquidPlane.position.set(0, cfg.liquidY, -55);
  root.add(liquidPlane);
  disposableGeos.push(planeGeo);
  disposableMats.push(liquidMat);

  // Soft valley mist band behind play lane separating gameplay from far silhouettes
  const mistMat = new THREE.SpriteMaterial({
    map: textures.mistPuff,
    color: cfg.mistBandColor,
    transparent: true,
    opacity: biome === 'amber_forest' ? 0.26 : 0.22,
    depthWrite: false,
  });
  disposableMats.push(mistMat);
  const mistSprites: Array<{ sprite: THREE.Sprite; baseX: number; baseY: number; phase: number }> = [];
  for (let i = 0; i < 14; i++) {
    const sp = new THREE.Sprite(mistMat);
    const bx = -95 + i * 16;
    const by = cfg.liquidY + 3.5 + (i % 3) * 1.4;
    sp.position.set(bx, by, -16 - (i % 3) * 8);
    sp.scale.set(28 + (i % 2) * 10, 9.5, 1);
    root.add(sp);
    mistSprites.push({ sprite: sp, baseX: bx, baseY: by, phase: i * 0.9 });
  }

  // ---------- LAYER 1: Far Parallax Mountain Ranges (z = -46 .. -76) ----------
  const farGroup = new THREE.Group();
  const farRidge1 = createMountainRidge(
    360,
    -18,
    18,
    46,
    cfg.farMountainColor,
    11 + biome.length,
    biome === 'volcanic_foundry' ? 0.95 : biome === 'cascade_ruins' ? 0.72 : 0.45
  );
  farRidge1.position.z = -72;
  const farRidge2 = createMountainRidge(
    320,
    -18,
    10,
    30,
    cfg.midMountainColor,
    29 + biome.length,
    0.55
  );
  farRidge2.position.z = -48;
  farGroup.add(farRidge1, farRidge2);

  // Far iconic silhouettes — firmly anchored onto rocky mountain peaks reaching below horizon!
  if (biome === 'amber_forest') {
    const summitBase = new THREE.Mesh(
      new THREE.ConeGeometry(16, 26, 7),
      new THREE.MeshBasicMaterial({ color: cfg.midMountainColor, fog: true })
    );
    summitBase.position.set(16, -2, -62);
    const farPagoda = buildPagoda(4, 0x4c2d31, 0x73322c, 0xffd280);
    farPagoda.position.set(16, 8.5, -62);
    farPagoda.scale.setScalar(1.45);
    farGroup.add(summitBase, farPagoda);
  } else if (biome === 'twilight_shrine') {
    const summitBase = new THREE.Mesh(
      new THREE.ConeGeometry(18, 28, 7),
      new THREE.MeshBasicMaterial({ color: cfg.midMountainColor, fog: true })
    );
    summitBase.position.set(18, -3, -62);
    const farCastle = buildPagoda(5, 0x22123d, 0x622052, 0x72f5ff);
    farCastle.position.set(18, 7.5, -62);
    farCastle.scale.setScalar(1.65);
    farGroup.add(summitBase, farCastle);
  } else if (biome === 'starlight_citadel') {
    const bigHalo = new THREE.Mesh(
      new THREE.TorusGeometry(30, 0.85, 10, 64),
      new THREE.MeshBasicMaterial({ color: 0xffe699, transparent: true, opacity: 0.72 })
    );
    bigHalo.position.set(14, 24, -64);
    farGroup.add(bigHalo);
  }
  root.add(farGroup);

  // ---------- LAYER 2: Midground 3D Architecture (Wraps seamlessly along X!) ----------
  const MID_SPAN = 192;
  const midWrapItems: Array<{ obj: THREE.Object3D; baseX: number }> = [];
  const animatedRings: Array<{ obj: THREE.Object3D; speed: number }> = [];
  const animatedFloaters: Array<{ obj: THREE.Object3D; baseY: number; phase: number; amp: number }> = [];
  const waterfallTexList: THREE.CanvasTexture[] = [];

  const registerMid = (obj: THREE.Object3D, baseX: number) => {
    obj.position.x = baseX;
    root.add(obj);
    midWrapItems.push({ obj, baseX });
  };

  const rand = makeSeededRand(biome.length * 1337 + 42);

  if (biome === 'amber_forest') {
    const autumnPalette = [0xf06529, 0xf29f29, 0xd93829, 0xf7c53b];
    const rockMat = new THREE.MeshStandardMaterial({
      map: textures.rockAmber,
      bumpMap: textures.rockBump,
      bumpScale: 0.14,
      roughness: 0.9,
    });
    const grassMat = new THREE.MeshStandardMaterial({ map: textures.grassAmber, roughness: 0.82 });

    for (let x = -MID_SPAN * 0.5; x < MID_SPAN * 0.5; x += 24) {
      // Low rolling mossy valley knolls — leaves golden-hour sky & distant mountains WIDE OPEN!
      const z = -15 - rand() * 10;
      const w = 13 + rand() * 6;
      const h = 8.5 + rand() * 4.5;
      const topY = -14 + h;
      const terrace = new THREE.Group();
      const cliff = new THREE.Mesh(new THREE.BoxGeometry(w, h, 8.5), rockMat);
      cliff.position.set(0, -14 + h * 0.5, z);
      const topCap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 0.85, 9.1), grassMat);
      topCap.position.set(0, topY + 0.2, z);
      terrace.add(cliff, topCap);

      // Graceful sculpted autumn maple trees rising from low knolls framing the sunset sky
      const tree = buildSculptedAutumnTree(rand, textures.amberFoliage, autumnPalette, false);
      tree.position.set((rand() - 0.5) * 4, topY + 0.4, z);
      tree.scale.setScalar(0.82 + rand() * 0.32);
      terrace.add(tree);

      if (rand() > 0.3) {
        const lan = buildGlowingLanternPost(0xffc966, 3.6 + rand() * 0.9);
        lan.position.set((rand() - 0.5) * 5, topY + 0.4, z + 3.2);
        terrace.add(lan);
      }
      registerMid(terrace, x);
    }
    const vistaTorii = buildToriiMesh(0xcf3428, 0x2f1e1a, 1.35, false);
    vistaTorii.position.set(0, -2.5, -24);
    registerMid(vistaTorii, 28);
  } else if (biome === 'cascade_ruins') {
    const stoneMat = new THREE.MeshStandardMaterial({
      map: textures.stoneMasonry,
      bumpMap: textures.stoneBump,
      bumpScale: 0.14,
      roughness: 0.72,
    });
    const mossMat = new THREE.MeshStandardMaterial({ map: textures.grassMoss, roughness: 0.85 });
    const wfTex = textures.waterfall.clone();
    wfTex.needsUpdate = true;
    wfTex.repeat.set(1, 3);
    waterfallTexList.push(wfTex);
    disposableTex.push(wfTex);
    const wfMat = new THREE.MeshBasicMaterial({
      map: wfTex,
      transparent: true,
      opacity: 0.86,
      side: THREE.DoubleSide,
    });
    disposableMats.push(wfMat);

    for (let x = -MID_SPAN * 0.5; x < MID_SPAN * 0.5; x += 24) {
      const bay = new THREE.Group();
      const z = -17;

      // Self-contained sturdy aqueduct span: BOTH piers descend deep down to y = -28 (zero floating curves!)
      for (const sx of [-11.5, 11.5]) {
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(5.2, 42, 6), stoneMat);
        pillar.position.set(sx, -6, z);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(6.6, 1.5, 7.0), mossMat);
        cap.position.set(sx, 15.2, z);
        bay.add(pillar, cap);
      }

      const arch = new THREE.Mesh(new THREE.TorusGeometry(11.5, 1.65, 8, 26, Math.PI), stoneMat);
      arch.position.set(0, 1.5, z);
      bay.add(arch);

      const bridgeDeck = new THREE.Mesh(new THREE.BoxGeometry(24.6, 2.2, 5.4), stoneMat);
      bridgeDeck.position.set(0, 13.8, z);
      const mossTop = new THREE.Mesh(new THREE.BoxGeometry(25.0, 0.8, 6.0), mossMat);
      mossTop.position.set(0, 15.1, z);
      bay.add(bridgeDeck, mossTop);

      if (rand() > 0.25) {
        const wf = new THREE.Mesh(new THREE.PlaneGeometry(7.8 + rand() * 3.0, 38), wfMat);
        wf.position.set(0, -1, z - 2.9);
        bay.add(wf);
      }

      registerMid(bay, x);
    }
  } else if (biome === 'twilight_shrine') {
    const cedarMat = new THREE.MeshStandardMaterial({ map: textures.cedarLacquer, roughness: 0.62 });
    for (let x = -MID_SPAN * 0.5; x < MID_SPAN * 0.5; x += 24) {
      const bay = new THREE.Group();
      const idx = Math.round((x + MID_SPAN * 0.5) / 24);
      const z = -15 - (idx % 2) * 7;

      // Grounded stone/cedar foundation reaching down into valley mist
      const ledge = new THREE.Mesh(new THREE.BoxGeometry(11, 22, 5.5), cedarMat);
      ledge.position.set(0, -14.5, z);
      bay.add(ledge);

      if (idx % 2 === 0) {
        const torii = buildToriiMesh(0xd92e6e, 0x1d1130, 1.25, true);
        torii.position.set(0, -3.5, z);
        bay.add(torii);
      } else {
        const pag = buildPagoda(3, 0x281840, 0xa82454, 0x62f5ff);
        pag.position.set(0, -3.8, z);
        pag.scale.setScalar(1.18);
        bay.add(pag);
      }

      const lan = buildFloatingLantern(idx % 2 === 0 ? 0xff70d9 : 0x53f3ff);
      lan.position.set(9, 4 + rand() * 5, -11 - rand() * 5);
      bay.add(lan);
      animatedFloaters.push({ obj: lan, baseY: lan.position.y, phase: rand() * Math.PI * 2, amp: 1.15 });

      registerMid(bay, x);
    }
  } else if (biome === 'volcanic_foundry') {
    const ironMat = new THREE.MeshStandardMaterial({
      map: textures.ironRivets,
      roughness: 0.45,
      metalness: 0.72,
    });
    const basaltMat = new THREE.MeshStandardMaterial({
      map: textures.obsidianMagma,
      emissive: 0x5c1404,
      emissiveIntensity: 0.55,
      roughness: 0.72,
    });
    const lavaWfTex = textures.lavaWaterfall.clone();
    lavaWfTex.needsUpdate = true;
    lavaWfTex.repeat.set(1, 3);
    waterfallTexList.push(lavaWfTex);
    disposableTex.push(lavaWfTex);
    const lavaWfMat = new THREE.MeshBasicMaterial({ map: lavaWfTex, side: THREE.DoubleSide });
    disposableMats.push(lavaWfMat);

    for (let x = -MID_SPAN * 0.5; x < MID_SPAN * 0.5; x += 24) {
      const bay = new THREE.Group();
      const idx = Math.round((x + MID_SPAN * 0.5) / 24);
      const z = -15 - (idx % 2) * 7;

      const spire = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 5.2, 36, 7), basaltMat);
      spire.position.set(0, -1, z);
      bay.add(spire);

      const girder = new THREE.Mesh(new THREE.BoxGeometry(24, 2.2, 3.2), ironMat);
      girder.position.set(12, 8.5, z + 1);
      bay.add(girder);

      if (idx % 2 === 0) {
        const gear = buildGear(7.5, 12, ironMat);
        gear.position.set(12, -1, z - 3.5);
        bay.add(gear);
        animatedRings.push({ obj: gear, speed: idx % 4 === 0 ? 0.25 : -0.22 });
      } else {
        const lwf = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 32), lavaWfMat);
        lwf.position.set(12, -2, z - 3);
        bay.add(lwf);
      }

      registerMid(bay, x);
    }
  } else if (biome === 'starlight_citadel') {
    const marbleMat = new THREE.MeshStandardMaterial({
      map: textures.celestialGold,
      roughness: 0.3,
      metalness: 0.28,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xffd76a,
      emissive: 0xa67400,
      emissiveIntensity: 0.65,
      metalness: 0.8,
      roughness: 0.2,
    });
    const crystalMat = new THREE.MeshStandardMaterial({
      color: 0x9cf0ff,
      emissive: 0x2688ff,
      emissiveIntensity: 0.85,
      roughness: 0.14,
      metalness: 0.35,
      transparent: true,
      opacity: 0.86,
    });

    for (let x = -MID_SPAN * 0.5; x < MID_SPAN * 0.5; x += 24) {
      const bay = new THREE.Group();
      const idx = Math.round((x + MID_SPAN * 0.5) / 24);
      const z = -16 - (idx % 2) * 8;

      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.85, 34, 12), marbleMat);
      pillar.position.set(0, 1, z);
      const capital = new THREE.Mesh(new THREE.BoxGeometry(4.0, 1.15, 4.0), goldMat);
      capital.position.set(0, 18.2, z);
      bay.add(pillar, capital);

      // Sleek multi-tiered ivory-gold floating sanctuary platform + subtle sapphire crystal cluster!
      const island = new THREE.Group();
      island.position.set(12, 3.5 + (idx % 3) * 3.0, z - 2.5);
      const topSlab = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.72, 4.6), marbleMat);
      const goldRim = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.22, 5.0), goldMat);
      goldRim.position.y = -0.32;
      const midStep = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.65, 3.2), marbleMat);
      midStep.position.y = -0.82;

      const mainShard = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 0), crystalMat);
      mainShard.scale.set(0.72, 2.05, 0.72);
      mainShard.position.y = -2.25;
      const sideShardL = new THREE.Mesh(new THREE.OctahedronGeometry(0.65, 0), crystalMat);
      sideShardL.scale.set(0.65, 1.65, 0.65);
      sideShardL.position.set(-1.35, -1.65, 0.2);
      sideShardL.rotation.z = 0.28;
      const sideShardR = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 0), crystalMat);
      sideShardR.scale.set(0.65, 1.55, 0.65);
      sideShardR.position.set(1.3, -1.6, -0.2);
      sideShardR.rotation.z = -0.25;

      island.add(topSlab, goldRim, midStep, mainShard, sideShardL, sideShardR);
      bay.add(island);
      animatedFloaters.push({ obj: island, baseY: island.position.y, phase: rand() * Math.PI * 2, amp: 1.25 });

      if (idx % 2 === 0) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(6.8, 0.3, 10, 44), goldMat);
        ring.position.set(12, 10.5, z - 5);
        bay.add(ring);
        animatedRings.push({ obj: ring, speed: 0.32 });
      }

      registerMid(bay, x);
    }
  }

  // ---------- LAYER 3: Subtle Foreground Framing Silhouettes (z = +5.2..+6.8, low corners only!) ----------
  const fgWrapItems: Array<{ obj: THREE.Object3D; baseX: number }> = [];
  const FG_SPAN = 140;
  const fgDarkMat = new THREE.MeshStandardMaterial({
    color:
      biome === 'amber_forest'
        ? 0x1a0e0c
        : biome === 'cascade_ruins'
          ? 0x0b1f1e
          : biome === 'twilight_shrine'
            ? 0x10071f
            : biome === 'volcanic_foundry'
              ? 0x12080a
              : 0x111230,
    roughness: 0.9,
  });
  for (let x = -FG_SPAN * 0.5; x < FG_SPAN * 0.5; x += 28) {
    const fg = new THREE.Group();
    const z = 5.6 + rand() * 1.1;
    if (biome === 'amber_forest') {
      // Low mossy tuft silhouette framing the very bottom edge (never blocking Kira!)
      const bough = new THREE.Mesh(new THREE.IcosahedronGeometry(1.8, 1), fgDarkMat);
      bough.scale.set(2.2, 0.72, 0.8);
      bough.position.set(0, -6.2, z);
      fg.add(bough);
    } else if (biome === 'cascade_ruins') {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.6, 0), fgDarkMat);
      rock.scale.set(2.0, 0.85, 0.8);
      rock.position.set(0, -6.4, z);
      fg.add(rock);
    } else if (biome === 'volcanic_foundry') {
      // Hanging dark silhouette chain at far top corners
      const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 8, 6), fgDarkMat);
      chain.position.set(0, 14.5, z);
      fg.add(chain);
    } else {
      const accent = new THREE.Mesh(new THREE.OctahedronGeometry(1.2, 0), fgDarkMat);
      accent.scale.set(1.6, 0.85, 0.7);
      accent.position.set(0, -6.5, z);
      fg.add(accent);
    }
    fg.position.x = x;
    root.add(fg);
    fgWrapItems.push({ obj: fg, baseX: x });
  }

  // ---------- Ambient Floating Particles (wrapping around player XY) ----------
  const pCount = cfg.particleCount;
  const pPositions = new Float32Array(pCount * 3);
  const pSeeds = new Float32Array(pCount);
  for (let i = 0; i < pCount; i++) {
    pPositions[i * 3 + 0] = (rand() - 0.5) * 48;
    pPositions[i * 3 + 1] = rand() * 26 - 6;
    pPositions[i * 3 + 2] = (rand() - 0.5) * 18 - 2;
    pSeeds[i] = rand() * Math.PI * 2;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
  const pMat = new THREE.PointsMaterial({
    color: cfg.particleColor,
    size: cfg.particleSize,
    map: biome === 'starlight_citadel' ? textures.starParticle : textures.softParticle,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    blending:
      biome === 'twilight_shrine' || biome === 'volcanic_foundry' || biome === 'starlight_citadel'
        ? THREE.AdditiveBlending
        : THREE.NormalBlending,
  });
  const ambientPoints = new THREE.Points(pGeo, pMat);
  root.add(ambientPoints);
  disposableGeos.push(pGeo);
  disposableMats.push(pMat);

  return {
    update: (dt, time, playerPos) => {
      const px = playerPos.x;
      const py = playerPos.y;

      // Sky & sun follow player horizontally so horizon never ends
      skyPlane.position.set(px, 24 + py * 0.14, -110);
      godRaysGroup.position.set(px, py * 0.18, 0);
      for (const r of rayMeshes) {
        r.mesh.position.x = r.baseX + Math.sin(time * 0.25 + r.phase) * 2.5;
      }

      // Far mountain parallax moves very gently relative to player X (epic sense of scale!)
      farGroup.position.x = px * 0.82;
      farGroup.position.y = py * 0.1;

      // Keep valley liquid & mist following player
      liquidPlane.position.x = px;
      for (const m of mistSprites) {
        const dx = m.baseX - px * 0.28;
        const wrapped = ((((dx + 100) % 200) + 200) % 200) - 100;
        m.sprite.position.x = px + wrapped + Math.sin(time * 0.3 + m.phase) * 2.2;
      }

      // Seamlessly wrap midground 3D architecture around player X!
      for (const item of midWrapItems) {
        const rel = item.baseX - px * 0.48;
        const wrapped = ((((rel + MID_SPAN * 0.5) % MID_SPAN) + MID_SPAN) % MID_SPAN) - MID_SPAN * 0.5;
        item.obj.position.x = px + wrapped;
      }

      // Wrap subtle foreground framing silhouettes slightly faster for 2.5D depth
      for (const item of fgWrapItems) {
        const rel = item.baseX - px * 1.12;
        const wrapped = ((((rel + FG_SPAN * 0.5) % FG_SPAN) + FG_SPAN) % FG_SPAN) - FG_SPAN * 0.5;
        item.obj.position.x = px + wrapped;
      }

      // Keep key shadow frustum locked crisply around player
      sun.position.set(px + cfg.sunPos[0], py + cfg.sunPos[1], cfg.sunPos[2]);
      sun.target.position.set(px, py, 0);
      sun.target.updateMatrixWorld();

      if (scrollTex) {
        if (cfg.liquidKind === 'water') {
          scrollTex.offset.x = (time * 0.03) % 1;
          scrollTex.offset.y = (time * 0.015) % 1;
        } else {
          scrollTex.offset.x = (time * 0.02) % 1;
          scrollTex.offset.y = (time * -0.012) % 1;
        }
      }
      for (const wf of waterfallTexList) {
        wf.offset.y = (time * 0.72) % 1;
      }

      // Animate drifting ambient leaves / embers / fireflies / star motes
      const attr = pGeo.getAttribute('position') as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      for (let i = 0; i < pCount; i++) {
        const idx = i * 3;
        const seed = pSeeds[i];
        arr[idx + 0] += (cfg.particleSpeedX + Math.sin(time * 1.2 + seed) * 0.6) * dt;
        arr[idx + 1] += (cfg.particleSpeedY + Math.cos(time * 0.9 + seed) * 0.35) * dt;
        arr[idx + 2] += Math.sin(time * 0.8 + seed) * dt * 0.3;

        if (arr[idx + 0] - px > 26) arr[idx + 0] -= 52;
        if (arr[idx + 0] - px < -26) arr[idx + 0] += 52;
        if (arr[idx + 1] - py > 18) arr[idx + 1] -= 28;
        if (arr[idx + 1] - py < -10) arr[idx + 1] += 28;
      }
      attr.needsUpdate = true;

      for (const r of animatedRings) {
        r.obj.rotation.z += dt * r.speed;
      }
      for (const fl of animatedFloaters) {
        fl.obj.position.y = fl.baseY + Math.sin(time * 1.25 + fl.phase) * fl.amp;
      }
    },
    dispose: () => {
      scene.fog = prevFog;
      scene.background = prevBg;

      root.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh || (obj as THREE.Points).isPoints) {
          const m = obj as THREE.Mesh;
          if (m.geometry && !disposableGeos.includes(m.geometry)) {
            m.geometry.dispose();
          }
          if (m.material) {
            const mats = Array.isArray(m.material) ? m.material : [m.material];
            for (const mat of mats) {
              if (!disposableMats.includes(mat)) mat.dispose();
            }
          }
        }
      });
      for (const g of disposableGeos) g.dispose();
      for (const m of disposableMats) m.dispose();
      for (const t of disposableTex) t.dispose();

      scene.remove(root);
    },
  };
}
