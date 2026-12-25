import * as THREE from 'three';
import type { PlayerState } from '../types';
import { FoxGirlAnimator, type FoxGirlRig } from './FoxGirlAnimator';
import { createFoxGirlTextures, type FaceExpression, type FoxGirlTextureSet } from './FoxGirlTextures';

/**
 * Helper: create a subtle inverted-hull anime outline mesh around a geometry.
 */
function addOutline(
  parent: THREE.Object3D,
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  scale = 1.045,
): THREE.Mesh {
  const m = new THREE.Mesh(geometry, material);
  m.scale.setScalar(scale);
  m.castShadow = false;
  m.receiveShadow = false;
  parent.add(m);
  return m;
}

/**
 * Sculpted pleated mini-skirt geometry with real sinusoidal pleats along its rim
 * so light catches crisp anime folds from both behind and front.
 */
function createPleatedSkirtGeometry(
  topR: number,
  botR: number,
  height: number,
  pleats = 16,
  radialSegs = 64,
): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(topR, botR, height, radialSegs, 4, true);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = Math.max(0, Math.min(1, (height * 0.5 - y) / height)); // 0 = waist, 1 = hem
    const ang = Math.atan2(z, x);
    const wave = Math.sin(ang * pleats) * 0.022 * (0.2 + 0.8 * t);
    const r = Math.hypot(x, z);
    if (r > 0.001) {
      const flare = 1 + t * t * 0.09; // playful bell flare near hem
      const nr = r * flare + wave;
      pos.setX(i, (x / r) * nr);
      pos.setZ(i, (z / r) * nr);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Tapered curved anime hair lock / strand panel with pointed feathered tip.
 */
function createHairLockGeometry(
  widthTop: number,
  length: number,
  thickness: number,
  curveBack = 0.06,
  tipFlare = 0.04,
): THREE.BufferGeometry {
  const segsY = 7;
  const geo = new THREE.BoxGeometry(widthTop, length, thickness, 2, segsY, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    // Clamp strictly to [0, 1] so float rounding never yields negative t in Math.pow
    const t = Math.max(0, Math.min(1, (length * 0.5 - y) / length));
    // Taper to crisp anime point at bottom (bulge slightly in mid-upper section)
    const widthScale = t < 0.25 ? 1 + t * 0.45 : Math.max(0.08, (1 - (t - 0.25) / 0.75) * 1.11);
    const thickScale = Math.max(0.20, 1 - t * 0.76);
    // Gentle outward sweep & feather tip curl
    const zCurve = -Math.sin(t * Math.PI * 0.78) * curveBack + Math.pow(t, 2.2) * tipFlare;
    pos.setX(i, x * widthScale);
    pos.setY(i, y - length * 0.5); // pivot at top root!
    pos.setZ(i, z * thickScale + zCurve);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Sculpted fox ear shell tapering to a crisp sharp point with gentle back curve.
 */
function createFoxEarGeometry(baseR: number, height: number): THREE.BufferGeometry {
  const geo = new THREE.ConeGeometry(baseR, height, 10, 5, false);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = Math.max(0, Math.min(1, (y + height * 0.5) / height));
    // Flatten slightly front-to-back, give wider almond profile in mid ear
    const widen = Math.sin(t * Math.PI) * 0.24 + 1.0;
    pos.setX(i, x * 1.18 * widen);
    pos.setZ(i, z * 0.58 - t * t * 0.032);
    pos.setY(i, y + height * 0.5); // pivot at base!
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Build a sculpted fluffy tail segment with subtle radiating fur tufts so Kira's
 * massive fox tail feels unmistakably plush and anime-stylized.
 */
function createFluffyTailSegment(
  radiusBack: number,
  radiusFront: number,
  length: number,
  matMain: THREE.Material,
  matOutline: THREE.Material,
  tuftCount: number,
  matTuft?: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  const bodyGeo = new THREE.CylinderGeometry(radiusFront, radiusBack, length, 14, 2);
  // Orient along -Z (pointing behind Kira)
  bodyGeo.rotateX(-Math.PI * 0.5);
  bodyGeo.translate(0, 0, -length * 0.5);

  // Softly puff the belly of each segment
  const pos = bodyGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const z = pos.getZ(i);
    const t = Math.max(0, Math.min(1, -z / length));
    const puff = 1 + Math.sin(t * Math.PI) * 0.14;
    pos.setX(i, pos.getX(i) * puff * 1.06);
    pos.setY(i, pos.getY(i) * puff * 1.12);
  }
  bodyGeo.computeVertexNormals();

  const body = new THREE.Mesh(bodyGeo, matMain);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);
  addOutline(g, bodyGeo, matOutline, 1.04);

  // Add spiky fluffy fur tufts flaring backward around the segment
  const tuftMat = matTuft ?? matMain;
  const tuftGeo = new THREE.ConeGeometry(radiusFront * 0.42, length * 0.62, 6);
  tuftGeo.rotateX(-Math.PI * 0.58); // flare gently outward & back
  for (let i = 0; i < tuftCount; i++) {
    const ang = (i / tuftCount) * Math.PI * 2 + 0.35;
    const tuft = new THREE.Mesh(tuftGeo, tuftMat);
    const r = (radiusBack + radiusFront) * 0.44;
    tuft.position.set(Math.cos(ang) * r, Math.sin(ang) * r * 1.05, -length * 0.56);
    tuft.rotation.z = ang - Math.PI * 0.5;
    tuft.rotation.x = 0.34;
    tuft.castShadow = true;
    g.add(tuft);
  }

  return g;
}

/**
 * Kira — stylized 3D anime fox-girl protagonist (~1.75 units tall).
 * Designed faithfully to the user's uploaded reference sheet with crisp
 * front AND back readability.
 */
export class FoxGirlCharacter {
  public readonly root: THREE.Group;
  public readonly shadowRing: THREE.Mesh;
  public readonly spinVortex: THREE.Group;
  public readonly shieldAura: THREE.Mesh;

  private readonly textures: FoxGirlTextureSet;
  private readonly animator: FoxGirlAnimator;
  private readonly rig: FoxGirlRig;
  private readonly faceMat: THREE.MeshToonMaterial;
  private readonly shadowMat: THREE.MeshBasicMaterial;

  private isShadowGrounded = true;
  private invulnClock = 0;

  constructor() {
    this.textures = createFoxGirlTextures();
    this.animator = new FoxGirlAnimator();
    this.root = new THREE.Group();
    this.root.name = 'KiraRoot';

    const grad = this.textures.toonGradient;

    // --- Stylized Toon Materials matching reference palette ---
    const matSkin = new THREE.MeshToonMaterial({ color: 0xfce4d6, gradientMap: grad });
    const matSkinOutline = new THREE.MeshBasicMaterial({ color: 0x5c3638, side: THREE.BackSide });
    const matOutline = new THREE.MeshBasicMaterial({ color: 0x2a1d24, side: THREE.BackSide });

    this.faceMat = new THREE.MeshToonMaterial({
      map: this.textures.faces.happy,
      gradientMap: grad,
    });

    const matHair = new THREE.MeshToonMaterial({
      map: this.textures.hair,
      gradientMap: grad,
    });
    const matHairSolid = new THREE.MeshToonMaterial({
      color: 0xb4847e,
      gradientMap: grad,
    });
    const matHairDark = new THREE.MeshToonMaterial({
      color: 0x996a66,
      gradientMap: grad,
    });

    const matEarOuter = new THREE.MeshToonMaterial({ color: 0xa6746f, gradientMap: grad });
    const matEarTip = new THREE.MeshToonMaterial({ color: 0x2b2226, gradientMap: grad });
    const matEarInner = new THREE.MeshToonMaterial({
      map: this.textures.earInner,
      gradientMap: grad,
      side: THREE.DoubleSide,
    });
    const matFluffCream = new THREE.MeshToonMaterial({ color: 0xf7ebe1, gradientMap: grad });

    const matSweater = new THREE.MeshToonMaterial({
      map: this.textures.sweater,
      gradientMap: grad,
    });
    const matSweaterPlain = new THREE.MeshToonMaterial({
      map: this.textures.sweaterPlain,
      gradientMap: grad,
    });

    const matDarkTrim = new THREE.MeshToonMaterial({ color: 0x251e24, gradientMap: grad });
    const matSilver = new THREE.MeshStandardMaterial({
      color: 0xe6e2ea,
      metalness: 0.78,
      roughness: 0.22,
    });

    const matPlaid = new THREE.MeshToonMaterial({
      map: this.textures.plaid,
      gradientMap: grad,
      side: THREE.DoubleSide,
    });
    const matLace = new THREE.MeshToonMaterial({
      map: this.textures.lace,
      transparent: true,
      alphaTest: 0.25,
      side: THREE.DoubleSide,
      gradientMap: grad,
    });

    const matStocking = new THREE.MeshToonMaterial({
      map: this.textures.stocking,
      gradientMap: grad,
    });
    const matSneakerUpper = new THREE.MeshToonMaterial({
      map: this.textures.sneakerUpper,
      gradientMap: grad,
    });
    const matSneakerPink = new THREE.MeshToonMaterial({ color: 0xe47e94, gradientMap: grad });
    const matSneakerSole = new THREE.MeshToonMaterial({ color: 0xf2e6dc, gradientMap: grad });
    const matSneakerBottom = new THREE.MeshToonMaterial({ color: 0xbc708d, gradientMap: grad });

    const matTailFur = new THREE.MeshToonMaterial({ color: 0xaa7872, gradientMap: grad });
    const matTailDeep = new THREE.MeshToonMaterial({ color: 0x8e605d, gradientMap: grad });
    const matTailCream = new THREE.MeshToonMaterial({ color: 0xf7ebe1, gradientMap: grad });

    const matStarPink = new THREE.MeshToonMaterial({ color: 0xe69aa6, gradientMap: grad });
    const matStarGem = new THREE.MeshBasicMaterial({ color: 0xffd584 });

    // --- Core Rig Hierarchy ---
    const bodyPivot = new THREE.Group();
    bodyPivot.name = 'BodyPivot';
    this.root.add(bodyPivot);

    const hips = new THREE.Group();
    hips.position.set(0, 0.84, 0);
    bodyPivot.add(hips);

    // Pelvis shorts/base under skirt (so high-angle jumps look polished)
    const pelvisGeo = new THREE.SphereGeometry(0.145, 14, 10);
    pelvisGeo.scale(1.06, 0.72, 0.88);
    const pelvis = new THREE.Mesh(pelvisGeo, matDarkTrim);
    pelvis.position.y = -0.02;
    hips.add(pelvis);

    // --- Pleated Forest-Green Tartan Mini-Skirt ---
    const skirtGroup = new THREE.Group();
    skirtGroup.position.set(0, 0.14, 0);
    hips.add(skirtGroup);

    const skirtGeo = createPleatedSkirtGeometry(0.135, 0.255, 0.26, 16, 64);
    const skirtMesh = new THREE.Mesh(skirtGeo, matPlaid);
    skirtMesh.position.y = -0.13;
    skirtMesh.castShadow = true;
    skirtMesh.receiveShadow = true;
    skirtGroup.add(skirtMesh);
    addOutline(skirtGroup, skirtGeo, matOutline, 1.035).position.y = -0.13;

    // White scalloped lace petticoat rim peeking out beneath skirt hem
    const laceGeo = createPleatedSkirtGeometry(0.225, 0.275, 0.085, 14, 48);
    const laceMesh = new THREE.Mesh(laceGeo, matLace);
    laceMesh.position.y = -0.255;
    skirtGroup.add(laceMesh);

    // Dark leather belt with silver rectangular buckle
    const beltGeo = new THREE.CylinderGeometry(0.142, 0.15, 0.048, 24);
    beltGeo.scale(1.06, 1, 0.88);
    const belt = new THREE.Mesh(beltGeo, matDarkTrim);
    belt.position.y = -0.015;
    belt.castShadow = true;
    skirtGroup.add(belt);

    const buckleGeo = new THREE.BoxGeometry(0.068, 0.056, 0.022);
    const buckle = new THREE.Mesh(buckleGeo, matSilver);
    buckle.position.set(0, -0.015, 0.132);
    skirtGroup.add(buckle);
    const buckleInner = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.03, 0.026), matDarkTrim);
    buckleInner.position.set(0, -0.015, 0.132);
    skirtGroup.add(buckleInner);

    // --- Spine, Exposed Midriff & Cropped Off-Shoulder Peach Sweater ---
    const spine = new THREE.Group();
    spine.position.set(0, 0.12, 0);
    hips.add(spine);

    // Slender warm peach exposed midriff
    const waistGeo = new THREE.CylinderGeometry(0.108, 0.122, 0.15, 16);
    waistGeo.scale(1.08, 1, 0.82);
    const waist = new THREE.Mesh(waistGeo, matSkin);
    waist.position.y = 0.075;
    waist.castShadow = true;
    spine.add(waist);

    // Cropped ribbed peach-orange sweater body (seam placed at back -Z so lace-up faces +Z!)
    const torsoGeo = new THREE.CylinderGeometry(0.138, 0.118, 0.24, 24);
    torsoGeo.rotateY(Math.PI); // move texture center (u=0.5) to front +Z!
    torsoGeo.scale(1.08, 1, 0.86);
    const torso = new THREE.Mesh(torsoGeo, matSweater);
    torso.position.y = 0.24;
    torso.castShadow = true;
    torso.receiveShadow = true;
    spine.add(torso);
    addOutline(spine, torsoGeo, matOutline, 1.04).position.y = 0.24;

    // Gentle sculpted anime chest fullness covered in peach knit
    const bustGeo = new THREE.SphereGeometry(0.088, 14, 12);
    bustGeo.scale(1.12, 0.92, 0.96);
    const bustL = new THREE.Mesh(bustGeo, matSweaterPlain);
    bustL.position.set(0.056, 0.245, 0.068);
    const bustR = new THREE.Mesh(bustGeo, matSweaterPlain);
    bustR.position.set(-0.056, 0.245, 0.068);
    spine.add(bustL, bustR);

    // Rolled off-shoulder sweater collar band
    const collarGeo = new THREE.TorusGeometry(0.138, 0.032, 10, 26);
    collarGeo.rotateX(Math.PI * 0.5);
    collarGeo.scale(1.14, 1, 0.78);
    const collar = new THREE.Mesh(collarGeo, matSweaterPlain);
    collar.position.set(0, 0.34, 0);
    collar.castShadow = true;
    spine.add(collar);

    // Bare warm peach upper chest & shoulders
    const shoulderGeo = new THREE.CylinderGeometry(0.082, 0.138, 0.095, 16);
    shoulderGeo.scale(1.15, 1, 0.76);
    const shoulders = new THREE.Mesh(shoulderGeo, matSkin);
    shoulders.position.y = 0.375;
    spine.add(shoulders);

    // Thin dark shoulder straps under off-shoulder neckline (iconic sheet detail!)
    const strapGeo = new THREE.BoxGeometry(0.015, 0.10, 0.015);
    for (const side of [-1, 1]) {
      const strap = new THREE.Mesh(strapGeo, matDarkTrim);
      strap.position.set(side * 0.078, 0.39, 0.068);
      strap.rotation.z = side * 0.14;
      strap.rotation.x = 0.22;
      spine.add(strap);
    }

    // --- Neck & Dark Choker with Silver O-Ring ---
    const neck = new THREE.Group();
    neck.position.set(0, 0.42, 0);
    spine.add(neck);

    const neckGeo = new THREE.CylinderGeometry(0.044, 0.052, 0.11, 12);
    const neckMesh = new THREE.Mesh(neckGeo, matSkin);
    neckMesh.position.y = 0.04;
    neck.add(neckMesh);

    const chokerGeo = new THREE.CylinderGeometry(0.051, 0.053, 0.024, 18);
    const choker = new THREE.Mesh(chokerGeo, matDarkTrim);
    choker.position.y = 0.036;
    neck.add(choker);

    const oRingGeo = new THREE.TorusGeometry(0.018, 0.0045, 8, 16);
    const oRing = new THREE.Mesh(oRingGeo, matSilver);
    oRing.position.set(0, 0.018, 0.055);
    neck.add(oRing);

    // --- Sculpted Anime Head & High-Res Painted Face ---
    const head = new THREE.Group();
    head.position.set(0, 0.185, 0.005);
    neck.add(head);

    // Gently heart-shaped anime head shell
    const headGeo = new THREE.SphereGeometry(0.168, 28, 22);
    headGeo.scale(1.02, 1.0, 0.94);
    const hPos = headGeo.attributes.position;
    for (let i = 0; i < hPos.count; i++) {
      const y = hPos.getY(i);
      const z = hPos.getZ(i);
      if (y < -0.02) {
        const taper = Math.max(0.72, 1 + (y + 0.02) * 1.15);
        hPos.setX(i, hPos.getX(i) * taper);
        if (z > 0) {
          hPos.setZ(i, z * (0.94 + (1 - taper) * 0.35));
        }
      }
    }
    headGeo.computeVertexNormals();
    const headMesh = new THREE.Mesh(headGeo, matSkin);
    headMesh.castShadow = true;
    headMesh.receiveShadow = true;
    head.add(headMesh);
    addOutline(head, headGeo, matSkinOutline, 1.032);

    // Curved front face decal/cap mapped precisely to our 512x512 painted face texture!
    const faceGeo = new THREE.SphereGeometry(0.172, 28, 22, -Math.PI * 0.36, Math.PI * 0.72, Math.PI * 0.20, Math.PI * 0.66);
    // Rotate so patch center (phi = 0, -X) moves cleanly to +Z (front)!
    faceGeo.rotateY(Math.PI * 0.5);
    faceGeo.scale(1.018, 1.0, 0.945);
    const fPos = faceGeo.attributes.position;
    for (let i = 0; i < fPos.count; i++) {
      const y = fPos.getY(i);
      const z = fPos.getZ(i);
      if (y < -0.02) {
        const taper = Math.max(0.72, 1 + (y + 0.02) * 1.15);
        fPos.setX(i, fPos.getX(i) * taper);
        if (z > 0) {
          fPos.setZ(i, z * (0.94 + (1 - taper) * 0.35));
        }
      }
    }
    faceGeo.computeVertexNormals();
    const facePatch = new THREE.Mesh(faceGeo, this.faceMat);
    head.add(facePatch);

    // --- Large Pointed Fox Ears (Dusty Rose-Brown, Charcoal Tips, Cream-Pink Inner Fluff) ---
    const createEar = (side: -1 | 1): THREE.Group => {
      const earPivot = new THREE.Group();
      earPivot.position.set(side * 0.115, 0.135, -0.01);

      const outerGeo = createFoxEarGeometry(0.078, 0.255);
      const outer = new THREE.Mesh(outerGeo, matEarOuter);
      outer.castShadow = true;
      earPivot.add(outer);
      addOutline(earPivot, outerGeo, matOutline, 1.055);

      // Dark charcoal pointed tip cap (#2b2226)
      const tipGeo = createFoxEarGeometry(0.044, 0.115);
      const tip = new THREE.Mesh(tipGeo, matEarTip);
      tip.position.set(0, 0.145, -0.012);
      earPivot.add(tip);

      // Recessed cream-pink inner fluff plane
      const innerGeo = new THREE.ConeGeometry(0.052, 0.19, 8);
      innerGeo.scale(1.12, 1, 0.22);
      const inner = new THREE.Mesh(innerGeo, matEarInner);
      inner.position.set(0, 0.095, 0.036);
      earPivot.add(inner);

      // Soft spiky cream-white inner base fluff tufts!
      const fluffGeo = new THREE.ConeGeometry(0.024, 0.075, 5);
      for (let f = -1; f <= 1; f++) {
        const tuft = new THREE.Mesh(fluffGeo, matFluffCream);
        tuft.position.set(f * 0.022 * -side, 0.048 + Math.abs(f) * 0.01, 0.046);
        tuft.rotation.z = side * (0.48 + f * 0.24);
        tuft.rotation.x = 0.22;
        earPivot.add(tuft);
      }

      return earPivot;
    };
    const earL = createEar(1);
    const earR = createEar(-1);
    head.add(earL, earR);

    // --- Layered Rose-Brown / Cocoa-Mauve Anime Hair ---
    // Closed hair crown dome shifted slightly upward & back so it never cuts across the eyes
    // and never leaves an open BackSide rim stripe across front or back!
    const crownGeo = new THREE.SphereGeometry(0.172, 24, 18);
    crownGeo.scale(1.06, 0.90, 0.96);
    const crown = new THREE.Mesh(crownGeo, matHair);
    crown.position.set(0, 0.052, -0.028);
    crown.castShadow = true;
    head.add(crown);
    addOutline(head, crownGeo, matOutline, 1.036).position.set(0, 0.052, -0.028);

    // Closed back skull hair volume strictly behind z = +0.105 so the painted face stays 100% unobstructed!
    const backSkullGeo = new THREE.SphereGeometry(0.174, 22, 16);
    backSkullGeo.scale(1.05, 1.02, 0.88);
    const backSkull = new THREE.Mesh(backSkullGeo, matHairSolid);
    backSkull.position.set(0, 0.002, -0.054);
    backSkull.castShadow = true;
    head.add(backSkull);
    addOutline(head, backSkullGeo, matOutline, 1.036).position.set(0, 0.002, -0.054);

    // Fluffy curved front bangs framing forehead cleanly ABOVE Kira's big sunset eyes
    const bangSpecs = [
      { x: 0, y: 0.156, z: 0.132, w: 0.072, len: 0.088, rz: 0.02, rx: -0.22 },
      { x: 0.064, y: 0.148, z: 0.118, w: 0.066, len: 0.098, rz: -0.14, rx: -0.16 },
      { x: -0.064, y: 0.148, z: 0.118, w: 0.066, len: 0.098, rz: 0.14, rx: -0.16 },
      { x: 0.122, y: 0.126, z: 0.092, w: 0.068, len: 0.132, rz: -0.28, rx: -0.10 },
      { x: -0.122, y: 0.126, z: 0.092, w: 0.068, len: 0.132, rz: 0.28, rx: -0.10 },
    ];
    for (const b of bangSpecs) {
      const geo = createHairLockGeometry(b.w, b.len, 0.032, -0.038, 0.012);
      const mesh = new THREE.Mesh(geo, matHair);
      mesh.position.set(b.x, b.y, b.z);
      mesh.rotation.set(b.rx, 0, b.rz);
      mesh.castShadow = true;
      head.add(mesh);
    }

    // Iconic outward-flaring wispy cheek side locks (signature fox-girl silhouette!)
    const buildSideHair = (side: -1 | 1): THREE.Group => {
      const grp = new THREE.Group();
      grp.position.set(side * 0.156, 0.068, 0.038);

      const upperFlareGeo = createHairLockGeometry(0.082, 0.165, 0.044, 0.015, 0.04);
      const upperFlare = new THREE.Mesh(upperFlareGeo, matHair);
      upperFlare.rotation.z = side * 0.72; // playful spiky outward flare!
      upperFlare.rotation.y = side * -0.22;
      upperFlare.castShadow = true;
      grp.add(upperFlare);
      addOutline(grp, upperFlareGeo, matOutline, 1.055).rotation.copy(upperFlare.rotation);

      const midFlareGeo = createHairLockGeometry(0.072, 0.21, 0.042, 0.02, 0.035);
      const midFlare = new THREE.Mesh(midFlareGeo, matHairSolid);
      midFlare.position.set(side * 0.015, -0.04, -0.022);
      midFlare.rotation.z = side * 0.42;
      midFlare.castShadow = true;
      grp.add(midFlare);

      const longFrontGeo = createHairLockGeometry(0.076, 0.36, 0.042, 0.03, 0.045);
      const longFront = new THREE.Mesh(longFrontGeo, matHair);
      longFront.position.set(side * 0.012, -0.055, -0.048);
      longFront.rotation.z = side * 0.18;
      longFront.castShadow = true;
      grp.add(longFront);
      addOutline(grp, longFrontGeo, matOutline, 1.05).rotation.copy(longFront.rotation);
      return grp;
    };
    const hairSideL = buildSideHair(1);
    const hairSideR = buildSideHair(-1);
    head.add(hairSideL, hairSideR);

    // Ornate Star Hair Ornament on Kira's LEFT side (+X, matches reference sheet!)
    const starOrn = new THREE.Group();
    starOrn.position.set(0.155, 0.118, 0.055);
    starOrn.rotation.set(0.08, Math.PI * 0.42, -0.18);
    const starPlateA = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.068, 0.012), matDarkTrim);
    const starPlateB = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.068, 0.012), matDarkTrim);
    starPlateB.rotation.z = Math.PI * 0.25;
    const starPinkA = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.054, 0.015), matStarPink);
    const starPinkB = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.054, 0.015), matStarPink);
    starPinkB.rotation.z = Math.PI * 0.25;
    const starCenter = new THREE.Mesh(new THREE.OctahedronGeometry(0.018), matStarGem);
    starCenter.position.z = 0.01;
    starOrn.add(starPlateA, starPlateB, starPinkA, starPinkB, starCenter);
    head.add(starOrn);

    // Bouncy Ahoge Curl right on top between fox ears!
    const ahoge = new THREE.Group();
    ahoge.position.set(0, 0.188, 0.04);
    const ahogeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.025, 0.075, 0.03),
      new THREE.Vector3(-0.02, 0.125, -0.025),
      new THREE.Vector3(-0.055, 0.105, -0.058),
    ]);
    const ahogeGeo = new THREE.TubeGeometry(ahogeCurve, 12, 0.014, 6, false);
    const ahogeMesh = new THREE.Mesh(ahogeGeo, matHairSolid);
    ahoge.add(ahogeMesh);
    head.add(ahoge);

    // Lush Multi-Strand Cascading Back Hair Panels (with spring physics — iconic rear view!)
    const hairBackPanels: THREE.Group[] = [];
    const backSpecs = [
      { x: 0, w: 0.22, len: 0.62, z: -0.15, rz: 0, curve: 0.08, mat: matHair },
      { x: 0.105, w: 0.17, len: 0.56, z: -0.132, rz: 0.12, curve: 0.07, mat: matHairSolid },
      { x: -0.105, w: 0.17, len: 0.56, z: -0.132, rz: -0.12, curve: 0.07, mat: matHairSolid },
      { x: 0.165, w: 0.12, len: 0.48, z: -0.095, rz: 0.24, curve: 0.055, mat: matHairDark },
      { x: -0.165, w: 0.12, len: 0.48, z: -0.095, rz: -0.24, curve: 0.055, mat: matHairDark },
    ];
    for (const sp of backSpecs) {
      const panelGrp = new THREE.Group();
      panelGrp.position.set(sp.x, 0.04, sp.z);
      const geo = createHairLockGeometry(sp.w, sp.len, 0.058, sp.curve, 0.055);
      const mesh = new THREE.Mesh(geo, sp.mat);
      mesh.rotation.z = sp.rz;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      panelGrp.add(mesh);
      const ol = addOutline(panelGrp, geo, matOutline, 1.045);
      ol.rotation.z = sp.rz;
      head.add(panelGrp);
      hairBackPanels.push(panelGrp);
    }

    // --- Puffy Long Peach-Orange Off-Shoulder Sleeves, Buckled Cuffs & Hands ---
    const createArm = (side: -1 | 1): { arm: THREE.Group; forearm: THREE.Group } => {
      const arm = new THREE.Group();
      arm.position.set(side * 0.18, 0.325, 0);

      // Bare peach shoulder ball
      const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.046, 10, 8), matSkin);
      arm.add(shoulderCap);

      // Upper sleeve
      const upperGeo = new THREE.CylinderGeometry(0.046, 0.068, 0.21, 12);
      const upperSleeve = new THREE.Mesh(upperGeo, matSweaterPlain);
      upperSleeve.position.y = -0.115;
      upperSleeve.castShadow = true;
      arm.add(upperSleeve);
      addOutline(arm, upperGeo, matOutline, 1.05).position.y = -0.115;

      // Forearm pivot (elbow)
      const forearm = new THREE.Group();
      forearm.position.set(0, -0.21, 0);
      arm.add(forearm);

      // Generously puffy bell lower sleeve!
      const puffGeo = new THREE.SphereGeometry(0.088, 14, 12);
      puffGeo.scale(0.95, 1.38, 0.95);
      const puff = new THREE.Mesh(puffGeo, matSweaterPlain);
      puff.position.y = -0.095;
      puff.castShadow = true;
      forearm.add(puff);
      addOutline(forearm, puffGeo, matOutline, 1.048).position.y = -0.095;

      // Dark charcoal ribbed wrist cuff with silver buckle strap!
      const cuffGeo = new THREE.CylinderGeometry(0.056, 0.048, 0.072, 14);
      const cuff = new THREE.Mesh(cuffGeo, matDarkTrim);
      cuff.position.y = -0.205;
      cuff.castShadow = true;
      forearm.add(cuff);

      const cuffBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.024, 0.018), matSilver);
      cuffBuckle.position.set(side * 0.052, -0.205, 0.01);
      forearm.add(cuffBuckle);

      // Delicate warm peach hand + subtle thumb
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), matSkin);
      hand.scale.set(0.88, 1.15, 0.72);
      hand.position.y = -0.27;
      forearm.add(hand);

      const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.024, 4, 6), matSkin);
      thumb.position.set(side * -0.026, -0.265, 0.014);
      thumb.rotation.z = side * 0.5;
      forearm.add(thumb);

      // Tiny dark painted nail tips accent
      const nails = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 5), matDarkTrim);
      nails.scale.set(1.2, 0.45, 0.8);
      nails.position.set(0, -0.305, 0);
      forearm.add(nails);

      return { arm, forearm };
    };
    const { arm: armL, forearm: forearmL } = createArm(1);
    const { arm: armR, forearm: forearmR } = createArm(-1);
    spine.add(armL, armR);

    // --- Legs: Garter Straps, Thigh-High Stockings w/ Twin Cream Stripes & Chunky Pink-Black High-Top Sneakers ---
    const createLeg = (side: -1 | 1): { leg: THREE.Group; shin: THREE.Group } => {
      const leg = new THREE.Group();
      leg.position.set(side * 0.095, -0.04, 0);

      // Upper bare warm peach thigh (zettai ryouiki!)
      const bareThighGeo = new THREE.CylinderGeometry(0.072, 0.064, 0.16, 14);
      const bareThigh = new THREE.Mesh(bareThighGeo, matSkin);
      bareThigh.position.y = -0.075;
      bareThigh.castShadow = true;
      leg.add(bareThigh);

      // Delicate black garter strap connecting skirt down to stocking top
      const garterStrap = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.15, 0.012), matDarkTrim);
      garterStrap.position.set(0, -0.07, 0.066);
      leg.add(garterStrap);
      const garterClip = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.018, 0.016), matSilver);
      garterClip.position.set(0, -0.14, 0.068);
      leg.add(garterClip);

      // Upper stocking thigh (twin cream stripes & top lace frill via texture!)
      const thighStockGeo = new THREE.CylinderGeometry(0.065, 0.054, 0.24, 16);
      const thighStock = new THREE.Mesh(thighStockGeo, matStocking);
      thighStock.position.y = -0.265;
      thighStock.castShadow = true;
      leg.add(thighStock);
      addOutline(leg, thighStockGeo, matOutline, 1.045).position.y = -0.265;

      // Knee pivot
      const shin = new THREE.Group();
      shin.position.set(0, -0.37, 0);
      leg.add(shin);

      // Tapered calf in dark charcoal stocking
      const calfGeo = new THREE.CylinderGeometry(0.052, 0.040, 0.28, 14);
      const calf = new THREE.Mesh(calfGeo, matDarkTrim);
      calf.position.y = -0.14;
      calf.castShadow = true;
      shin.add(calf);
      addOutline(shin, calfGeo, matOutline, 1.045).position.y = -0.14;

      // Chunky Pink-and-Black High-Top Sneaker! (Bottom sits exactly at y = -0.43 -> world y = 0.0!)
      const shoe = new THREE.Group();
      shoe.position.set(0, -0.315, 0.028);
      shin.add(shoe);

      // Pink high-top ankle cuff collar
      const collarSneakerGeo = new THREE.CylinderGeometry(0.064, 0.058, 0.088, 14);
      const collarSneaker = new THREE.Mesh(collarSneakerGeo, matSneakerPink);
      collarSneaker.position.set(0, 0.032, -0.022);
      collarSneaker.castShadow = true;
      shoe.add(collarSneaker);

      // Dark ankle strap + silver buckle across pink cuff
      const ankleStrapGeo = new THREE.CylinderGeometry(0.067, 0.066, 0.022, 14);
      const ankleStrap = new THREE.Mesh(ankleStrapGeo, matDarkTrim);
      ankleStrap.position.set(0, 0.022, -0.02);
      shoe.add(ankleStrap);

      const strapBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.026, 0.016), matSilver);
      strapBuckle.position.set(side * 0.06, 0.022, -0.012);
      shoe.add(strapBuckle);

      // Main black high-top vamp body
      const vampGeo = new THREE.BoxGeometry(0.112, 0.095, 0.215);
      const vamp = new THREE.Mesh(vampGeo, matSneakerUpper);
      vamp.position.set(0, -0.035, 0.022);
      vamp.castShadow = true;
      shoe.add(vamp);
      addOutline(shoe, vampGeo, matOutline, 1.045).position.copy(vamp.position);

      // Rounded rosy-pink front tongue / toe cap
      const toeGeo = new THREE.SphereGeometry(0.058, 12, 10);
      toeGeo.scale(0.98, 0.72, 1.15);
      const toe = new THREE.Mesh(toeGeo, matDarkTrim);
      toe.position.set(0, -0.042, 0.112);
      shoe.add(toe);

      // Pink diagonal lace panel
      const laceBar = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.062, 0.09), matSneakerPink);
      laceBar.position.set(0, -0.008, 0.048);
      laceBar.rotation.x = 0.55;
      shoe.add(laceBar);

      // Chunky cream-white midsole
      const midsoleGeo = new THREE.BoxGeometry(0.124, 0.038, 0.242);
      const midsole = new THREE.Mesh(midsoleGeo, matSneakerSole);
      midsole.position.set(0, -0.088, 0.026);
      midsole.castShadow = true;
      shoe.add(midsole);

      // Rosy-mauve bottom outsole (touching ground cleanly at root y = 0)
      const outsoleGeo = new THREE.BoxGeometry(0.12, 0.018, 0.238);
      const outsole = new THREE.Mesh(outsoleGeo, matSneakerBottom);
      outsole.position.set(0, -0.106, 0.026);
      shoe.add(outsole);

      return { leg, shin };
    };
    const { leg: legL, shin: shinL } = createLeg(1);
    const { leg: legR, shin: shinR } = createLeg(-1);
    hips.add(legL, legR);

    // --- MASSIVE 5-Segment Articulated Ultra-Fluffy Fox Tail with Bright Cream-White Tip ---
    const tailRoot = new THREE.Group();
    tailRoot.position.set(0, 0.04, -0.12);
    hips.add(tailRoot);

    const segSpecs = [
      { rB: 0.085, rF: 0.145, len: 0.22, mat: matTailFur, tuftMat: matTailDeep, tufts: 4 },
      { rB: 0.145, rF: 0.205, len: 0.26, mat: matTailFur, tuftMat: matTailFur, tufts: 6 },
      { rB: 0.205, rF: 0.225, len: 0.28, mat: matTailFur, tuftMat: matTailDeep, tufts: 7 },
      { rB: 0.220, rF: 0.175, len: 0.26, mat: matTailFur, tuftMat: matTailCream, tufts: 6 },
    ];

    const tailSegments: THREE.Group[] = [];
    let parentTail: THREE.Object3D = tailRoot;
    let prevLen = 0;

    for (const sp of segSpecs) {
      const seg = createFluffyTailSegment(sp.rB, sp.rF, sp.len, sp.mat, matOutline, sp.tufts, sp.tuftMat);
      seg.position.set(0, 0, -prevLen * 0.86);
      parentTail.add(seg);
      tailSegments.push(seg);
      parentTail = seg;
      prevLen = sp.len;
    }

    // Segment 5: Dramatic fluffy bright cream-white pointed tip (#f7ebe1)!
    const tipGroup = new THREE.Group();
    tipGroup.position.set(0, 0, -prevLen * 0.82);
    const tipGeo = new THREE.ConeGeometry(0.185, 0.36, 12, 3);
    tipGeo.rotateX(-Math.PI * 0.5);
    tipGeo.translate(0, 0, -0.17);
    const tPos = tipGeo.attributes.position;
    for (let i = 0; i < tPos.count; i++) {
      const z = tPos.getZ(i);
      const t = Math.max(0, Math.min(1, -z / 0.36));
      const curveUp = Math.pow(t, 1.8) * 0.09; // cute fox-tip upward flick
      const puff = 1 + Math.sin(t * Math.PI) * 0.16;
      tPos.setX(i, tPos.getX(i) * puff);
      tPos.setY(i, tPos.getY(i) * puff * 1.1 + curveUp);
    }
    tipGeo.computeVertexNormals();
    const tipMesh = new THREE.Mesh(tipGeo, matTailCream);
    tipMesh.castShadow = true;
    tipMesh.receiveShadow = true;
    tipGroup.add(tipMesh);
    addOutline(tipGroup, tipGeo, matOutline, 1.04);

    // Extra side cream fur spikes at base of tip for iconic lush shape
    const spikeGeo = new THREE.ConeGeometry(0.068, 0.21, 6);
    spikeGeo.rotateX(-Math.PI * 0.58);
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const spike = new THREE.Mesh(spikeGeo, matTailCream);
      spike.position.set(Math.cos(ang) * 0.115, Math.sin(ang) * 0.12, -0.055);
      spike.rotation.z = ang - Math.PI * 0.5;
      spike.rotation.x = 0.28;
      tipGroup.add(spike);
    }

    parentTail.add(tipGroup);
    tailSegments.push(tipGroup);

    // --- Spin Attack Vortex Ribbon Cone (peach & cream glowing swirls) ---
    const spinVortex = new THREE.Group();
    spinVortex.position.set(0, 0.85, 0);
    spinVortex.visible = false;

    const vortexRingGeo = new THREE.CylinderGeometry(1.48, 0.92, 0.68, 32, 1, true);
    const vortexRingMat = new THREE.MeshBasicMaterial({
      map: this.textures.spinRibbon,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    vortexRingMat.userData.baseOpacity = 0.72;
    const vortexRing = new THREE.Mesh(vortexRingGeo, vortexRingMat);
    spinVortex.add(vortexRing);

    const vortexInnerGeo = new THREE.TorusGeometry(1.18, 0.095, 8, 32);
    vortexInnerGeo.rotateX(Math.PI * 0.5);
    const vortexInnerMat = new THREE.MeshBasicMaterial({
      color: 0xffe4be,
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    vortexInnerMat.userData.baseOpacity = 0.62;
    const vortexTorusA = new THREE.Mesh(vortexInnerGeo, vortexInnerMat);
    vortexTorusA.position.y = 0.14;
    const vortexTorusB = new THREE.Mesh(vortexInnerGeo, vortexInnerMat);
    vortexTorusB.position.y = -0.14;
    vortexTorusB.scale.setScalar(0.84);
    spinVortex.add(vortexTorusA, vortexTorusB);
    this.root.add(spinVortex);

    // --- Spirit Shield Aura + Floating Fox-Spirit Charm ---
    const shieldGeo = new THREE.SphereGeometry(1.02, 24, 18);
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

    // Floating orbiting fox-spirit talisman charm!
    const shieldCharm = new THREE.Group();
    shieldCharm.visible = false;
    const charmCore = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.11, 0),
      new THREE.MeshBasicMaterial({ color: 0xfff3cf }),
    );
    charmCore.scale.set(0.85, 1.35, 0.5);
    const charmHalo = new THREE.Mesh(
      new THREE.TorusGeometry(0.14, 0.018, 6, 16),
      new THREE.MeshBasicMaterial({ color: 0xff9d66 }),
    );
    // Tiny fox ears on charm!
    const cEarGeo = new THREE.ConeGeometry(0.04, 0.085, 5);
    const cEarL = new THREE.Mesh(cEarGeo, new THREE.MeshBasicMaterial({ color: 0xffe4b8 }));
    cEarL.position.set(0.05, 0.13, 0);
    cEarL.rotation.z = -0.3;
    const cEarR = new THREE.Mesh(cEarGeo, new THREE.MeshBasicMaterial({ color: 0xffe4b8 }));
    cEarR.position.set(-0.05, 0.13, 0);
    cEarR.rotation.z = 0.3;
    shieldCharm.add(charmCore, charmHalo, cEarL, cEarR);
    this.root.add(shieldCharm);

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
    // Attached to root by default so standalone previews display it;
    // GameEngine may reparent it to scene and updateVisuals handles both!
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

  public updateVisuals(dt: number, state: PlayerState): void {
    // Sync root transform from PlayerState
    this.root.position.set(state.pos.x, state.pos.y, state.pos.z);
    this.root.rotation.y = state.facingYaw;

    // Invulnerability blink flicker
    if (state.invulnTimer > 0) {
      this.invulnClock += dt * 20;
      const blinkOn = Math.floor(this.invulnClock) % 2 === 0;
      this.rig.bodyPivot.visible = blinkOn || state.invulnTimer < 0.15;
    } else {
      this.invulnClock = 0;
      this.rig.bodyPivot.visible = true;
    }

    // Hide Kira's mesh briefly when loaded inside a Blast Barrel
    if (state.inBarrelId !== null) {
      this.rig.bodyPivot.visible = false;
    }

    // Run procedural animator & secondary spring physics
    this.animator.update(this.rig, dt, state, (expr) => {
      this.faceMat.map = this.textures.faces[expr];
      this.faceMat.needsUpdate = true;
    });

    // Update Crash-4-style Drop Shadow Ring!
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
        // Keep a super clear landing indicator, gently shrinking only when very high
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

    // Also include shadowRing if reparented out of root
    if (this.shadowRing.geometry) geometries.add(this.shadowRing.geometry);
    materials.add(this.shadowMat);

    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    this.textures.dispose();
  }
}
