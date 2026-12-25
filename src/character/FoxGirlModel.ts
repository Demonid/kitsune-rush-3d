import * as THREE from 'three';
import type { PlayerState } from '../types';
import { FoxGirlAnimator, type FoxGirlRig } from './FoxGirlAnimator';
import { createFoxGirlTextures, type FaceExpression, type FoxGirlTextureSet } from './FoxGirlTextures';

/**
 * Helper: whisper-soft warm-espresso inverted-hull rim ONLY for smooth closed
 * convex shapes (head, torso, puffy sleeves, skirt, tail cushions, sneakers).
 * Strictly capped <= 1.024 so silhouettes stay silky and clean with zero jagged spikes!
 */
function addSoftRim(
  parent: THREE.Object3D,
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  scale = 1.02,
): THREE.Mesh {
  const m = new THREE.Mesh(geometry, material);
  m.scale.setScalar(Math.min(scale, 1.024));
  m.castShadow = false;
  m.receiveShadow = false;
  parent.add(m);
  return m;
}

/**
 * Smooth sculpted pleated mini-skirt geometry (high radial subdivision for crisp silky pleats).
 */
function createPleatedSkirtGeometry(
  topR: number,
  botR: number,
  height: number,
  pleats = 16,
  radialSegs = 80,
): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(topR, botR, height, radialSegs, 6, true);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = Math.max(0, Math.min(1, (height * 0.5 - y) / height));
    const ang = Math.atan2(z, x);
    const wave = Math.sin(ang * pleats) * 0.022 * (0.2 + 0.8 * t);
    const r = Math.hypot(x, z);
    if (r > 0.001) {
      const flare = 1 + t * t * 0.10;
      const nr = r * flare + wave;
      pos.setX(i, (x / r) * nr);
      pos.setZ(i, (z / r) * nr);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Smooth parametric lofted anime hair ribbon with an elliptical cross-section
 * tapering organically to a silky feathered point (zero boxy edges, zero sharp black spikes!).
 * Pivoted cleanly at its root (y = 0) and extending downward (-Y).
 */
function createSmoothHairRibbon(
  width: number,
  length: number,
  thickness: number,
  curveZ = 0.04,
  flareX = 0.0,
  tipCurlZ = 0.02,
  uSegs = 12,
  vSegs = 18,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let v = 0; v <= vSegs; v++) {
    const t = v / vSegs; // 0 = root, 1 = silky tip
    // Full rounded mid-upper body, gently tapering to a smooth pointed tip (never degenerate 0 radius)
    const widthProfile =
      t < 0.24
        ? 0.88 + Math.sin((t / 0.24) * Math.PI * 0.5) * 0.26
        : Math.max(0.028, Math.pow(1 - (t - 0.24) / 0.76, 0.82) * 1.14);
    const thickProfile =
      t < 0.2
        ? 0.9 + t * 0.5
        : Math.max(0.032, Math.pow(1 - (t - 0.2) / 0.8, 0.94));

    const rx = width * 0.5 * widthProfile;
    const rz = thickness * 0.5 * thickProfile;

    const cx = Math.pow(t, 1.8) * flareX;
    const cy = -t * length;
    const cz = -Math.sin(t * Math.PI * 0.85) * curveZ + Math.pow(t, 2.3) * tipCurlZ;

    for (let u = 0; u <= uSegs; u++) {
      const s = u / uSegs;
      const theta = s * Math.PI * 2;
      const px = cx + Math.cos(theta) * rx;
      const pz = cz + Math.sin(theta) * rz;
      positions.push(px, cy, pz);
      uvs.push(s, 1 - t);
    }
  }

  const stride = uSegs + 1;
  for (let v = 0; v < vSegs; v++) {
    for (let u = 0; u < uSegs; u++) {
      const a = v * stride + u;
      const b = a + 1;
      const c = (v + 1) * stride + u;
      const d = c + 1;
      // Outward-facing winding (du x dv points away from ribbon centerline)
      indices.push(a, b, c);
      indices.push(b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Plush pointed fox ear with smooth almond cross-section and smooth vertex-color
 * gradient transitioning seamlessly from dusty rose-cocoa base to soft espresso tip!
 */
function createPlushFoxEarGeometry(baseR: number, height: number): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(baseR, 24, 18);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  const colBase = new THREE.Color(0xc48e86);
  const colMid = new THREE.Color(0x9a6462);
  const colTip = new THREE.Color(0x2d1f26);
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    // Remap sphere Y [-baseR, +baseR] to [0, height]
    const t = Math.max(0, Math.min(1, (y + baseR) / (2 * baseR)));
    // Plush wide base tapering smoothly to a gentle cute fox-ear point
    const profile = Math.pow(1 - t, 0.72) * (1 + Math.sin(t * Math.PI) * 0.34);
    const nx = x * 1.18 * (0.14 + 0.86 * profile);
    const nz = z * 0.56 * (0.16 + 0.84 * profile) - t * t * 0.036;
    const ny = t * height;
    pos.setXYZ(i, nx, ny, nz);

    if (t < 0.52) {
      tmp.copy(colBase).lerp(colMid, t / 0.52);
    } else {
      tmp.copy(colMid).lerp(colTip, Math.pow((t - 0.52) / 0.48, 0.9));
    }
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Smooth plush rounded teardrop tuft (for inner ear cream fluff — no sharp flat cones!).
 */
function createPlushFluffPuff(rx: number, ry: number, rz: number): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(1, 14, 12);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = Math.max(0, Math.min(1, (y + 1) * 0.5));
    const taper = 1 - Math.pow(t, 1.8) * 0.72;
    pos.setXYZ(i, x * rx * taper, t * ry, z * rz * taper);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Smooth voluminous plush fox tail segment using sculpted overlapping ovoid cushions
 * with vertex-color fur blending (NO flat jagged cones!).
 */
function createPlushTailSegment(
  rStart: number,
  rMid: number,
  rEnd: number,
  length: number,
  colorStart: number,
  colorEnd: number,
  mat: THREE.Material,
  matSoftRim: THREE.Material,
  lobeCount: number,
  lobeMat?: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();

  const uSegs = 22;
  const vSegs = 12;
  const geo = new THREE.CylinderGeometry(1, 1, length, uSegs, vSegs, false);
  geo.rotateX(-Math.PI * 0.5);
  geo.translate(0, 0, -length * 0.5);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const c0 = new THREE.Color(colorStart);
  const c1 = new THREE.Color(colorEnd);
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = Math.max(0, Math.min(1, -z / length));
    // Smooth plush bezier bell profile along segment
    const oneMinus = 1 - t;
    const r = oneMinus * oneMinus * rStart + 2 * oneMinus * t * rMid + t * t * rEnd;
    const puff = 1 + Math.sin(t * Math.PI) * 0.14;
    pos.setX(i, x * r * puff * 1.06);
    pos.setY(i, y * r * puff * 1.12);
    tmp.copy(c0).lerp(c1, t);
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const body = new THREE.Mesh(geo, mat);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);
  addSoftRim(g, geo, matSoftRim, 1.018);

  // Overlapping soft rounded fur lobes (plush pillow texture, zero spiky cones!)
  if (lobeCount > 0) {
    const lGeo = createPlushFluffPuff(rMid * 0.34, length * 0.42, rMid * 0.28);
    lGeo.rotateX(-Math.PI * 0.58);
    const lMat = lobeMat ?? mat;
    for (let i = 0; i < lobeCount; i++) {
      const ang = (i / lobeCount) * Math.PI * 2 + 0.4;
      const lobe = new THREE.Mesh(lGeo, lMat);
      const rad = rMid * 0.56;
      lobe.position.set(Math.cos(ang) * rad, Math.sin(ang) * rad * 1.04, -length * 0.46);
      lobe.rotation.z = ang - Math.PI * 0.5;
      lobe.castShadow = true;
      g.add(lobe);
    }
  }

  return g;
}

/**
 * Smooth rounded chunky high-top sneaker vamp (replaces boxy BoxGeometry).
 */
function createRoundedSneakerBody(w: number, h: number, d: number): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(1, 20, 14);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    // Superellipsoid-like plush rounded shoe shape with flatter sole
    const sx = Math.sign(x) * Math.pow(Math.abs(x), 0.72) * w * 0.5;
    const syRaw = Math.sign(y) * Math.pow(Math.abs(y), 0.74);
    const sy = (syRaw < 0 ? syRaw * 0.65 : syRaw * 1.08) * h * 0.5;
    const sz = Math.sign(z) * Math.pow(Math.abs(z), 0.72) * d * 0.5;
    pos.setXYZ(i, sx, sy, sz);
  }
  geo.computeVertexNormals();
  return geo;
}

interface AfterimageGhost {
  group: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  tail: THREE.Group;
  material: THREE.MeshBasicMaterial;
  active: boolean;
  age: number;
  lifetime: number;
  baseScale: THREE.Vector3;
}

const TRAIL_SAMPLES = 22;
const GHOST_POOL_SIZE = 4;
const GHOST_INTERVAL = 0.055;
const GHOST_LIFETIME = 0.28;

/**
 * Kira — upgraded stylized 3D anime fox-girl protagonist (~1.75 units tall).
 * Silky hair curves, zero jagged black triangles, 1024x1024 jewel-eyed face,
 * plush voluminous 5-segment fox tail with cream-white tip, dynamic foxfire
 * tail ribbon trail, glowing afterimage ghosts, and Fever shimmer aura.
 */
export class FoxGirlCharacter {
  public readonly root: THREE.Group;
  public readonly shadowRing: THREE.Mesh;
  public readonly spinVortex: THREE.Group;
  public readonly shieldAura: THREE.Mesh;

  private readonly textures: FoxGirlTextureSet;
  private readonly animator: FoxGirlAnimator;
  private readonly rig: FoxGirlRig;
  private readonly faceMat: THREE.MeshStandardMaterial;
  private readonly shadowMat: THREE.MeshBasicMaterial;

  // World-space deluxe VFX (auto-attached to root.parent!)
  private readonly worldFxGroup: THREE.Group;
  private worldFxParent: THREE.Object3D | null = null;
  private readonly tailTipLocal = new THREE.Vector3(0, 0.12, -0.44);
  private readonly tmpWorldTip = new THREE.Vector3();
  private readonly tmpDir = new THREE.Vector3();
  private readonly tmpRight = new THREE.Vector3();
  private readonly tmpCross = new THREE.Vector3();
  private readonly camForwardApprox = new THREE.Vector3(0, 0, 1);

  // Foxfire tail ribbon ring/shift buffer (2 crossed perpendicular strips for lush 3D volume)
  private readonly trailPoints: THREE.Vector3[] = Array.from({ length: TRAIL_SAMPLES }, () => new THREE.Vector3());
  private trailCount = 0;
  private trailIntensity = 0;
  private trailSampleAccum = 0;
  private readonly trailGeo: THREE.BufferGeometry;
  private readonly trailMat: THREE.MeshBasicMaterial;
  private readonly trailMesh: THREE.Mesh;
  private readonly trailPositions: Float32Array;
  private readonly trailColors: Float32Array;

  // Pooled translucent glowing peach-amber holographic Kira afterimage silhouettes
  private readonly ghosts: AfterimageGhost[] = [];
  private readonly ghostGeometries: THREE.BufferGeometry[] = [];
  private ghostTimer = 0;
  private ghostCursor = 0;
  private lastStateSnapshot: PlayerState | null = null;

  private isShadowGrounded = true;
  private invulnClock = 0;

  constructor() {
    this.textures = createFoxGirlTextures();
    this.animator = new FoxGirlAnimator();
    this.root = new THREE.Group();
    this.root.name = 'KiraRoot';

    // --- Silky Soft Indie-AAA Materials (zero emissive wash on skin/face so eyes POP under bloom!) ---
    const matSkin = new THREE.MeshStandardMaterial({
      color: 0xf4cfb9,
      roughness: 0.94,
      metalness: 0.0,
    });
    const matSkinRim = new THREE.MeshBasicMaterial({
      color: 0x734440,
      side: THREE.BackSide,
    });
    const matSoftRim = new THREE.MeshBasicMaterial({
      color: 0x45292b, // warm espresso, never harsh pure black
      side: THREE.BackSide,
    });

    this.faceMat = new THREE.MeshStandardMaterial({
      map: this.textures.faces.happy,
      color: 0xefd6c8, // keep lit face safely below UnrealBloom threshold 0.84
      roughness: 0.96,
      metalness: 0.0,
    });

    const matHair = new THREE.MeshStandardMaterial({
      map: this.textures.hair,
      roughness: 0.68,
      metalness: 0.02,
      emissive: 0x3b201e,
      emissiveIntensity: 0.03,
    });
    const matHairSolid = new THREE.MeshStandardMaterial({
      color: 0xbc8a82,
      roughness: 0.70,
      metalness: 0.02,
      emissive: 0x3b201e,
      emissiveIntensity: 0.03,
    });
    const matHairDark = new THREE.MeshStandardMaterial({
      color: 0xa06d67,
      roughness: 0.74,
      metalness: 0.02,
      emissive: 0x2e1716,
      emissiveIntensity: 0.02,
    });

    const matEarOuter = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.84,
      metalness: 0.0,
    });
    const matEarInner = new THREE.MeshStandardMaterial({
      map: this.textures.earInner,
      roughness: 0.92,
      metalness: 0.0,
      side: THREE.DoubleSide,
    });
    const matFluffCream = new THREE.MeshStandardMaterial({
      color: 0xf4e6da,
      roughness: 0.94,
      metalness: 0.0,
    });

    const matSweater = new THREE.MeshStandardMaterial({
      map: this.textures.sweater,
      roughness: 0.88,
      metalness: 0.0,
    });
    const matSweaterPlain = new THREE.MeshStandardMaterial({
      map: this.textures.sweaterPlain,
      roughness: 0.88,
      metalness: 0.0,
    });

    const matDarkTrim = new THREE.MeshStandardMaterial({
      color: 0x261e24,
      roughness: 0.7,
      metalness: 0.08,
    });
    const matSilver = new THREE.MeshStandardMaterial({
      color: 0xf0eaf0,
      metalness: 0.84,
      roughness: 0.2,
    });

    const matPlaid = new THREE.MeshStandardMaterial({
      map: this.textures.plaid,
      roughness: 0.82,
      metalness: 0.0,
      side: THREE.DoubleSide,
    });
    const matLace = new THREE.MeshStandardMaterial({
      map: this.textures.lace,
      transparent: true,
      alphaTest: 0.22,
      side: THREE.DoubleSide,
      roughness: 0.88,
      emissive: 0xf2e4dc,
      emissiveIntensity: 0.08,
    });

    const matStocking = new THREE.MeshStandardMaterial({
      map: this.textures.stocking,
      roughness: 0.74,
      metalness: 0.04,
    });
    const matSneakerUpper = new THREE.MeshStandardMaterial({
      map: this.textures.sneakerUpper,
      roughness: 0.62,
      metalness: 0.06,
    });
    const matSneakerPink = new THREE.MeshStandardMaterial({
      color: 0xea849b,
      roughness: 0.66,
      metalness: 0.02,
      emissive: 0x6a2838,
      emissiveIntensity: 0.06,
    });
    const matSneakerSole = new THREE.MeshStandardMaterial({
      color: 0xf7eee6,
      roughness: 0.78,
      metalness: 0.0,
    });
    const matSneakerBottom = new THREE.MeshStandardMaterial({
      color: 0xc87494,
      roughness: 0.75,
      metalness: 0.0,
    });

    const matTailVert = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.9,
      metalness: 0.0,
    });
    const matTailLobe = new THREE.MeshStandardMaterial({
      color: 0xb78077,
      roughness: 0.9,
      metalness: 0.0,
    });
    const matTailCream = new THREE.MeshStandardMaterial({
      color: 0xf2e3d7,
      roughness: 0.92,
      metalness: 0.0,
    });

    const matStarPink = new THREE.MeshStandardMaterial({
      color: 0xf0a2b2,
      roughness: 0.45,
      metalness: 0.25,
    });
    const matStarGem = new THREE.MeshBasicMaterial({
      color: 0xffe296,
      toneMapped: false,
    });

    // --- Core Rig Hierarchy ---
    const bodyPivot = new THREE.Group();
    bodyPivot.name = 'BodyPivot';
    this.root.add(bodyPivot);

    const hips = new THREE.Group();
    hips.position.set(0, 0.84, 0);
    bodyPivot.add(hips);

    // Pelvis shorts/base under skirt
    const pelvisGeo = new THREE.SphereGeometry(0.148, 18, 14);
    pelvisGeo.scale(1.06, 0.72, 0.88);
    const pelvis = new THREE.Mesh(pelvisGeo, matDarkTrim);
    pelvis.position.y = -0.02;
    hips.add(pelvis);

    // --- Crisp Pleated Forest-Green Tartan Mini-Skirt ---
    const skirtGroup = new THREE.Group();
    skirtGroup.position.set(0, 0.14, 0);
    hips.add(skirtGroup);

    const skirtGeo = createPleatedSkirtGeometry(0.136, 0.262, 0.265, 16, 80);
    const skirtMesh = new THREE.Mesh(skirtGeo, matPlaid);
    skirtMesh.position.y = -0.132;
    skirtMesh.castShadow = true;
    skirtMesh.receiveShadow = true;
    skirtGroup.add(skirtMesh);
    addSoftRim(skirtGroup, skirtGeo, matSoftRim, 1.018).position.y = -0.132;

    // White scalloped lace petticoat rim cleanly peeking out beneath hem
    const laceGeo = createPleatedSkirtGeometry(0.228, 0.282, 0.088, 14, 60);
    const laceMesh = new THREE.Mesh(laceGeo, matLace);
    laceMesh.position.y = -0.26;
    skirtGroup.add(laceMesh);

    // Dark leather belt + beveled silver buckle
    const beltGeo = new THREE.CylinderGeometry(0.144, 0.152, 0.05, 32);
    beltGeo.scale(1.06, 1, 0.88);
    const belt = new THREE.Mesh(beltGeo, matDarkTrim);
    belt.position.y = -0.015;
    belt.castShadow = true;
    skirtGroup.add(belt);

    const buckleGeo = new THREE.BoxGeometry(0.072, 0.058, 0.022);
    const buckle = new THREE.Mesh(buckleGeo, matSilver);
    buckle.position.set(0, -0.015, 0.134);
    skirtGroup.add(buckle);
    const buckleInner = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.032, 0.026), matDarkTrim);
    buckleInner.position.set(0, -0.015, 0.134);
    skirtGroup.add(buckleInner);

    // --- Spine, Midriff & Off-Shoulder Peach Ribbed Sweater ---
    const spine = new THREE.Group();
    spine.position.set(0, 0.12, 0);
    hips.add(spine);

    const waistGeo = new THREE.CylinderGeometry(0.108, 0.124, 0.155, 24);
    waistGeo.scale(1.08, 1, 0.82);
    const waist = new THREE.Mesh(waistGeo, matSkin);
    waist.position.y = 0.075;
    waist.castShadow = true;
    spine.add(waist);

    // Cropped peach ribbed sweater body (seam at back -Z so lace-up faces front +Z!)
    const torsoGeo = new THREE.CylinderGeometry(0.14, 0.12, 0.245, 32);
    torsoGeo.rotateY(Math.PI);
    torsoGeo.scale(1.08, 1, 0.86);
    const torso = new THREE.Mesh(torsoGeo, matSweater);
    torso.position.y = 0.242;
    torso.castShadow = true;
    torso.receiveShadow = true;
    spine.add(torso);
    addSoftRim(spine, torsoGeo, matSoftRim, 1.018).position.y = 0.242;

    // Gentle sculpted chest fullness in matching peach knit
    const bustGeo = new THREE.SphereGeometry(0.09, 18, 14);
    bustGeo.scale(1.12, 0.92, 0.96);
    const bustL = new THREE.Mesh(bustGeo, matSweaterPlain);
    bustL.position.set(0.056, 0.248, 0.07);
    const bustR = new THREE.Mesh(bustGeo, matSweaterPlain);
    bustR.position.set(-0.056, 0.248, 0.07);
    spine.add(bustL, bustR);

    // Rolled plush off-shoulder collar band
    const collarGeo = new THREE.TorusGeometry(0.14, 0.034, 16, 36);
    collarGeo.rotateX(Math.PI * 0.5);
    collarGeo.scale(1.14, 1, 0.78);
    const collar = new THREE.Mesh(collarGeo, matSweaterPlain);
    collar.position.set(0, 0.342, 0);
    collar.castShadow = true;
    spine.add(collar);

    // Subtle 3D lace bow & dangling ribbon ends right on sweater front
    const ribbonKnot = new THREE.Mesh(new THREE.SphereGeometry(0.012, 10, 8), matDarkTrim);
    ribbonKnot.position.set(0, 0.175, 0.132);
    spine.add(ribbonKnot);
    const tailRibGeo = new THREE.CapsuleGeometry(0.005, 0.042, 4, 6);
    const tailRibL = new THREE.Mesh(tailRibGeo, matDarkTrim);
    tailRibL.position.set(0.014, 0.148, 0.130);
    tailRibL.rotation.z = 0.24;
    const tailRibR = new THREE.Mesh(tailRibGeo, matDarkTrim);
    tailRibR.position.set(-0.014, 0.148, 0.130);
    tailRibR.rotation.z = -0.24;
    spine.add(tailRibL, tailRibR);

    // Bare upper chest & shoulders
    const shoulderGeo = new THREE.CylinderGeometry(0.082, 0.14, 0.095, 24);
    shoulderGeo.scale(1.15, 1, 0.76);
    const shoulders = new THREE.Mesh(shoulderGeo, matSkin);
    shoulders.position.y = 0.376;
    spine.add(shoulders);

    // Thin dark shoulder straps
    const strapGeo = new THREE.CapsuleGeometry(0.007, 0.082, 4, 8);
    for (const side of [-1, 1]) {
      const strap = new THREE.Mesh(strapGeo, matDarkTrim);
      strap.position.set(side * 0.078, 0.39, 0.068);
      strap.rotation.z = side * 0.14;
      strap.rotation.x = 0.22;
      spine.add(strap);
    }

    // --- Neck & Dark Choker with Metallic Silver O-Ring ---
    const neck = new THREE.Group();
    neck.position.set(0, 0.422, 0);
    spine.add(neck);

    const neckGeo = new THREE.CylinderGeometry(0.044, 0.052, 0.11, 18);
    const neckMesh = new THREE.Mesh(neckGeo, matSkin);
    neckMesh.position.y = 0.04;
    neck.add(neckMesh);

    const chokerGeo = new THREE.CylinderGeometry(0.052, 0.054, 0.025, 24);
    const choker = new THREE.Mesh(chokerGeo, matDarkTrim);
    choker.position.y = 0.036;
    neck.add(choker);

    const oRingGeo = new THREE.TorusGeometry(0.019, 0.0046, 10, 20);
    const oRing = new THREE.Mesh(oRingGeo, matSilver);
    oRing.position.set(0, 0.018, 0.056);
    neck.add(oRing);

    // --- Slightly Larger, Super Cute Smooth Anime Head & 1024x1024 Face ---
    const head = new THREE.Group();
    head.position.set(0, 0.198, 0.008);
    neck.add(head);

    const headR = 0.194;
    const headGeo = new THREE.SphereGeometry(headR, 36, 28);
    headGeo.scale(1.03, 0.99, 0.95);
    const hPos = headGeo.attributes.position;
    for (let i = 0; i < hPos.count; i++) {
      const y = hPos.getY(i);
      const z = hPos.getZ(i);
      if (y < -0.02) {
        const taper = Math.max(0.75, 1 + (y + 0.02) * 0.92);
        hPos.setX(i, hPos.getX(i) * taper);
        if (z > 0) {
          hPos.setZ(i, z * (0.95 + (1 - taper) * 0.30));
        }
      }
    }
    headGeo.computeVertexNormals();
    const headMesh = new THREE.Mesh(headGeo, matSkin);
    headMesh.castShadow = true;
    headMesh.receiveShadow = true;
    head.add(headMesh);
    addSoftRim(head, headGeo, matSkinRim, 1.016);

    // Curved front face cap mapped cleanly to our 1024x1024 jewel-eyed anime canvas!
    const faceGeo = new THREE.SphereGeometry(
      headR + 0.003,
      36,
      28,
      -Math.PI * 0.37,
      Math.PI * 0.74,
      Math.PI * 0.19,
      Math.PI * 0.67,
    );
    faceGeo.rotateY(Math.PI * 0.5);
    faceGeo.scale(1.028, 0.99, 0.954);
    const fPos = faceGeo.attributes.position;
    for (let i = 0; i < fPos.count; i++) {
      const y = fPos.getY(i);
      const z = fPos.getZ(i);
      if (y < -0.02) {
        const taper = Math.max(0.75, 1 + (y + 0.02) * 0.92);
        fPos.setX(i, fPos.getX(i) * taper);
        if (z > 0) {
          fPos.setZ(i, z * (0.95 + (1 - taper) * 0.30));
        }
      }
    }
    faceGeo.computeVertexNormals();
    const facePatch = new THREE.Mesh(faceGeo, this.faceMat);
    head.add(facePatch);

    // --- Plush Pointed Fox Ears (Smooth Blended Espresso Tips & Velvety Cream Inner Fluff) ---
    const createEar = (side: -1 | 1): THREE.Group => {
      const earPivot = new THREE.Group();
      earPivot.position.set(side * 0.128, 0.145, -0.014);

      const outerGeo = createPlushFoxEarGeometry(0.088, 0.275);
      const outer = new THREE.Mesh(outerGeo, matEarOuter);
      outer.castShadow = true;
      earPivot.add(outer);

      // Smooth velvety cream-pink inner concave ear pad
      const innerGeo = createPlushFluffPuff(0.056, 0.215, 0.018);
      const inner = new THREE.Mesh(innerGeo, matEarInner);
      inner.position.set(0, 0.025, 0.036);
      inner.rotation.x = 0.08;
      earPivot.add(inner);

      // Plush rounded cream inner-base fluff puffs (zero flat spiky cones!)
      const puffSpecs = [
        { x: -0.022 * side, y: 0.032, z: 0.048, rx: 0.028, ry: 0.072, rz: 0.024, rzAng: side * 0.56 },
        { x: 0.004 * side, y: 0.024, z: 0.052, rx: 0.024, ry: 0.062, rz: 0.022, rzAng: side * 0.32 },
        { x: -0.038 * side, y: 0.052, z: 0.044, rx: 0.02, ry: 0.054, rz: 0.02, rzAng: side * 0.72 },
      ];
      for (const ps of puffSpecs) {
        const pf = new THREE.Mesh(createPlushFluffPuff(ps.rx, ps.ry, ps.rz), matFluffCream);
        pf.position.set(ps.x, ps.y, ps.z);
        pf.rotation.z = ps.rzAng;
        pf.rotation.x = 0.18;
        earPivot.add(pf);
      }

      return earPivot;
    };
    const earL = createEar(1);
    const earR = createEar(-1);
    head.add(earL, earR);

    // --- Silky Layered Rose-Brown Hair (Smooth Sculpted Ribbons, Zero Black Triangles!) ---
    const crownGeo = new THREE.SphereGeometry(0.198, 36, 26);
    crownGeo.scale(1.06, 0.90, 0.97);
    const crown = new THREE.Mesh(crownGeo, matHair);
    crown.position.set(0, 0.054, -0.028);
    crown.castShadow = true;
    head.add(crown);

    const backSkullGeo = new THREE.SphereGeometry(0.20, 32, 22);
    backSkullGeo.scale(1.05, 1.02, 0.89);
    const backSkull = new THREE.Mesh(backSkullGeo, matHairSolid);
    backSkull.position.set(0, 0.004, -0.058);
    backSkull.castShadow = true;
    head.add(backSkull);

    // Delicate silky front bangs framing Kira's forehead cleanly ABOVE her big sunset eyes
    const bangSpecs = [
      { x: 0, y: 0.178, z: 0.148, w: 0.072, len: 0.098, th: 0.036, rx: -0.22, rz: 0.04, flare: 0.01 },
      { x: 0.068, y: 0.17, z: 0.136, w: 0.070, len: 0.112, th: 0.034, rx: -0.18, rz: -0.14, flare: 0.018 },
      { x: -0.068, y: 0.17, z: 0.136, w: 0.070, len: 0.112, th: 0.034, rx: -0.18, rz: 0.14, flare: -0.018 },
      { x: 0.132, y: 0.146, z: 0.104, w: 0.072, len: 0.148, th: 0.038, rx: -0.10, rz: -0.26, flare: 0.028 },
      { x: -0.132, y: 0.146, z: 0.104, w: 0.072, len: 0.148, th: 0.038, rx: -0.10, rz: 0.26, flare: -0.028 },
    ];
    for (const b of bangSpecs) {
      const geo = createSmoothHairRibbon(b.w, b.len, b.th, -0.032, b.flare, 0.014, 10, 14);
      const mesh = new THREE.Mesh(geo, matHair);
      mesh.position.set(b.x, b.y, b.z);
      mesh.rotation.set(b.rx, 0, b.rz);
      mesh.castShadow = true;
      head.add(mesh);
    }

    // Silky sweeping cheek side locks (cute fox-girl silhouette with NO harsh black outlines!)
    const buildSideHair = (side: -1 | 1): THREE.Group => {
      const grp = new THREE.Group();
      grp.position.set(side * 0.178, 0.074, 0.038);

      const upperSweepGeo = createSmoothHairRibbon(0.088, 0.185, 0.052, 0.016, side * 0.08, 0.024, 12, 16);
      const upperSweep = new THREE.Mesh(upperSweepGeo, matHair);
      upperSweep.rotation.z = side * 0.56;
      upperSweep.rotation.y = side * -0.18;
      upperSweep.castShadow = true;
      grp.add(upperSweep);

      const midSweepGeo = createSmoothHairRibbon(0.078, 0.235, 0.048, 0.022, side * 0.055, 0.022, 12, 16);
      const midSweep = new THREE.Mesh(midSweepGeo, matHairSolid);
      midSweep.position.set(side * 0.014, -0.045, -0.025);
      midSweep.rotation.z = side * 0.34;
      midSweep.castShadow = true;
      grp.add(midSweep);

      const longLockGeo = createSmoothHairRibbon(0.084, 0.385, 0.05, 0.034, side * 0.048, 0.032, 12, 18);
      const longLock = new THREE.Mesh(longLockGeo, matHair);
      longLock.position.set(side * 0.012, -0.06, -0.054);
      longLock.rotation.z = side * 0.15;
      longLock.castShadow = true;
      grp.add(longLock);

      return grp;
    };
    const hairSideL = buildSideHair(1);
    const hairSideR = buildSideHair(-1);
    head.add(hairSideL, hairSideR);

    // Ornate Pink-Gold Star Hair Ornament on Kira's LEFT side (+X)
    const starOrn = new THREE.Group();
    starOrn.position.set(0.175, 0.132, 0.058);
    starOrn.rotation.set(0.08, Math.PI * 0.42, -0.18);
    const starPlateA = new THREE.Mesh(new THREE.BoxGeometry(0.074, 0.074, 0.012), matDarkTrim);
    const starPlateB = new THREE.Mesh(new THREE.BoxGeometry(0.074, 0.074, 0.012), matDarkTrim);
    starPlateB.rotation.z = Math.PI * 0.25;
    const starPinkA = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.058, 0.015), matStarPink);
    const starPinkB = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.058, 0.015), matStarPink);
    starPinkB.rotation.z = Math.PI * 0.25;
    const starCenter = new THREE.Mesh(new THREE.OctahedronGeometry(0.02), matStarGem);
    starCenter.position.z = 0.012;
    starOrn.add(starPlateA, starPlateB, starPinkA, starPinkB, starCenter);
    head.add(starOrn);

    // Bouncy silky Ahoge curl right on top between fox ears!
    const ahoge = new THREE.Group();
    ahoge.position.set(0, 0.214, 0.044);
    const ahogeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.028, 0.078, 0.03),
      new THREE.Vector3(-0.022, 0.132, -0.026),
      new THREE.Vector3(-0.058, 0.108, -0.06),
    ]);
    const ahogeGeo = new THREE.TubeGeometry(ahogeCurve, 24, 0.015, 10, false);
    const ahogeMesh = new THREE.Mesh(ahogeGeo, matHairSolid);
    ahoge.add(ahogeMesh);
    head.add(ahoge);

    // Lush Cascading Smooth Back Hair Curtains (silky curves, zero spikes!)
    const hairBackPanels: THREE.Group[] = [];
    const backSpecs = [
      { x: 0, w: 0.24, len: 0.64, th: 0.088, z: -0.165, rz: 0, curve: 0.075, flare: 0, mat: matHair },
      { x: 0.115, w: 0.185, len: 0.58, th: 0.074, z: -0.145, rz: 0.10, curve: 0.068, flare: 0.04, mat: matHairSolid },
      { x: -0.115, w: 0.185, len: 0.58, th: 0.074, z: -0.145, rz: -0.10, curve: 0.068, flare: -0.04, mat: matHairSolid },
      { x: 0.182, w: 0.135, len: 0.50, th: 0.062, z: -0.102, rz: 0.20, curve: 0.05, flare: 0.055, mat: matHairDark },
      { x: -0.182, w: 0.135, len: 0.50, th: 0.062, z: -0.102, rz: -0.20, curve: 0.05, flare: -0.055, mat: matHairDark },
    ];
    for (const sp of backSpecs) {
      const panelGrp = new THREE.Group();
      panelGrp.position.set(sp.x, 0.046, sp.z);
      const geo = createSmoothHairRibbon(sp.w, sp.len, sp.th, sp.curve, sp.flare, 0.05, 14, 20);
      const mesh = new THREE.Mesh(geo, sp.mat);
      mesh.rotation.z = sp.rz;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      panelGrp.add(mesh);
      head.add(panelGrp);
      hairBackPanels.push(panelGrp);
    }

    // --- Puffy Long Peach Off-Shoulder Sleeves, Buckled Cuffs & Smooth Hands ---
    const createArm = (side: -1 | 1): { arm: THREE.Group; forearm: THREE.Group } => {
      const arm = new THREE.Group();
      arm.position.set(side * 0.184, 0.326, 0);

      const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.048, 16, 12), matSkin);
      arm.add(shoulderCap);

      const upperGeo = new THREE.CylinderGeometry(0.052, 0.075, 0.242, 20);
      const upperSleeve = new THREE.Mesh(upperGeo, matSweaterPlain);
      upperSleeve.position.y = -0.122;
      upperSleeve.castShadow = true;
      arm.add(upperSleeve);
      addSoftRim(arm, upperGeo, matSoftRim, 1.018).position.y = -0.122;

      const forearm = new THREE.Group();
      forearm.position.set(0, -0.205, 0);
      arm.add(forearm);

      // Smooth plush elbow joint cap so sleeves stay seamless at any bend angle!
      const elbowGeo = new THREE.SphereGeometry(0.076, 18, 14);
      const elbow = new THREE.Mesh(elbowGeo, matSweaterPlain);
      elbow.castShadow = true;
      forearm.add(elbow);
      addSoftRim(forearm, elbowGeo, matSoftRim, 1.018);

      const puffGeo = new THREE.SphereGeometry(0.094, 24, 18);
      puffGeo.scale(0.96, 1.40, 0.96);
      const puff = new THREE.Mesh(puffGeo, matSweaterPlain);
      puff.position.y = -0.092;
      puff.castShadow = true;
      forearm.add(puff);
      addSoftRim(forearm, puffGeo, matSoftRim, 1.018).position.y = -0.092;

      // Dark espresso ribbed cuff + rounded silver buckle (snugly overlapping puff bottom)
      const cuffGeo = new THREE.CylinderGeometry(0.064, 0.052, 0.078, 20);
      const cuff = new THREE.Mesh(cuffGeo, matDarkTrim);
      cuff.position.y = -0.205;
      cuff.castShadow = true;
      forearm.add(cuff);

      const cuffBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.024, 0.018), matSilver);
      cuffBuckle.position.set(side * 0.059, -0.205, 0.01);
      forearm.add(cuffBuckle);

      // Cute smooth warm peach hand
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.037, 14, 12), matSkin);
      hand.scale.set(0.88, 1.15, 0.72);
      hand.position.y = -0.27;
      forearm.add(hand);

      const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.024, 6, 8), matSkin);
      thumb.position.set(side * -0.026, -0.265, 0.014);
      thumb.rotation.z = side * 0.5;
      forearm.add(thumb);

      const nails = new THREE.Mesh(new THREE.SphereGeometry(0.017, 10, 8), matDarkTrim);
      nails.scale.set(1.2, 0.44, 0.78);
      nails.position.set(0, -0.305, 0);
      forearm.add(nails);

      return { arm, forearm };
    };
    const { arm: armL, forearm: forearmL } = createArm(1);
    const { arm: armR, forearm: forearmR } = createArm(-1);
    spine.add(armL, armR);

    // --- Legs: Garter Straps, Smooth Thigh-High Stockings & Rounded Chunky Pink-Black Sneakers ---
    const createLeg = (side: -1 | 1): { leg: THREE.Group; shin: THREE.Group } => {
      const leg = new THREE.Group();
      leg.position.set(side * 0.096, -0.04, 0);

      // Bare warm peach thigh
      const bareThighGeo = new THREE.CylinderGeometry(0.074, 0.065, 0.165, 20);
      const bareThigh = new THREE.Mesh(bareThighGeo, matSkin);
      bareThigh.position.y = -0.075;
      bareThigh.castShadow = true;
      leg.add(bareThigh);

      // Delicate black garter strap + metallic clip
      const garterStrap = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.15, 0.012), matDarkTrim);
      garterStrap.position.set(0, -0.07, 0.068);
      leg.add(garterStrap);
      const garterClip = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.018, 0.016), matSilver);
      garterClip.position.set(0, -0.14, 0.07);
      leg.add(garterClip);

      // Smooth thigh-high stocking with twin crisp cream stripes
      const thighStockGeo = new THREE.CylinderGeometry(0.066, 0.055, 0.245, 24);
      const thighStock = new THREE.Mesh(thighStockGeo, matStocking);
      thighStock.position.y = -0.265;
      thighStock.castShadow = true;
      leg.add(thighStock);
      addSoftRim(leg, thighStockGeo, matSoftRim, 1.016).position.y = -0.265;

      const shin = new THREE.Group();
      shin.position.set(0, -0.37, 0);
      leg.add(shin);

      const calfGeo = new THREE.CylinderGeometry(0.053, 0.041, 0.285, 20);
      const calf = new THREE.Mesh(calfGeo, matDarkTrim);
      calf.position.y = -0.14;
      calf.castShadow = true;
      shin.add(calf);
      addSoftRim(shin, calfGeo, matSoftRim, 1.016).position.y = -0.14;

      // Chunky Rounded Pink-and-Black High-Top Sneaker!
      const shoe = new THREE.Group();
      shoe.position.set(0, -0.315, 0.028);
      shin.add(shoe);

      // Plush pink ankle cuff collar
      const collarSneakerGeo = new THREE.CylinderGeometry(0.066, 0.060, 0.09, 20);
      const collarSneaker = new THREE.Mesh(collarSneakerGeo, matSneakerPink);
      collarSneaker.position.set(0, 0.032, -0.022);
      collarSneaker.castShadow = true;
      shoe.add(collarSneaker);

      const collarRim = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.015, 10, 22), matSneakerPink);
      collarRim.rotation.x = Math.PI * 0.5;
      collarRim.position.set(0, 0.068, -0.022);
      shoe.add(collarRim);

      // Dark buckled ankle strap
      const ankleStrapGeo = new THREE.CylinderGeometry(0.069, 0.068, 0.022, 22);
      const ankleStrap = new THREE.Mesh(ankleStrapGeo, matDarkTrim);
      ankleStrap.position.set(0, 0.02, -0.02);
      shoe.add(ankleStrap);

      const strapBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.026, 0.016), matSilver);
      strapBuckle.position.set(side * 0.062, 0.02, -0.012);
      shoe.add(strapBuckle);

      // Sculpted rounded black high-top vamp body
      const vampGeo = createRoundedSneakerBody(0.118, 0.104, 0.224);
      const vamp = new THREE.Mesh(vampGeo, matSneakerUpper);
      vamp.position.set(0, -0.032, 0.026);
      vamp.castShadow = true;
      shoe.add(vamp);
      addSoftRim(shoe, vampGeo, matSoftRim, 1.018).position.copy(vamp.position);

      // Smooth rounded toe cap
      const toeGeo = new THREE.SphereGeometry(0.058, 18, 14);
      toeGeo.scale(1.0, 0.72, 1.15);
      const toe = new THREE.Mesh(toeGeo, matDarkTrim);
      toe.position.set(0, -0.044, 0.11);
      shoe.add(toe);

      // Pink diagonal laced tongue
      const laceBar = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.042, 6, 10), matSneakerPink);
      laceBar.position.set(0, -0.002, 0.046);
      laceBar.rotation.x = 0.62;
      laceBar.scale.set(1.12, 1.0, 0.62);
      shoe.add(laceBar);

      // Chunky rounded cream-white midsole platform
      const midsoleGeo = createRoundedSneakerBody(0.132, 0.042, 0.252);
      const midsole = new THREE.Mesh(midsoleGeo, matSneakerSole);
      midsole.position.set(0, -0.086, 0.028);
      midsole.castShadow = true;
      shoe.add(midsole);

      // Rosy-mauve outsole bottom touching y = 0 cleanly
      const outsoleGeo = createRoundedSneakerBody(0.126, 0.02, 0.246);
      const outsole = new THREE.Mesh(outsoleGeo, matSneakerBottom);
      outsole.position.set(0, -0.106, 0.028);
      shoe.add(outsole);

      return { leg, shin };
    };
    const { leg: legL, shin: shinL } = createLeg(1);
    const { leg: legR, shin: shinR } = createLeg(-1);
    hips.add(legL, legR);

    // --- SUPER VOLUMINOUS 5-Segment Plush Fox Tail transitioning to BIG Cream-White Tip (#f7ebe1) ---
    const tailRoot = new THREE.Group();
    tailRoot.position.set(0, 0.05, -0.12);
    hips.add(tailRoot);

    const segSpecs = [
      { rS: 0.095, rM: 0.155, rE: 0.178, len: 0.24, c0: 0x9e6a64, c1: 0xb47e76, lobes: 4, lMat: matTailLobe },
      { rS: 0.165, rM: 0.235, rE: 0.252, len: 0.28, c0: 0xb47e76, c1: 0xc28c82, lobes: 5, lMat: matTailLobe },
      { rS: 0.242, rM: 0.278, rE: 0.268, len: 0.30, c0: 0xc28c82, c1: 0xce9d92, lobes: 6, lMat: matTailLobe },
      { rS: 0.256, rM: 0.268, rE: 0.212, len: 0.28, c0: 0xd0a298, c1: 0xf4e4d6, lobes: 5, lMat: matTailCream },
    ];

    const tailSegments: THREE.Group[] = [];
    let parentTail: THREE.Object3D = tailRoot;
    let prevLen = 0;

    for (const sp of segSpecs) {
      const seg = createPlushTailSegment(
        sp.rS,
        sp.rM,
        sp.rE,
        sp.len,
        sp.c0,
        sp.c1,
        matTailVert,
        matSoftRim,
        sp.lobes,
        sp.lMat,
      );
      seg.position.set(0, 0, -prevLen * 0.80);
      parentTail.add(seg);
      tailSegments.push(seg);
      parentTail = seg;
      prevLen = sp.len;
    }

    // Segment 5: BIG billowy plush bright cream-white fluffy curled tip (#f7ebe1 — ZERO flat cones, seamless join!)
    const tipGroup = new THREE.Group();
    tipGroup.position.set(0, 0, -prevLen * 0.74);

    const tipLen = 0.48;
    const tipGeo = new THREE.CylinderGeometry(1, 1, tipLen, 28, 16, false);
    tipGeo.rotateX(-Math.PI * 0.5);
    tipGeo.translate(0, 0, -tipLen * 0.5);
    const tPos = tipGeo.attributes.position;
    for (let i = 0; i < tPos.count; i++) {
      const x = tPos.getX(i);
      const y = tPos.getY(i);
      const z = tPos.getZ(i);
      const t = Math.max(0, Math.min(1, -z / tipLen));
      // Seamless rounded plush bulb transitioning from r=0.205 -> belly 0.265 -> soft upturned tip
      const r =
        t < 0.34
          ? 0.205 + Math.sin((t / 0.34) * Math.PI * 0.5) * 0.060
          : Math.max(0.014, 0.265 * Math.pow(1 - (t - 0.34) / 0.66, 0.78));
      const curveUp = Math.pow(t, 1.85) * 0.14;
      tPos.setXYZ(i, x * r * 1.06, y * r * 1.12 + curveUp, z);
    }
    tipGeo.computeVertexNormals();
    const tipMesh = new THREE.Mesh(tipGeo, matTailCream);
    tipMesh.castShadow = true;
    tipMesh.receiveShadow = true;
    tipGroup.add(tipMesh);
    addSoftRim(tipGroup, tipGeo, matSoftRim, 1.018);

    // Soft overlapping rounded cream fur plumes around tip base
    const plumeGeo = createPlushFluffPuff(0.088, 0.22, 0.072);
    plumeGeo.rotateX(-Math.PI * 0.56);
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const plume = new THREE.Mesh(plumeGeo, matTailCream);
      plume.position.set(Math.cos(ang) * 0.12, Math.sin(ang) * 0.13, -0.04);
      plume.rotation.z = ang - Math.PI * 0.5;
      plume.castShadow = true;
      tipGroup.add(plume);
    }

    parentTail.add(tipGroup);
    tailSegments.push(tipGroup);

    // --- Glowing Peach & Gold Spin Vortex Ribbon Cone (UnrealBloom friendly!) ---
    const spinVortex = new THREE.Group();
    spinVortex.position.set(0, 0.85, 0);
    spinVortex.visible = false;

    const vortexRingGeo = new THREE.CylinderGeometry(1.52, 0.94, 0.72, 40, 1, true);
    const vortexRingMat = new THREE.MeshBasicMaterial({
      map: this.textures.spinRibbon,
      color: new THREE.Color(1.25, 0.96, 0.72), // subtle HDR boost for gorgeous soft UnrealBloom!
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    vortexRingMat.userData.baseOpacity = 0.78;
    const vortexRing = new THREE.Mesh(vortexRingGeo, vortexRingMat);
    spinVortex.add(vortexRing);

    const vortexInnerGeo = new THREE.TorusGeometry(1.2, 0.085, 10, 40);
    vortexInnerGeo.rotateX(Math.PI * 0.5);
    const vortexInnerMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(1.3, 1.08, 0.82),
      transparent: true,
      opacity: 0.68,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    vortexInnerMat.userData.baseOpacity = 0.68;
    const vortexTorusA = new THREE.Mesh(vortexInnerGeo, vortexInnerMat);
    vortexTorusA.position.y = 0.14;
    const vortexTorusB = new THREE.Mesh(vortexInnerGeo, vortexInnerMat);
    vortexTorusB.position.y = -0.14;
    vortexTorusB.scale.setScalar(0.84);
    spinVortex.add(vortexTorusA, vortexTorusB);
    this.root.add(spinVortex);

    // --- Spirit Shield Aura + Floating Fox-Spirit Charm ---
    const shieldGeo = new THREE.SphereGeometry(1.04, 28, 20);
    const shieldMat = new THREE.MeshBasicMaterial({
      map: this.textures.shieldOrb,
      color: 0xffddb0,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const shieldAura = new THREE.Mesh(shieldGeo, shieldMat);
    shieldAura.position.set(0, 0.96, 0);
    shieldAura.visible = false;
    this.root.add(shieldAura);

    const shieldCharm = new THREE.Group();
    shieldCharm.visible = false;
    const charmCore = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.11, 0),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(1.25, 1.15, 0.9), toneMapped: false }),
    );
    charmCore.scale.set(0.85, 1.35, 0.5);
    const charmHalo = new THREE.Mesh(
      new THREE.TorusGeometry(0.14, 0.018, 8, 20),
      new THREE.MeshBasicMaterial({ color: 0xff9d66, toneMapped: false }),
    );
    const cEarGeo = createPlushFluffPuff(0.036, 0.088, 0.025);
    const cEarL = new THREE.Mesh(cEarGeo, new THREE.MeshBasicMaterial({ color: 0xffe4b8 }));
    cEarL.position.set(0.05, 0.09, 0);
    cEarL.rotation.z = -0.32;
    const cEarR = new THREE.Mesh(cEarGeo, new THREE.MeshBasicMaterial({ color: 0xffe4b8 }));
    cEarR.position.set(-0.05, 0.09, 0);
    cEarR.rotation.z = 0.32;
    shieldCharm.add(charmCore, charmHalo, cEarL, cEarR);
    this.root.add(shieldCharm);

    // --- Warm Golden ¡Fiebre Kitsune! Shimmer Aura ---
    const feverAuraGroup = new THREE.Group();
    feverAuraGroup.name = 'KiraFeverAura';
    feverAuraGroup.visible = false;

    const feverCylGeo = new THREE.CylinderGeometry(0.84, 0.62, 1.88, 28, 1, true);
    const feverCylMat = new THREE.MeshBasicMaterial({
      map: this.textures.feverAura,
      color: new THREE.Color(1.42, 1.12, 0.56),
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    const feverCylinder = new THREE.Mesh(feverCylGeo, feverCylMat);
    feverCylinder.position.y = 0.94;

    const feverRingGeo = new THREE.TorusGeometry(0.76, 0.036, 8, 36);
    const feverRingMatA = new THREE.MeshBasicMaterial({
      color: new THREE.Color(1.5, 1.24, 0.62),
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const feverRingA = new THREE.Mesh(feverRingGeo, feverRingMatA);
    feverRingA.position.y = 0.78;
    feverRingA.rotation.x = Math.PI * 0.5;

    const feverRingMatB = new THREE.MeshBasicMaterial({
      color: new THREE.Color(1.45, 0.96, 0.58),
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const feverRingB = new THREE.Mesh(feverRingGeo, feverRingMatB);
    feverRingB.position.y = 1.14;
    feverRingB.scale.setScalar(0.86);
    feverRingB.rotation.x = Math.PI * 0.5;

    feverAuraGroup.add(feverCylinder, feverRingA, feverRingB);
    this.root.add(feverAuraGroup);

    // --- World-Space Deluxe Effects Group (Foxfire Tail Ribbon + Afterimage Ghost Pool) ---
    this.worldFxGroup = new THREE.Group();
    this.worldFxGroup.name = 'KiraWorldFx';

    // Continuous smooth cross-ribbon geometry (2 perpendicular ribbons for 3D lushness from every angle)
    const vertsPerRibbon = TRAIL_SAMPLES * 2;
    const totalVerts = vertsPerRibbon * 2;
    this.trailPositions = new Float32Array(totalVerts * 3);
    this.trailColors = new Float32Array(totalVerts * 3);
    const trailUvs = new Float32Array(totalVerts * 2);
    const trailIndices: number[] = [];

    for (let strip = 0; strip < 2; strip++) {
      const baseV = strip * vertsPerRibbon;
      for (let i = 0; i < TRAIL_SAMPLES; i++) {
        const u = i / (TRAIL_SAMPLES - 1);
        const idx = baseV + i * 2;
        trailUvs[idx * 2] = u;
        trailUvs[idx * 2 + 1] = 0;
        trailUvs[(idx + 1) * 2] = u;
        trailUvs[(idx + 1) * 2 + 1] = 1;
        if (i < TRAIL_SAMPLES - 1) {
          const a = idx;
          const b = idx + 1;
          const c = idx + 2;
          const d = idx + 3;
          trailIndices.push(a, c, b, b, c, d);
        }
      }
    }

    this.trailGeo = new THREE.BufferGeometry();
    this.trailGeo.setAttribute('position', new THREE.BufferAttribute(this.trailPositions, 3));
    this.trailGeo.setAttribute('color', new THREE.BufferAttribute(this.trailColors, 3));
    this.trailGeo.setAttribute('uv', new THREE.BufferAttribute(trailUvs, 2));
    this.trailGeo.setIndex(trailIndices);

    this.trailMat = new THREE.MeshBasicMaterial({
      map: this.textures.foxfireRibbon,
      color: new THREE.Color(1.48, 1.06, 0.62),
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    this.trailMesh = new THREE.Mesh(this.trailGeo, this.trailMat);
    this.trailMesh.frustumCulled = false;
    this.trailMesh.visible = false;
    this.trailMesh.renderOrder = 4;
    this.worldFxGroup.add(this.trailMesh);

    // Lightweight shared silhouette geometries for the 4 pooled glowing afterimage ghosts
    const gHead = new THREE.SphereGeometry(0.20, 12, 10);
    gHead.scale(1.04, 0.98, 0.95);
    const gEar = new THREE.ConeGeometry(0.068, 0.24, 8);
    const gHair = new THREE.CylinderGeometry(0.16, 0.22, 0.56, 10);
    const gTorso = new THREE.CylinderGeometry(0.14, 0.12, 0.34, 12);
    const gSkirt = new THREE.CylinderGeometry(0.14, 0.27, 0.28, 14);
    const gLeg = new THREE.CapsuleGeometry(0.056, 0.54, 4, 8);
    const gTail = new THREE.CapsuleGeometry(0.20, 0.62, 6, 10);
    gTail.rotateX(Math.PI * 0.5);
    this.ghostGeometries.push(gHead, gEar, gHair, gTorso, gSkirt, gLeg, gTail);

    for (let i = 0; i < GHOST_POOL_SIZE; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(1.38, 0.92, 0.52),
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      });

      const group = new THREE.Group();
      group.visible = false;
      group.renderOrder = 2;

      const body = new THREE.Group();
      group.add(body);

      const torsoM = new THREE.Mesh(gTorso, mat);
      torsoM.position.y = 1.06;
      const skirtM = new THREE.Mesh(gSkirt, mat);
      skirtM.position.y = 0.80;
      const legLM = new THREE.Mesh(gLeg, mat);
      legLM.position.set(0.09, 0.36, 0);
      const legRM = new THREE.Mesh(gLeg, mat);
      legRM.position.set(-0.09, 0.36, 0);

      const headG = new THREE.Group();
      headG.position.set(0, 1.48, 0.01);
      headG.add(new THREE.Mesh(gHead, mat));
      const earLM = new THREE.Mesh(gEar, mat);
      earLM.position.set(0.12, 0.24, -0.01);
      earLM.rotation.z = -0.26;
      const earRM = new THREE.Mesh(gEar, mat);
      earRM.position.set(-0.12, 0.24, -0.01);
      earRM.rotation.z = 0.26;
      const hairM = new THREE.Mesh(gHair, mat);
      hairM.position.set(0, -0.24, -0.14);
      hairM.rotation.x = 0.16;
      headG.add(earLM, earRM, hairM);

      const tailG = new THREE.Group();
      tailG.position.set(0, 0.88, -0.14);
      const tailM = new THREE.Mesh(gTail, mat);
      tailM.position.set(0, 0.08, -0.46);
      tailG.add(tailM);

      body.add(torsoM, skirtM, legLM, legRM, headG, tailG);
      this.worldFxGroup.add(group);

      this.ghosts.push({
        group,
        body,
        head: headG,
        tail: tailG,
        material: mat,
        active: false,
        age: 0,
        lifetime: GHOST_LIFETIME,
        baseScale: new THREE.Vector3(1, 1, 1),
      });
    }

    // --- Crash-4-Style Glowing Yellow/Peach Drop Shadow Ring ---
    const shadowGeo = new THREE.PlaneGeometry(1.55, 1.55);
    shadowGeo.rotateX(-Math.PI * 0.5);
    this.shadowMat = new THREE.MeshBasicMaterial({
      map: this.textures.shadowGrounded,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    const shadowRing = new THREE.Mesh(shadowGeo, this.shadowMat);
    shadowRing.name = 'KiraDropShadowRing';
    shadowRing.position.set(0, 0.04, 0);
    shadowRing.renderOrder = 3;
    this.root.add(shadowRing);

    this.spinVortex = spinVortex;
    this.shieldAura = shieldAura;
    this.shadowRing = shadowRing;

    this.rig = {
      root: this.root,
      bodyPivot,
      hips,
      spine,
      neck,
      head,
      earL,
      earR,
      ahoge,
      hairBackPanels,
      hairSideL,
      hairSideR,
      skirtGroup,
      armL,
      forearmL,
      armR,
      forearmR,
      legL,
      shinL,
      legR,
      shinR,
      tailRoot,
      tailSegments,
      spinVortex,
      shieldAura,
      shieldCharm,
      feverAuraGroup,
      feverCylinder,
      feverRingA,
      feverRingB,
      shadowRing,
    };
  }

  public setExpression(expr: FaceExpression): void {
    this.faceMat.map = this.textures.faces[expr];
    this.faceMat.needsUpdate = true;
    this.animator.setExpressionOverride(expr);
  }

  public clearExpressionOverride(): void {
    this.animator.setExpressionOverride(null);
  }

  /**
   * Manually spawn one translucent peach-amber Kira afterimage silhouette
   * at her current pose & world position (also triggered automatically during
   * rollTimer > 0, airDashTimer > 0, or feverTimer > 0).
   */
  public triggerAfterimage(colorTint?: number): void {
    if (!this.worldFxParent) return;
    if (this.lastStateSnapshot && this.lastStateSnapshot.inBarrelId !== null) return;

    const slot = this.ghosts[this.ghostCursor];
    this.ghostCursor = (this.ghostCursor + 1) % GHOST_POOL_SIZE;

    slot.active = true;
    slot.age = 0;
    slot.lifetime = GHOST_LIFETIME;
    slot.group.visible = true;
    slot.group.position.copy(this.root.position);
    slot.group.rotation.y = this.root.rotation.y;

    slot.body.position.copy(this.rig.bodyPivot.position);
    slot.body.rotation.copy(this.rig.bodyPivot.rotation);
    slot.baseScale.copy(this.rig.bodyPivot.scale);
    slot.body.scale.copy(slot.baseScale);

    // Subtle torso pitch transfer so air-dash / skid silhouettes read unmistakably!
    const isSomersault =
      this.lastStateSnapshot !== null &&
      (this.lastStateSnapshot.anim === 'roll_dash' || this.lastStateSnapshot.anim === 'double_jump');
    if (!isSomersault) {
      const pitchLean = this.rig.hips.rotation.x + this.rig.spine.rotation.x * 0.45;
      slot.body.rotation.x += pitchLean * 0.42;
    }
    slot.head.rotation.x = this.rig.head.rotation.x * 0.4;
    slot.tail.rotation.copy(this.rig.tailRoot.rotation);

    if (colorTint !== undefined) {
      slot.material.color.setHex(colorTint).multiplyScalar(1.38);
    } else if (this.lastStateSnapshot && this.lastStateSnapshot.feverTimer > 0) {
      slot.material.color.setRGB(1.55, 1.24, 0.56);
    } else if (this.lastStateSnapshot && this.lastStateSnapshot.airDashTimer > 0) {
      slot.material.color.setRGB(1.58, 1.06, 0.58);
    } else {
      slot.material.color.setRGB(1.36, 0.88, 0.52);
    }
    slot.material.opacity = 0.58;
  }

  private syncWorldFxParent(): void {
    const targetParent = this.root.parent;
    if (targetParent !== this.worldFxParent) {
      if (this.worldFxParent) {
        this.worldFxParent.remove(this.worldFxGroup);
      }
      this.worldFxParent = targetParent;
      if (targetParent) {
        targetParent.add(this.worldFxGroup);
      }
      // Reset trail & ghosts on scene reparenting so no stretched artifacts appear
      this.trailCount = 0;
      this.trailIntensity = 0;
      this.trailMesh.visible = false;
      for (const g of this.ghosts) {
        g.active = false;
        g.group.visible = false;
      }
    }
  }

  private updateTailTrail(dt: number, state: PlayerState): void {
    if (!this.worldFxParent) return;

    const tipSeg = this.rig.tailSegments[this.rig.tailSegments.length - 1];
    this.root.updateMatrixWorld(true);
    this.tmpWorldTip.copy(this.tailTipLocal);
    tipSeg.localToWorld(this.tmpWorldTip);

    // If inside a barrel, trace Kira's body center instead so barrel flight leaves a glowing arc!
    if (state.inBarrelId !== null) {
      this.tmpWorldTip.set(state.pos.x, state.pos.y + 0.85, state.pos.z);
    }

    const active =
      state.anim === 'roll_dash' ||
      state.anim === 'air_dash' ||
      state.anim === 'double_jump' ||
      state.anim === 'spin_attack' ||
      state.feverTimer > 0 ||
      state.inBarrelId !== null ||
      state.rollTimer > 0 ||
      state.airDashTimer > 0;

    const targetIntensity = active ? 1 : 0;
    this.trailIntensity += (targetIntensity - this.trailIntensity) * (1 - Math.exp(-(active ? 18 : 6.5) * dt));

    // Guard against respawns / teleports
    if (this.trailCount > 0) {
      const prevHead = this.trailPoints[this.trailCount - 1];
      if (prevHead.distanceToSquared(this.tmpWorldTip) > 10.5) {
        this.trailCount = 0;
      }
    }

    this.trailSampleAccum += dt;
    const shouldPush = this.trailCount === 0 || this.trailSampleAccum >= 0.016;
    if (shouldPush) {
      this.trailSampleAccum = 0;
      if (this.trailCount < TRAIL_SAMPLES) {
        this.trailPoints[this.trailCount].copy(this.tmpWorldTip);
        this.trailCount++;
      } else {
        // Shift ring buffer cleanly with zero allocations
        const recycled = this.trailPoints[0];
        for (let i = 0; i < TRAIL_SAMPLES - 1; i++) {
          this.trailPoints[i] = this.trailPoints[i + 1];
        }
        recycled.copy(this.tmpWorldTip);
        this.trailPoints[TRAIL_SAMPLES - 1] = recycled;
      }
    } else if (this.trailCount > 0) {
      // Keep freshest tip vertex locked tight to Kira's fluffy tail tip every frame!
      this.trailPoints[this.trailCount - 1].copy(this.tmpWorldTip);
    }

    if (this.trailIntensity <= 0.02 || this.trailCount < 2) {
      this.trailMesh.visible = false;
      return;
    }

    this.trailMesh.visible = true;
    const feverBoost = state.feverTimer > 0 ? 1.24 : 1.0;
    const dashBoost = state.anim === 'air_dash' || state.inBarrelId !== null ? 1.32 : 1.0;
    const maxHalfW = 0.30 * feverBoost * dashBoost;

    if (state.feverTimer > 0) {
      this.trailMat.color.setRGB(1.62, 1.32, 0.54);
    } else if (state.anim === 'air_dash') {
      this.trailMat.color.setRGB(1.64, 1.08, 0.58);
    } else {
      this.trailMat.color.setRGB(1.48, 1.04, 0.62);
    }
    this.trailMat.opacity = Math.min(1, this.trailIntensity * 0.94);

    // Fill vertex buffer for both crossed perpendicular ribbon strips
    const vertsPerRibbon = TRAIL_SAMPLES * 2;
    const lastIdx = this.trailCount - 1;

    for (let i = 0; i < TRAIL_SAMPLES; i++) {
      // Remap unused leading slots onto oldest valid point so geometry stays smooth
      const srcIdx = i < TRAIL_SAMPLES - this.trailCount ? 0 : i - (TRAIL_SAMPLES - this.trailCount);
      const pt = this.trailPoints[srcIdx];
      const nextPt = this.trailPoints[Math.min(lastIdx, srcIdx + 1)];
      const prevPt = this.trailPoints[Math.max(0, srcIdx - 1)];

      this.tmpDir.subVectors(nextPt, prevPt);
      if (this.tmpDir.lengthSq() < 1e-6) {
        this.tmpDir.set(1, 0, 0);
      } else {
        this.tmpDir.normalize();
      }

      // Strip 0 side vector perpendicular to travel direction & Z-camera view
      this.tmpRight.crossVectors(this.tmpDir, this.camForwardApprox);
      if (this.tmpRight.lengthSq() < 1e-5) {
        this.tmpRight.set(0, 1, 0);
      } else {
        this.tmpRight.normalize();
      }
      // Strip 1 cross vector perpendicular to both travel & strip 0
      this.tmpCross.crossVectors(this.tmpDir, this.tmpRight).normalize();

      const t = i / (TRAIL_SAMPLES - 1); // 0 = old end, 1 = bright tail tip
      const taper = Math.pow(t, 0.68) * (1 - Math.max(0, t - 0.92) * 3.5);
      const halfW = maxHalfW * Math.max(0.02, taper);

      const brightness = Math.pow(t, 1.35) * this.trailIntensity;
      // Warm coral-amber -> peach -> bright cream-gold tip
      const cr = brightness * (0.92 + 0.14 * t);
      const cg = brightness * (0.48 + 0.48 * t);
      const cb = brightness * (0.22 + 0.56 * t);

      for (let strip = 0; strip < 2; strip++) {
        const sideVec = strip === 0 ? this.tmpRight : this.tmpCross;
        const scaleS = strip === 0 ? halfW : halfW * 0.72;
        const vBase = strip * vertsPerRibbon + i * 2;
        const pOff = vBase * 3;

        this.trailPositions[pOff] = pt.x - sideVec.x * scaleS;
        this.trailPositions[pOff + 1] = pt.y - sideVec.y * scaleS;
        this.trailPositions[pOff + 2] = pt.z - sideVec.z * scaleS;
        this.trailPositions[pOff + 3] = pt.x + sideVec.x * scaleS;
        this.trailPositions[pOff + 4] = pt.y + sideVec.y * scaleS;
        this.trailPositions[pOff + 5] = pt.z + sideVec.z * scaleS;

        this.trailColors[pOff] = cr;
        this.trailColors[pOff + 1] = cg;
        this.trailColors[pOff + 2] = cb;
        this.trailColors[pOff + 3] = cr;
        this.trailColors[pOff + 4] = cg;
        this.trailColors[pOff + 5] = cb;
      }
    }

    (this.trailGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (this.trailGeo.attributes.color as THREE.BufferAttribute).needsUpdate = true;
  }

  private updateAfterimages(dt: number, state: PlayerState): void {
    const shouldSpawn =
      state.inBarrelId === null &&
      (state.rollTimer > 0 || state.airDashTimer > 0 || state.feverTimer > 0);

    if (shouldSpawn) {
      const interval = state.airDashTimer > 0 ? 0.042 : state.feverTimer > 0 ? 0.075 : GHOST_INTERVAL;
      this.ghostTimer -= dt;
      if (this.ghostTimer <= 0) {
        this.ghostTimer = interval;
        this.triggerAfterimage();
      }
    } else {
      this.ghostTimer = 0;
    }

    for (const g of this.ghosts) {
      if (!g.active) continue;
      g.age += dt;
      const u = g.age / g.lifetime;
      if (u >= 1) {
        g.active = false;
        g.group.visible = false;
        continue;
      }
      const fade = (1 - u) * (1 - u);
      g.material.opacity = fade * 0.56;
      const expand = 1 + u * 0.09;
      g.body.scale.set(g.baseScale.x * expand, g.baseScale.y * expand, g.baseScale.z * expand);
      g.group.position.y += dt * 0.22;
    }
  }

  public updateVisuals(dt: number, state: PlayerState): void {
    this.lastStateSnapshot = state;
    this.syncWorldFxParent();

    this.root.position.set(state.pos.x, state.pos.y, state.pos.z);
    this.root.rotation.y = state.facingYaw;

    if (state.invulnTimer > 0) {
      this.invulnClock += dt * 20;
      const blinkOn = Math.floor(this.invulnClock) % 2 === 0;
      this.rig.bodyPivot.visible = blinkOn || state.invulnTimer < 0.15;
    } else {
      this.invulnClock = 0;
      this.rig.bodyPivot.visible = true;
    }

    if (state.inBarrelId !== null) {
      this.rig.bodyPivot.visible = false;
    }

    this.animator.update(this.rig, dt, state, (expr) => {
      this.faceMat.map = this.textures.faces[expr];
      this.faceMat.needsUpdate = true;
    });

    // World-space deluxe Foxfire ribbon trail & glowing afterimage ghosts
    this.updateTailTrail(dt, state);
    this.updateAfterimages(dt, state);

    const valid = state.shadowValid && state.inBarrelId === null;
    this.shadowRing.visible = valid;
    if (valid) {
      const targetY = state.groundShadowY + 0.04;
      if (this.shadowRing.parent === this.root) {
        this.shadowRing.position.set(0, targetY - state.pos.y, 0);
        this.shadowRing.rotation.y = -state.facingYaw;
      } else {
        this.shadowRing.position.set(state.pos.x, targetY, state.pos.z);
      }

      const wantGrounded = state.grounded;
      if (wantGrounded !== this.isShadowGrounded) {
        this.isShadowGrounded = wantGrounded;
        this.shadowMat.map = wantGrounded
          ? this.textures.shadowGrounded
          : this.textures.shadowRing;
        this.shadowMat.needsUpdate = true;
      }

      const heightAbove = Math.max(0, state.pos.y - state.groundShadowY);
      if (wantGrounded) {
        this.shadowRing.scale.setScalar(0.88);
        this.shadowMat.opacity = 0.72;
      } else {
        const s = Math.max(0.62, 1.0 - heightAbove * 0.032);
        this.shadowRing.scale.setScalar(s);
        this.shadowMat.opacity = Math.max(0.48, 0.96 - heightAbove * 0.03);
      }
    }
  }

  public dispose(): void {
    const geometries = new Set<THREE.BufferGeometry>();
    const materials = new Set<THREE.Material>();

    this.root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) geometries.add(mesh.geometry);
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => materials.add(m));
        } else if (mesh.material) {
          materials.add(mesh.material);
        }
      }
    });

    if (this.shadowRing.geometry) geometries.add(this.shadowRing.geometry);
    materials.add(this.shadowMat);

    // Detach and dispose world-space Foxfire ribbon & pooled afterimage ghosts cleanly
    if (this.worldFxParent) {
      this.worldFxParent.remove(this.worldFxGroup);
      this.worldFxParent = null;
    }
    geometries.add(this.trailGeo);
    materials.add(this.trailMat);
    for (const g of this.ghostGeometries) geometries.add(g);
    for (const gh of this.ghosts) materials.add(gh.material);

    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    this.textures.dispose();
  }
}
