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
  skyBottom: string;
  fogColor: number;
  fogNear: number;
  fogFar: number;
  sunColor: number;
  sunIntensity: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  rimColor: number;
  rimIntensity: number;
  sunPos: [number, number, number];
  particleColor: number;
  particleCount: number;
  particleSpeedY: number;
  particleSize: number;
  hasStars: boolean;
  hasAurora: boolean;
  celestialColor: string;
  celestialY: number;
  liquidKind: 'water' | 'lava' | 'cloud' | 'mist';
  liquidY: number;
}

const BIOME_CONFIGS: Record<BiomeId, BiomeConfig> = {
  amber_forest: {
    skyTop: '#3c7ec4',
    skyMid: '#f2b179',
    skyBottom: '#ffd99e',
    fogColor: 0xf4c490,
    fogNear: 55,
    fogFar: 215,
    sunColor: 0xfff0cc,
    sunIntensity: 2.25,
    hemiSky: 0xffd5a6,
    hemiGround: 0x5c6e3b,
    hemiIntensity: 1.05,
    rimColor: 0xff9e66,
    rimIntensity: 0.75,
    sunPos: [45, 58, -55],
    particleColor: 0xff8c42,
    particleCount: 150,
    particleSpeedY: -0.9,
    particleSize: 0.55,
    hasStars: false,
    hasAurora: false,
    celestialColor: '#fff5b8',
    celestialY: 0.72,
    liquidKind: 'water',
    liquidY: -10,
  },
  cascade_ruins: {
    skyTop: '#1d75a8',
    skyMid: '#58c0d4',
    skyBottom: '#c7f5ea',
    fogColor: 0x8cdce0,
    fogNear: 58,
    fogFar: 225,
    sunColor: 0xffffff,
    sunIntensity: 2.15,
    hemiSky: 0xbff6ff,
    hemiGround: 0x356956,
    hemiIntensity: 1.15,
    rimColor: 0x62f2ff,
    rimIntensity: 0.7,
    sunPos: [-40, 66, -45],
    particleColor: 0xdffcff,
    particleCount: 160,
    particleSpeedY: 0.4,
    particleSize: 0.42,
    hasStars: false,
    hasAurora: false,
    celestialColor: '#fffce0',
    celestialY: 0.76,
    liquidKind: 'water',
    liquidY: -11,
  },
  twilight_shrine: {
    skyTop: '#1b1140',
    skyMid: '#5a2b7c',
    skyBottom: '#f282a6',
    fogColor: 0x3d235e,
    fogNear: 52,
    fogFar: 210,
    sunColor: 0xeed4ff,
    sunIntensity: 1.65,
    hemiSky: 0xb685ff,
    hemiGround: 0x2e214d,
    hemiIntensity: 1.0,
    rimColor: 0x53f3ff,
    rimIntensity: 0.95,
    sunPos: [30, 52, -70],
    particleColor: 0x9ef7ff,
    particleCount: 170,
    particleSpeedY: 0.45,
    particleSize: 0.5,
    hasStars: true,
    hasAurora: true,
    celestialColor: '#ffefcf',
    celestialY: 0.68,
    liquidKind: 'mist',
    liquidY: -12,
  },
  volcanic_foundry: {
    skyTop: '#240f19',
    skyMid: '#7c2418',
    skyBottom: '#ff6b2b',
    fogColor: 0x6b2016,
    fogNear: 48,
    fogFar: 195,
    sunColor: 0xffc088,
    sunIntensity: 1.9,
    hemiSky: 0xff8d5e,
    hemiGround: 0x45120a,
    hemiIntensity: 0.95,
    rimColor: 0xff4e1f,
    rimIntensity: 1.15,
    sunPos: [-35, 48, -65],
    particleColor: 0xffa833,
    particleCount: 190,
    particleSpeedY: 1.8,
    particleSize: 0.48,
    hasStars: false,
    hasAurora: false,
    celestialColor: '#ff944d',
    celestialY: 0.58,
    liquidKind: 'lava',
    liquidY: -10,
  },
  starlight_citadel: {
    skyTop: '#0d1130',
    skyMid: '#2c2f7a',
    skyBottom: '#828cf8',
    fogColor: 0x2a2f70,
    fogNear: 62,
    fogFar: 250,
    sunColor: 0xf4f0ff,
    sunIntensity: 2.0,
    hemiSky: 0xc2c9ff,
    hemiGround: 0x3b356e,
    hemiIntensity: 1.15,
    rimColor: 0xffd76a,
    rimIntensity: 1.0,
    sunPos: [38, 64, -65],
    particleColor: 0xffe885,
    particleCount: 200,
    particleSpeedY: 0.25,
    particleSize: 0.54,
    hasStars: true,
    hasAurora: true,
    celestialColor: '#fff6d1',
    celestialY: 0.74,
    liquidKind: 'cloud',
    liquidY: -14,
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

function createSkyTexture(cfg: BiomeConfig): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const rand = makeSeededRand(cfg.hasStars ? 919 : 717);

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, cfg.skyTop);
  grad.addColorStop(0.48, cfg.skyMid);
  grad.addColorStop(0.75, cfg.skyBottom);
  grad.addColorStop(1.0, cfg.skyMid);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  if (cfg.hasStars) {
    for (let i = 0; i < 240; i++) {
      const x = rand() * 512;
      const y = rand() * 320;
      const r = 0.6 + rand() * 1.9;
      ctx.fillStyle = `rgba(255,250,235,${0.4 + rand() * 0.6})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (cfg.hasAurora) {
    for (let b = 0; b < 3; b++) {
      ctx.save();
      const ag = ctx.createLinearGradient(0, 80 + b * 36, 512, 160 + b * 36);
      ag.addColorStop(0, 'rgba(83,243,255,0)');
      ag.addColorStop(0.35, b % 2 === 0 ? 'rgba(83,243,255,0.28)' : 'rgba(220,115,255,0.26)');
      ag.addColorStop(0.65, b % 2 === 0 ? 'rgba(255,140,220,0.22)' : 'rgba(130,255,220,0.24)');
      ag.addColorStop(1, 'rgba(83,243,255,0)');
      ctx.fillStyle = ag;
      ctx.beginPath();
      ctx.moveTo(0, 120 + b * 34);
      for (let x = 0; x <= 512; x += 32) {
        ctx.lineTo(x, 110 + b * 34 + Math.sin(x * 0.025 + b * 1.7) * 26);
      }
      ctx.lineTo(512, 200 + b * 34);
      ctx.lineTo(0, 200 + b * 34);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  // Painted sun or moon glow
  const cx = 256;
  const cy = (1 - cfg.celestialY) * 320 + 60;
  const halo = ctx.createRadialGradient(cx, cy, 8, cx, cy, 90);
  halo.addColorStop(0, cfg.celestialColor);
  halo.addColorStop(0.28, 'rgba(255,244,200,0.55)');
  halo.addColorStop(1, 'rgba(255,244,200,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, 90, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildToriiMesh(color = 0xc9312b, accent = 0x261a24, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const redMat = new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.05 });
  const darkMat = new THREE.MeshStandardMaterial({ color: accent, roughness: 0.6 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xffcf59,
    emissive: 0x6b4700,
    emissiveIntensity: 0.35,
    metalness: 0.55,
    roughness: 0.3,
  });

  const pillarGeo = new THREE.CylinderGeometry(0.45, 0.58, 9, 10);
  const left = new THREE.Mesh(pillarGeo, redMat);
  left.position.set(-3.4, 4.5, 0);
  const right = new THREE.Mesh(pillarGeo, redMat);
  right.position.set(3.4, 4.5, 0);

  const baseGeo = new THREE.BoxGeometry(1.4, 0.8, 1.4);
  const lb = new THREE.Mesh(baseGeo, darkMat);
  lb.position.set(-3.4, 0.4, 0);
  const rb = new THREE.Mesh(baseGeo, darkMat);
  rb.position.set(3.4, 0.4, 0);

  const lowerBeam = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.72, 0.78), redMat);
  lowerBeam.position.set(0, 7.1, 0);

  const upperBeam = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.95, 1.15), redMat);
  upperBeam.position.set(0, 9.0, 0);

  const capBeam = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.45, 1.42), darkMat);
  capBeam.position.set(0, 9.6, 0);

  const plaque = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.4, 0.35), goldMat);
  plaque.position.set(0, 8.0, 0);

  g.add(left, right, lb, rb, lowerBeam, upperBeam, capBeam, plaque);
  g.scale.setScalar(scale);
  return g;
}

function buildMapleTree(rand: () => number, palette: number[]): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b402a, roughness: 0.9 });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.78, 5.5 + rand() * 3.5, 8), trunkMat);
  trunk.position.y = 2.7;
  trunk.rotation.z = (rand() - 0.5) * 0.14;
  g.add(trunk);

  const leafColor = palette[Math.floor(rand() * palette.length)];
  const leafMat = new THREE.MeshStandardMaterial({ color: leafColor, roughness: 0.72 });
  const puffs = 3 + Math.floor(rand() * 2);
  for (let i = 0; i < puffs; i++) {
    const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(2.1 + rand() * 1.4, 1), leafMat);
    puff.position.set(
      (rand() - 0.5) * 2.6,
      5.8 + rand() * 2.8,
      (rand() - 0.5) * 2.6
    );
    puff.scale.y = 0.72;
    g.add(puff);
  }
  return g;
}

function buildStoneLantern(): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x8e8983, roughness: 0.85 });
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xffe48c });

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 3.2, 6), stoneMat);
  post.position.y = 1.6;
  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.25, 1.3), stoneMat);
  deck.position.y = 3.25;
  const lantern = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.85, 0.82), glowMat);
  lantern.position.y = 3.8;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.25, 0.75, 4), stoneMat);
  roof.position.y = 4.55;
  roof.rotation.y = Math.PI / 4;
  g.add(post, deck, lantern, roof);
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

  // Sky Dome (follows player XZ so horizon never feels close)
  const skyTex = createSkyTexture(cfg);
  disposableTex.push(skyTex);
  const skyGeo = new THREE.SphereGeometry(280, 28, 20);
  const skyMat = new THREE.MeshBasicMaterial({
    map: skyTex,
    side: THREE.BackSide,
    fog: false,
    depthWrite: false,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  root.add(skyDome);
  disposableGeos.push(skyGeo);
  disposableMats.push(skyMat);

  // Lighting rig: vibrant hero-readable 3-point + hemisphere setup
  const hemi = new THREE.HemisphereLight(cfg.hemiSky, cfg.hemiGround, cfg.hemiIntensity);
  root.add(hemi);

  const sun = new THREE.DirectionalLight(cfg.sunColor, cfg.sunIntensity);
  sun.position.set(cfg.sunPos[0], cfg.sunPos[1], cfg.sunPos[2]);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.near = 10;
  sun.shadow.camera.far = 220;
  const d = 55;
  sun.shadow.camera.left = -d;
  sun.shadow.camera.right = d;
  sun.shadow.camera.top = d;
  sun.shadow.camera.bottom = -d;
  sun.shadow.bias = -0.0008;
  root.add(sun);
  root.add(sun.target);

  const rim = new THREE.DirectionalLight(cfg.rimColor, cfg.rimIntensity);
  rim.position.set(-cfg.sunPos[0] * 0.7, 24, cfg.sunPos[2] * -0.5);
  root.add(rim);

  // Animated floor plane (water / lava / twilight mist / celestial cloud sea)
  const planeGeo = new THREE.PlaneGeometry(360, 480, 1, 1);
  let liquidMat: THREE.MeshBasicMaterial;
  let scrollTex: THREE.CanvasTexture | null = null;
  if (cfg.liquidKind === 'water') {
    scrollTex = textures.water.clone();
    scrollTex.needsUpdate = true;
    scrollTex.repeat.set(16, 22);
    disposableTex.push(scrollTex);
    liquidMat = new THREE.MeshBasicMaterial({
      map: scrollTex,
      transparent: true,
      opacity: 0.76,
    });
  } else if (cfg.liquidKind === 'lava') {
    scrollTex = textures.lava.clone();
    scrollTex.needsUpdate = true;
    scrollTex.repeat.set(14, 18);
    disposableTex.push(scrollTex);
    liquidMat = new THREE.MeshBasicMaterial({
      map: scrollTex,
      transparent: false,
    });
  } else if (cfg.liquidKind === 'mist') {
    liquidMat = new THREE.MeshBasicMaterial({
      color: 0x3b2166,
      transparent: true,
      opacity: 0.65,
    });
  } else {
    liquidMat = new THREE.MeshBasicMaterial({
      color: 0x626cb8,
      transparent: true,
      opacity: 0.42,
    });
  }
  const liquidPlane = new THREE.Mesh(planeGeo, liquidMat);
  liquidPlane.rotation.x = -Math.PI / 2;
  liquidPlane.position.set(0, cfg.liquidY, -110);
  root.add(liquidPlane);
  disposableGeos.push(planeGeo);
  disposableMats.push(liquidMat);

  // Ambient floating particles (leaves, spray, fireflies, embers, stardust)
  const pCount = cfg.particleCount;
  const pPositions = new Float32Array(pCount * 3);
  const pSeeds = new Float32Array(pCount);
  const rand = makeSeededRand(biome.length * 1337 + 42);
  for (let i = 0; i < pCount; i++) {
    pPositions[i * 3 + 0] = (rand() - 0.5) * 70;
    pPositions[i * 3 + 1] = rand() * 34 - 4;
    pPositions[i * 3 + 2] = (rand() - 0.5) * 70;
    pSeeds[i] = rand() * Math.PI * 2;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
  const pMat = new THREE.PointsMaterial({
    color: cfg.particleColor,
    size: cfg.particleSize,
    map: biome === 'starlight_citadel' ? textures.starParticle : textures.softParticle,
    transparent: true,
    opacity: 0.88,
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

  // Animated scenery lists
  const animatedRings: THREE.Object3D[] = [];
  const animatedFloaters: Array<{ obj: THREE.Object3D; baseY: number; phase: number; amp: number }> = [];
  const waterfallTexList: THREE.CanvasTexture[] = [];

  // Biome-specific distant scenic architecture (kept safely outside playable lanes!)
  if (biome === 'amber_forest') {
    const autumnPalette = [0xe85d2a, 0xf29f29, 0xd93829, 0xf4c430];
    const islandMat = new THREE.MeshStandardMaterial({ color: 0x7d6548, roughness: 0.9 });
    const topMat = new THREE.MeshStandardMaterial({ map: textures.grassAmber, roughness: 0.85 });
    for (let z = 18; z >= -230; z -= 22) {
      for (const side of [-1, 1]) {
        const x = side * (25 + rand() * 14);
        const y = -6 + rand() * 9;
        const r = 6.5 + rand() * 4.5;
        const rock = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.45, 11, 7), islandMat);
        rock.position.set(x, y, z);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.4, r, 1.2, 7), topMat);
        cap.position.set(x, y + 5.8, z);
        root.add(rock, cap);

        const tree = buildMapleTree(rand, autumnPalette);
        tree.position.set(x + (rand() - 0.5) * 2, y + 6.2, z + (rand() - 0.5) * 2);
        tree.scale.setScalar(0.9 + rand() * 0.55);
        root.add(tree);

        if (rand() > 0.45) {
          const lan = buildStoneLantern();
          lan.position.set(x - side * (r * 0.55), y + 6.2, z);
          root.add(lan);
        }
      }
    }
    // Distant warm Torii landmark beyond horizon
    const vistaTorii = buildToriiMesh(0xd43d2c, 0x3b2620, 2.2);
    vistaTorii.position.set(0, 6, -245);
    root.add(vistaTorii);
  } else if (biome === 'cascade_ruins') {
    const stoneMat = new THREE.MeshStandardMaterial({ map: textures.stoneMasonry, roughness: 0.8 });
    const mossMat = new THREE.MeshStandardMaterial({ map: textures.grassMoss, roughness: 0.85 });
    const wfTex = textures.waterfall.clone();
    wfTex.needsUpdate = true;
    wfTex.repeat.set(1, 3);
    waterfallTexList.push(wfTex);
    disposableTex.push(wfTex);
    const wfMat = new THREE.MeshBasicMaterial({
      map: wfTex,
      transparent: true,
      opacity: 0.82,
      side: THREE.DoubleSide,
    });

    for (let z = 14; z >= -240; z -= 26) {
      for (const side of [-1, 1]) {
        const x = side * (28 + rand() * 14);
        const h = 34 + rand() * 20;
        const cliff = new THREE.Mesh(new THREE.BoxGeometry(14 + rand() * 6, h, 14 + rand() * 6), stoneMat);
        cliff.position.set(x, h * 0.5 - 12, z);
        const mossCap = new THREE.Mesh(new THREE.BoxGeometry(15 + rand() * 5, 2.2, 15 + rand() * 5), mossMat);
        mossCap.position.set(x, h - 11.5, z);
        root.add(cliff, mossCap);

        // Cascading waterfalls on cliffs!
        if (rand() > 0.35) {
          const fall = new THREE.Mesh(new THREE.PlaneGeometry(5.5 + rand() * 2.5, h), wfMat);
          fall.position.set(x - side * 8.2, h * 0.5 - 12, z);
          fall.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
          root.add(fall);
        }
      }
      // Majestic overhead mossy ruins arch every ~52m
      if (Math.abs(z) % 52 < 8) {
        const arch = new THREE.Mesh(new THREE.TorusGeometry(28, 2.6, 8, 24, Math.PI), stoneMat);
        arch.position.set(0, -1, z - 8);
        root.add(arch);
      }
    }
  } else if (biome === 'twilight_shrine') {
    const runeMat = new THREE.MeshStandardMaterial({
      map: textures.twilightRunes,
      roughness: 0.55,
      emissive: 0x3b1266,
      emissiveIntensity: 0.35,
    });
    for (let z = 12; z >= -240; z -= 26) {
      for (const side of [-1, 1]) {
        const x = side * (25 + rand() * 14);
        const y = -2 + rand() * 14;
        const torii = buildToriiMesh(side > 0 ? 0xd93c84 : 0x45d9e8, 0x22163b, 0.95 + rand() * 0.45);
        torii.position.set(x, y, z);
        torii.rotation.y = side * 0.45;
        root.add(torii);
        animatedFloaters.push({ obj: torii, baseY: y, phase: rand() * Math.PI * 2, amp: 1.1 });

        const shrinePillar = new THREE.Mesh(new THREE.BoxGeometry(3.2, 16 + rand() * 10, 3.2), runeMat);
        shrinePillar.position.set(x + side * 9, y - 6, z - 8);
        root.add(shrinePillar);
      }
      // Floating halo ring high above the path
      if (Math.abs(z) % 52 < 10) {
        const halo = new THREE.Mesh(
          new THREE.TorusGeometry(16, 0.5, 8, 36),
          new THREE.MeshBasicMaterial({
            color: z % 2 === 0 ? 0xe05cff : 0x53f3ff,
            transparent: true,
            opacity: 0.65,
          })
        );
        halo.position.set(0, 26, z);
        root.add(halo);
        animatedRings.push(halo);
      }
    }
  } else if (biome === 'volcanic_foundry') {
    const obsidianMat = new THREE.MeshStandardMaterial({
      map: textures.obsidianMagma,
      roughness: 0.7,
      emissive: 0x5c1404,
      emissiveIntensity: 0.45,
    });
    const crystalMat = new THREE.MeshStandardMaterial({
      color: 0xff6b24,
      emissive: 0xff3b00,
      emissiveIntensity: 0.75,
      roughness: 0.25,
      metalness: 0.2,
    });
    for (let z = 14; z >= -240; z -= 24) {
      for (const side of [-1, 1]) {
        const x = side * (26 + rand() * 16);
        const h = 28 + rand() * 26;
        const spire = new THREE.Mesh(new THREE.ConeGeometry(7 + rand() * 4, h, 6), obsidianMat);
        spire.position.set(x, h * 0.5 - 12, z);
        root.add(spire);

        // Glowing volcanic crystals jutting out
        const crys = new THREE.Mesh(new THREE.OctahedronGeometry(2.6 + rand() * 1.8, 0), crystalMat);
        crys.position.set(x - side * 4.5, 4 + rand() * 10, z);
        crys.scale.set(0.65, 2.1, 0.65);
        crys.rotation.z = side * 0.5;
        root.add(crys);
      }
    }
    // Giant lava forge gear silhouettes far along the sides
    const gearMat = new THREE.MeshStandardMaterial({ color: 0x3b2c2a, metalness: 0.75, roughness: 0.4 });
    for (const z of [-55, -120, -185]) {
      const gear = new THREE.Mesh(new THREE.TorusGeometry(18, 2.0, 8, 12), gearMat);
      gear.position.set(z === -120 ? -36 : 36, 10, z);
      gear.rotation.y = Math.PI / 2;
      root.add(gear);
      animatedRings.push(gear);
    }
  } else if (biome === 'starlight_citadel') {
    const marbleMat = new THREE.MeshStandardMaterial({
      map: textures.celestialGold,
      roughness: 0.35,
      metalness: 0.25,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xffd76a,
      emissive: 0x735200,
      emissiveIntensity: 0.55,
      metalness: 0.7,
      roughness: 0.22,
    });

    for (let z = 14; z >= -245; z -= 26) {
      for (const side of [-1, 1]) {
        const x = side * (25 + rand() * 14);
        const y = -4 + rand() * 16;
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.1, 24, 10), marbleMat);
        pillar.position.set(x, y, z);
        const cap = new THREE.Mesh(new THREE.OctahedronGeometry(2.3, 0), goldMat);
        cap.position.set(x, y + 14, z);
        root.add(pillar, cap);
        animatedFloaters.push({ obj: cap, baseY: y + 14, phase: rand() * Math.PI * 2, amp: 1.4 });
      }
      // Grand rotating celestial astrolabe rings framing the skyway
      if (Math.abs(z) % 52 < 10) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(24, 0.55, 10, 48), goldMat);
        ring.position.set(0, 14, z);
        root.add(ring);
        animatedRings.push(ring);
      }
    }
    // Giant sanctuary halo behind the Final Boss Arena!
    const arenaHalo = new THREE.Mesh(new THREE.TorusGeometry(28, 1.1, 12, 64), goldMat);
    arenaHalo.position.set(0, 16, -245);
    root.add(arenaHalo);
    animatedRings.push(arenaHalo);
  }

  return {
    update: (dt, time, playerPos) => {
      const px = playerPos.x;
      const py = playerPos.y;
      const pz = playerPos.z;

      // Keep sky dome and sun shadow frustum centered around player
      skyDome.position.set(px, py * 0.2, pz);
      sun.position.set(px + cfg.sunPos[0], cfg.sunPos[1], pz + cfg.sunPos[2]);
      sun.target.position.set(px, py, pz);
      sun.target.updateMatrixWorld();

      if (scrollTex) {
        if (cfg.liquidKind === 'water') {
          scrollTex.offset.x = (time * 0.04) % 1;
          scrollTex.offset.y = (time * 0.025) % 1;
        } else {
          scrollTex.offset.x = (time * 0.02) % 1;
          scrollTex.offset.y = (time * -0.015) % 1;
        }
      }
      for (const wf of waterfallTexList) {
        wf.offset.y = (time * 0.85) % 1;
      }

      // Wrap ambient particles seamlessly in a cube following the player
      const attr = pGeo.getAttribute('position') as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      for (let i = 0; i < pCount; i++) {
        const idx = i * 3;
        const seed = pSeeds[i];
        arr[idx + 0] += Math.sin(time * 1.1 + seed) * dt * 0.8;
        arr[idx + 1] += cfg.particleSpeedY * dt;
        arr[idx + 2] += Math.cos(time * 0.9 + seed) * dt * 0.6;

        // Re-wrap around player
        if (arr[idx + 0] - px > 35) arr[idx + 0] -= 70;
        if (arr[idx + 0] - px < -35) arr[idx + 0] += 70;
        if (arr[idx + 2] - pz > 35) arr[idx + 2] -= 70;
        if (arr[idx + 2] - pz < -35) arr[idx + 2] += 70;
        if (arr[idx + 1] - py > 20) arr[idx + 1] -= 34;
        if (arr[idx + 1] - py < -14) arr[idx + 1] += 34;
      }
      attr.needsUpdate = true;

      for (let i = 0; i < animatedRings.length; i++) {
        animatedRings[i].rotation.z = time * (i % 2 === 0 ? 0.28 : -0.22);
      }
      for (const fl of animatedFloaters) {
        fl.obj.position.y = fl.baseY + Math.sin(time * 1.3 + fl.phase) * fl.amp;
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
