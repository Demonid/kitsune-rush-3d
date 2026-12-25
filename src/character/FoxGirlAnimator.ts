import type * as THREE from 'three';
import type { AnimState, PlayerState } from '../types';
import type { FaceExpression } from './FoxGirlTextures';

export interface FoxGirlRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  hips: THREE.Group;
  spine: THREE.Group;
  neck: THREE.Group;
  head: THREE.Group;
  earL: THREE.Group;
  earR: THREE.Group;
  ahoge: THREE.Group;
  hairBackPanels: THREE.Group[];
  hairSideL: THREE.Group;
  hairSideR: THREE.Group;
  skirtGroup: THREE.Group;
  armL: THREE.Group;
  forearmL: THREE.Group;
  armR: THREE.Group;
  forearmR: THREE.Group;
  legL: THREE.Group;
  shinL: THREE.Group;
  legR: THREE.Group;
  shinR: THREE.Group;
  tailRoot: THREE.Group;
  tailSegments: THREE.Group[];
  spinVortex: THREE.Group;
  shieldAura: THREE.Mesh;
  shieldCharm: THREE.Group;
  feverAuraGroup: THREE.Group;
  feverCylinder: THREE.Mesh;
  feverRingA: THREE.Mesh;
  feverRingB: THREE.Mesh;
  shadowRing: THREE.Mesh;
}

interface PoseTarget {
  hipY: number;
  hipX: number;
  hipRotX: number;
  hipRotY: number;
  hipRotZ: number;
  spineRotX: number;
  spineRotY: number;
  spineRotZ: number;
  headRotX: number;
  headRotY: number;
  headRotZ: number;
  armLRotX: number;
  armLRotY: number;
  armLRotZ: number;
  forearmLRotX: number;
  armRRotX: number;
  armRRotY: number;
  armRRotZ: number;
  forearmRRotX: number;
  legLRotX: number;
  legLRotZ: number;
  shinLRotX: number;
  legRRotX: number;
  legRRotZ: number;
  shinRRotX: number;
  bodyRotX: number;
  bodyRotY: number;
  bodyRotZ: number;
  bodyOffsetY: number;
  skirtScaleXZ: number;
  skirtScaleY: number;
  tailRootRotX: number;
  tailRootRotY: number;
  tailRootRotZ: number;
  tailCurlX: number;
  tailSwayAmp: number;
  tailSwayFreq: number;
  earTiltX: number;
  earTiltZ: number;
}

function defaultPose(): PoseTarget {
  return {
    hipY: 0.84,
    hipX: 0,
    hipRotX: 0,
    hipRotY: 0,
    hipRotZ: 0,
    spineRotX: 0,
    spineRotY: 0,
    spineRotZ: 0,
    headRotX: 0,
    headRotY: 0,
    headRotZ: 0,
    armLRotX: 0,
    armLRotY: 0,
    armLRotZ: 0.26,
    forearmLRotX: -0.2,
    armRRotX: 0,
    armRRotY: 0,
    armRRotZ: -0.26,
    forearmRRotX: -0.2,
    legLRotX: 0,
    legLRotZ: 0.04,
    shinLRotX: 0.04,
    legRRotX: 0,
    legRRotZ: -0.04,
    shinRRotX: 0.04,
    bodyRotX: 0,
    bodyRotY: 0,
    bodyRotZ: 0,
    bodyOffsetY: 0,
    skirtScaleXZ: 1,
    skirtScaleY: 1,
    tailRootRotX: -0.24,
    tailRootRotY: 0,
    tailRootRotZ: 0,
    tailCurlX: 0.24,
    tailSwayAmp: 0.16,
    tailSwayFreq: 2.1,
    earTiltX: 0.04,
    earTiltZ: 0,
  };
}

function expBlend(current: number, target: number, sharpness: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-sharpness * dt));
}

interface Spring1D {
  value: number;
  vel: number;
}

function stepSpring(s: Spring1D, target: number, stiffness: number, damping: number, dt: number): number {
  const force = (target - s.value) * stiffness - s.vel * damping;
  s.vel += force * dt;
  s.value += s.vel * dt;
  return s.value;
}

export class FoxGirlAnimator {
  private time = 0;
  private cyclePhase = 0;
  private spinAngle = 0;
  private rollAngle = 0;
  private helicopterAngle = 0;
  private lastAnim: AnimState = 'idle';
  private lastGrounded = true;

  private squashSpring: Spring1D = { value: 1, vel: 0 };
  private skirtBounceSpring: Spring1D = { value: 0, vel: 0 };
  private hairPitchSpring: Spring1D = { value: 0, vel: 0 };
  private hairRollSpring: Spring1D = { value: 0, vel: 0 };
  private ahogeSpring: Spring1D = { value: 0, vel: 0 };
  private tailYawSprings: Spring1D[] = Array.from({ length: 5 }, () => ({ value: 0, vel: 0 }));
  private tailPitchSprings: Spring1D[] = Array.from({ length: 5 }, () => ({ value: 0, vel: 0 }));

  private earTwitchTimerL = 1.8;
  private earTwitchTimerR = 3.1;
  private earTwitchDurL = 0;
  private earTwitchDurR = 0;

  private blinkCountdown = 2.9;
  private blinkRemaining = 0;
  private expressionOverride: FaceExpression | null = null;
  private currentExpression: FaceExpression = 'happy';

  private readonly pose: PoseTarget = defaultPose();
  private readonly target: PoseTarget = defaultPose();
  private vortexOpacity = 0;
  private feverOpacity = 0;
  private lastVelY = 0;

  public setExpressionOverride(expr: FaceExpression | null): void {
    this.expressionOverride = expr;
  }

  public getCurrentExpression(): FaceExpression {
    return this.currentExpression;
  }

  public update(
    rig: FoxGirlRig,
    dtRaw: number,
    state: PlayerState,
    onExpressionChange: (expr: FaceExpression) => void,
  ): void {
    const dt = Math.min(Math.max(dtRaw, 0.001), 0.05);
    this.time += dt;

    const anim = state.anim;
    const hSpeed = Math.hypot(state.vel.x, state.vel.z);
    const speedRatio = Math.max(0, Math.min(1.5, state.speedRatio || hSpeed / 10.5));

    // --- 2.5D side-scrolling readability turn (~12° toward +Z camera) ---
    // When facing right (+PI/2): sin=+1 -> rotate torso/head negative Y so face turns toward +Z.
    // When facing left (-PI/2): sin=-1 -> rotate torso/head positive Y so face turns toward +Z.
    // On Title Screen (facingYaw ~ 0): sin=0 -> centered naturally toward viewer!
    const sideSin = Math.sin(state.facingYaw);
    const allowCamTurn =
      anim !== 'roll_dash' && anim !== 'spin_attack' && anim !== 'double_jump' && anim !== 'victory';
    const camTurnFactor = allowCamTurn ? -sideSin : 0;

    // --- State transition elastic squash & stretch ---
    if (anim !== this.lastAnim) {
      if (anim === 'jump') {
        this.squashSpring.value = 1.24;
        this.squashSpring.vel = 2.4;
        this.skirtBounceSpring.vel -= 3.6;
      } else if (anim === 'double_jump') {
        this.squashSpring.value = 1.26;
        this.squashSpring.vel = 2.8;
        this.skirtBounceSpring.vel -= 4.2;
        this.rollAngle = 0;
      } else if (anim === 'land') {
        this.squashSpring.value = 0.72;
        this.squashSpring.vel = -1.8;
        this.skirtBounceSpring.vel += 5.2;
      } else if (anim === 'ground_pound') {
        this.squashSpring.value = 1.28;
        this.squashSpring.vel = 2.0;
        this.skirtBounceSpring.vel -= 2.4;
      } else if (anim === 'roll_dash') {
        this.rollAngle = 0;
        this.squashSpring.value = 0.86;
      } else if (anim === 'air_dash') {
        this.squashSpring.value = 1.30;
        this.squashSpring.vel = 3.2;
        this.skirtBounceSpring.vel += 2.6;
      } else if (anim === 'skid') {
        this.squashSpring.value = 0.80;
        this.squashSpring.vel = -2.4;
        this.skirtBounceSpring.vel += 3.8;
      } else if (anim === 'spin_attack') {
        this.spinAngle = 0;
      } else if (anim === 'hurt') {
        this.squashSpring.value = 0.78;
        this.squashSpring.vel = -2.2;
      } else if (anim === 'victory') {
        this.squashSpring.value = 1.18;
        this.squashSpring.vel = 2.2;
        this.skirtBounceSpring.vel += 2.4;
      }
      this.lastAnim = anim;
    }

    if (!this.lastGrounded && state.grounded) {
      const impact = Math.min(1, Math.abs(state.vel.y) / 24);
      this.squashSpring.value = Math.min(this.squashSpring.value, 0.80 - impact * 0.16);
      this.squashSpring.vel = -2.0 - impact * 2.2;
      this.skirtBounceSpring.vel += 3.2 + impact * 3.8;
    }
    this.lastGrounded = state.grounded;

    // --- Advance locomotion cycle ---
    if (anim === 'walk') {
      this.cyclePhase += dt * (6.8 + speedRatio * 3.2);
    } else if (anim === 'run') {
      this.cyclePhase += dt * (11.6 + speedRatio * 4.0);
    } else if (anim === 'victory') {
      this.cyclePhase += dt * 4.8;
    } else {
      this.cyclePhase += dt * 2.4;
    }

    const t = this.target;
    const breathe = Math.sin(this.time * 2.4);
    const s = Math.sin(this.cyclePhase);
    const c = Math.cos(this.cyclePhase);

    // Baseline reset
    t.hipY = 0.84;
    t.hipX = 0;
    t.hipRotX = 0;
    t.hipRotY = camTurnFactor * 0.04;
    t.hipRotZ = 0;
    t.spineRotX = 0;
    t.spineRotY = camTurnFactor * 0.09; // ~5° torso turn toward camera
    t.spineRotZ = 0;
    t.headRotX = 0;
    t.headRotY = camTurnFactor * 0.13; // ~7.5° head turn toward camera (total ~12.5°!)
    t.headRotZ = 0;
    t.armLRotX = 0.04;
    t.armLRotY = 0;
    t.armLRotZ = 0.28;
    t.forearmLRotX = -0.24;
    t.armRRotX = 0.04;
    t.armRRotY = 0;
    t.armRRotZ = -0.28;
    t.forearmRRotX = -0.24;
    t.legLRotX = 0;
    t.legLRotZ = 0.045;
    t.shinLRotX = 0.04;
    t.legRRotX = 0;
    t.legRRotZ = -0.045;
    t.shinRRotX = 0.04;
    t.bodyRotX = 0;
    t.bodyRotY = 0;
    t.bodyRotZ = 0;
    t.bodyOffsetY = 0;
    t.skirtScaleXZ = 1;
    t.skirtScaleY = 1;
    t.tailRootRotX = -0.22;
    t.tailRootRotY = 0;
    t.tailRootRotZ = 0;
    t.tailCurlX = 0.28;
    t.tailSwayAmp = 0.18;
    t.tailSwayFreq = 2.2;
    t.earTiltX = 0.04;
    t.earTiltZ = 0;

    switch (anim) {
      case 'idle': {
        t.hipY = 0.84 + breathe * 0.015;
        t.hipRotZ = Math.sin(this.time * 1.1) * 0.028;
        t.spineRotX = 0.02 + breathe * 0.016;
        t.spineRotZ = -t.hipRotZ * 0.8;
        t.headRotX = -0.02 - breathe * 0.02;
        t.headRotY += Math.sin(this.time * 0.65) * 0.08;
        t.headRotZ = Math.sin(this.time * 0.9) * 0.036;
        t.armLRotZ = 0.31 + breathe * 0.032;
        t.armRRotZ = -0.31 - breathe * 0.032;
        t.armLRotX = 0.06 + Math.sin(this.time * 1.4) * 0.04;
        t.armRRotX = 0.06 - Math.sin(this.time * 1.4) * 0.04;
        t.forearmLRotX = -0.36;
        t.forearmRRotX = -0.36;
        t.legLRotX = -0.02;
        t.legRRotX = 0.02;
        t.tailSwayAmp = 0.24;
        t.tailSwayFreq = 2.1;
        break;
      }

      case 'walk': {
        const bounce = Math.abs(s);
        t.hipY = 0.825 + bounce * 0.035;
        t.hipRotY += s * 0.10;
        t.hipRotZ = s * 0.042;
        t.spineRotX = 0.10;
        t.spineRotY += -s * 0.12;
        t.headRotX = -0.06;
        t.headRotY += s * 0.05;
        t.legLRotX = -s * 0.60;
        t.shinLRotX = Math.max(0.06, -s * 0.22 + 0.24 + Math.max(0, c) * 0.38);
        t.legRRotX = s * 0.60;
        t.shinRRotX = Math.max(0.06, s * 0.22 + 0.24 + Math.max(0, -c) * 0.38);
        t.armLRotX = s * 0.52;
        t.armLRotZ = 0.30;
        t.forearmLRotX = -0.44 - Math.max(0, -s * 0.24);
        t.armRRotX = -s * 0.52;
        t.armRRotZ = -0.30;
        t.forearmRRotX = -0.44 - Math.max(0, s * 0.24);
        t.skirtScaleXZ = 1.04 + bounce * 0.045;
        t.tailRootRotX = -0.32;
        t.tailCurlX = 0.22;
        t.tailSwayAmp = 0.26;
        t.tailSwayFreq = 4.8;
        t.earTiltX = -0.08;
        break;
      }

      case 'run': {
        const bounce = Math.abs(s);
        t.hipY = 0.805 + bounce * 0.072;
        t.hipRotY += s * 0.16;
        t.hipRotZ = s * 0.052;
        t.spineRotX = 0.30; // snappy energetic forward run lean!
        t.spineRotY += -s * 0.18;
        t.headRotX = -0.22;
        t.headRotY += s * 0.06;
        t.legLRotX = -s * 1.04;
        t.shinLRotX = Math.max(0.10, 0.42 - s * 0.20 + Math.max(0, c) * 0.78);
        t.legRRotX = s * 1.04;
        t.shinRRotX = Math.max(0.10, 0.42 + s * 0.20 + Math.max(0, -c) * 0.78);
        t.armLRotX = s * 0.84 - 0.12;
        t.armLRotZ = 0.40;
        t.forearmLRotX = -0.92;
        t.armRRotX = -s * 0.84 - 0.12;
        t.armRRotZ = -0.40;
        t.forearmRRotX = -0.92;
        t.skirtScaleXZ = 1.10 + bounce * 0.07;
        t.tailRootRotX = -0.08;
        t.tailCurlX = 0.10;
        t.tailSwayAmp = 0.20;
        t.tailSwayFreq = 8.0;
        t.earTiltX = -0.28;
        t.earTiltZ = 0.08;
        break;
      }

      case 'roll_dash': {
        // Full snappy tucked forward somersault!
        this.rollAngle += dt * 16.8;
        t.hipY = 0.56;
        t.bodyOffsetY = 0.58;
        t.bodyRotX = this.rollAngle;
        t.spineRotX = 0.86;
        t.headRotX = 0.62;
        t.legLRotX = -1.38;
        t.shinLRotX = 1.72;
        t.legRRotX = -1.38;
        t.shinRRotX = 1.72;
        t.armLRotX = -1.0;
        t.armLRotZ = 0.18;
        t.forearmLRotX = -1.2;
        t.armRRotX = -1.0;
        t.armRRotZ = -0.18;
        t.forearmRRotX = -1.2;
        t.tailRootRotX = -1.02;
        t.tailCurlX = 0.48;
        t.tailSwayAmp = 0.08;
        t.earTiltX = -0.52;
        break;
      }

      case 'air_dash': {
        // Blazing horizontal aerodynamic fox-lunge!
        t.hipY = 0.78;
        t.hipRotX = 0.72;
        t.spineRotX = 0.42;
        t.headRotX = -0.84;
        t.armLRotX = 1.06;
        t.armLRotY = -0.12;
        t.armLRotZ = 0.42;
        t.forearmLRotX = -0.16;
        t.armRRotX = 1.06;
        t.armRRotY = 0.12;
        t.armRRotZ = -0.42;
        t.forearmRRotX = -0.16;
        t.legLRotX = 0.34;
        t.shinLRotX = 0.80;
        t.legRRotX = 0.62;
        t.shinRRotX = 0.26;
        t.skirtScaleXZ = 1.18;
        t.skirtScaleY = 0.94;
        t.tailRootRotX = -0.02;
        t.tailCurlX = 0.03;
        t.tailSwayAmp = 0.07;
        t.tailSwayFreq = 22.0;
        t.earTiltX = -0.62;
        t.earTiltZ = 0.22;
        break;
      }

      case 'skid': {
        // Heels dug in, torso leaned back, arms wide for balance, ears perked!
        t.hipY = 0.70;
        t.hipRotX = -0.28;
        t.spineRotX = -0.34;
        t.headRotX = 0.30;
        t.armLRotX = -0.42;
        t.armLRotZ = 1.08;
        t.forearmLRotX = -0.30;
        t.armRRotX = 0.14;
        t.armRRotZ = -1.02;
        t.forearmRRotX = -0.38;
        t.legLRotX = -0.82;
        t.shinLRotX = 0.10;
        t.legRRotX = 0.48;
        t.shinRRotX = 0.98;
        t.skirtScaleXZ = 1.24;
        t.skirtScaleY = 0.88;
        t.tailRootRotX = -0.46;
        t.tailCurlX = 0.36;
        t.tailSwayAmp = 0.22;
        t.tailSwayFreq = 10.0;
        t.earTiltX = 0.22;
        t.earTiltZ = -0.12;
        break;
      }

      case 'jump': {
        t.hipY = 0.88;
        t.spineRotX = -0.08;
        t.headRotX = -0.10;
        t.armLRotX = -0.72;
        t.armLRotZ = 0.68;
        t.forearmLRotX = -0.42;
        t.armRRotX = 0.22;
        t.armRRotZ = -0.60;
        t.forearmRRotX = -0.34;
        t.legLRotX = -0.56;
        t.shinLRotX = 0.92;
        t.legRRotX = 0.34;
        t.shinRRotX = 0.42;
        t.skirtScaleXZ = 1.14;
        t.skirtScaleY = 0.93;
        t.tailRootRotX = -0.56;
        t.tailCurlX = 0.22;
        t.tailSwayAmp = 0.16;
        t.earTiltX = 0.18; // perked upward on launch!
        t.earTiltZ = -0.10;
        break;
      }

      case 'double_jump': {
        this.rollAngle += dt * 14.2;
        t.hipY = 0.84;
        t.bodyOffsetY = 0.72;
        t.bodyRotX = Math.min(this.rollAngle, Math.PI * 2);
        t.spineRotX = 0.52;
        t.headRotX = 0.36;
        t.armLRotZ = 0.94;
        t.armRRotZ = -0.94;
        t.legLRotX = -0.88;
        t.shinLRotX = 1.32;
        t.legRRotX = -0.68;
        t.shinRRotX = 1.16;
        t.skirtScaleXZ = 1.18;
        t.tailRootRotX = -0.24;
        t.tailCurlX = 0.38;
        t.earTiltX = -0.34;
        break;
      }

      case 'tail_glide': {
        // Playful helicopter-tail glide!
        this.helicopterAngle += dt * 21.0;
        t.hipY = 0.82 + Math.sin(this.time * 10) * 0.025;
        t.spineRotX = 0.22;
        t.headRotX = -0.22;
        t.armLRotX = 0.0;
        t.armLRotZ = 1.32;
        t.forearmLRotX = -0.10;
        t.armRRotX = 0.0;
        t.armRRotZ = -1.32;
        t.forearmRRotX = -0.10;
        t.legLRotX = 0.22 + Math.sin(this.time * 8) * 0.06;
        t.shinLRotX = 0.36;
        t.legRRotX = -0.12 - Math.sin(this.time * 8) * 0.06;
        t.shinRRotX = 0.48;
        t.skirtScaleXZ = 1.26;
        t.skirtScaleY = 0.88;
        t.tailRootRotX = -0.16;
        t.tailCurlX = 0.28;
        t.tailSwayAmp = 0.04;
        t.earTiltX = -0.30;
        t.earTiltZ = 0.14;
        break;
      }

      case 'fall': {
        t.hipY = 0.86;
        t.spineRotX = -0.14;
        t.headRotX = 0.10;
        t.armLRotX = -0.38;
        t.armLRotZ = 1.12 + Math.sin(this.time * 9) * 0.08;
        t.forearmLRotX = -0.28;
        t.armRRotX = -0.38;
        t.armRRotZ = -1.12 - Math.sin(this.time * 9) * 0.08;
        t.forearmRRotX = -0.28;
        t.legLRotX = -0.18;
        t.shinLRotX = 0.44;
        t.legRRotX = 0.16;
        t.shinRRotX = 0.28;
        t.skirtScaleXZ = 1.22;
        t.skirtScaleY = 0.90;
        t.tailRootRotX = 0.44;
        t.tailCurlX = 0.22;
        t.tailSwayAmp = 0.20;
        t.tailSwayFreq = 5.6;
        t.earTiltX = 0.20;
        t.earTiltZ = 0.12;
        break;
      }

      case 'land': {
        t.hipY = 0.67;
        t.spineRotX = 0.28;
        t.headRotX = -0.20;
        t.armLRotZ = 0.76;
        t.armLRotX = 0.18;
        t.armRRotZ = -0.76;
        t.armRRotX = 0.18;
        t.legLRotX = -0.48;
        t.shinLRotX = 0.92;
        t.legRRotX = -0.48;
        t.shinRRotX = 0.92;
        t.skirtScaleXZ = 1.22;
        t.skirtScaleY = 0.86;
        t.tailRootRotX = -0.14;
        t.earTiltX = 0.10;
        t.earTiltZ = 0.20;
        break;
      }

      case 'spin_attack': {
        this.spinAngle += dt * 27.0;
        t.bodyRotY = this.spinAngle;
        t.hipY = 0.82;
        t.spineRotX = 0.06;
        t.armLRotZ = 1.48;
        t.forearmLRotX = 0.0;
        t.armRRotZ = -1.48;
        t.forearmRRotX = 0.0;
        t.legLRotZ = 0.15;
        t.legRRotZ = -0.15;
        t.shinLRotX = 0.16;
        t.shinRRotX = 0.16;
        t.skirtScaleXZ = 1.30;
        t.skirtScaleY = 0.82;
        t.tailRootRotX = 0.30;
        t.tailRootRotY = 0.36;
        t.tailCurlX = 0.10;
        t.tailSwayAmp = 0.05;
        t.earTiltX = -0.26;
        t.earTiltZ = 0.22;
        break;
      }

      case 'ground_pound': {
        t.hipY = 0.72;
        t.spineRotX = 0.44;
        t.headRotX = 0.28;
        t.armLRotX = -0.88;
        t.armLRotZ = 0.40;
        t.forearmLRotX = -0.62;
        t.armRRotX = -0.88;
        t.armRRotZ = -0.40;
        t.forearmRRotX = -0.62;
        t.legLRotX = -1.22;
        t.shinLRotX = 1.78;
        t.legRRotX = -1.22;
        t.shinRRotX = 1.78;
        t.skirtScaleXZ = 1.18;
        t.tailRootRotX = 0.84;
        t.tailCurlX = 0.3;
        t.earTiltX = -0.58; // ears pinned back tightly on dive slam!
        t.earTiltZ = 0.24;
        break;
      }

      case 'wall_slide': {
        // Unmistakable braced wall-slide pose with face angled toward the 2.5D camera!
        t.hipY = 0.78;
        t.spineRotX = -0.12;
        t.spineRotZ = 0.16;
        t.headRotY = camTurnFactor * 0.42;
        t.headRotX = -0.06;
        t.armLRotX = -1.52;
        t.armLRotZ = 0.32;
        t.forearmLRotX = -0.26;
        t.armRRotX = 0.22;
        t.armRRotZ = -0.78;
        t.forearmRRotX = -0.46;
        t.legLRotX = -0.52;
        t.shinLRotX = 0.88;
        t.legRRotX = 0.20;
        t.shinRRotX = 0.34;
        t.tailRootRotX = 0.14;
        t.tailRootRotZ = 0.30;
        t.earTiltX = -0.16;
        t.earTiltZ = 0.18;
        break;
      }

      case 'hurt': {
        t.hipY = 0.80;
        t.spineRotX = -0.34;
        t.spineRotZ = Math.sin(this.time * 24) * 0.08;
        t.headRotX = -0.24;
        t.headRotZ = 0.16;
        t.armLRotX = -0.52;
        t.armLRotZ = 1.08;
        t.armRRotX = -0.52;
        t.armRRotZ = -1.08;
        t.legLRotX = -0.32;
        t.shinLRotX = 0.56;
        t.legRRotX = 0.26;
        t.shinRRotX = 0.38;
        t.tailRootRotX = 0.35;
        t.tailSwayAmp = 0.36;
        t.tailSwayFreq = 12;
        t.earTiltX = 0.36;
        t.earTiltZ = 0.42;
        break;
      }

      case 'victory': {
        const hop = Math.abs(Math.sin(this.time * 5.2));
        t.hipY = 0.84 + hop * 0.14;
        t.hipRotY = Math.sin(this.time * 2.6) * 0.18;
        t.spineRotX = -0.10;
        t.headRotX = -0.08;
        t.headRotZ = Math.sin(this.time * 2.6) * 0.12;
        t.armLRotX = -2.45;
        t.armLRotZ = 0.52 + Math.sin(this.time * 8.0) * 0.18;
        t.forearmLRotX = -0.22;
        t.armRRotX = -0.35;
        t.armRRotZ = -0.82;
        t.forearmRRotX = -0.78;
        t.legLRotX = -hop * 0.32;
        t.shinLRotX = hop * 0.65 + 0.08;
        t.legRRotX = hop * 0.18;
        t.shinRRotX = 0.14;
        t.skirtScaleXZ = 1.06 + hop * 0.10;
        t.tailRootRotX = -0.12;
        t.tailCurlX = 0.32;
        t.tailSwayAmp = 0.42;
        t.tailSwayFreq = 6.2;
        t.earTiltX = -0.08;
        break;
      }
    }

    // --- Dynamic ear-perk on upward jump & ear-pin on fast dive ---
    if (!state.grounded && anim !== 'air_dash' && anim !== 'wall_slide' && anim !== 'hurt') {
      if (state.vel.y > 2.5) {
        const perk = Math.min(1, (state.vel.y - 2.5) / 11);
        t.earTiltX += perk * 0.20;
        t.earTiltZ -= perk * 0.10;
      } else if (state.vel.y < -8.0 && anim !== 'ground_pound') {
        const dive = Math.min(1, (-state.vel.y - 8.0) / 16);
        t.earTiltX -= dive * 0.56;
        t.earTiltZ += dive * 0.22;
      }
    }

    // --- Exponential smoothing ---
    const crisp = anim === 'spin_attack' || anim === 'roll_dash' || anim === 'air_dash' ? 24 : anim === 'skid' ? 20 : 15;
    const p = this.pose;
    p.hipY = expBlend(p.hipY, t.hipY, crisp, dt);
    p.hipX = expBlend(p.hipX, t.hipX, crisp, dt);
    p.hipRotX = expBlend(p.hipRotX, t.hipRotX, crisp, dt);
    p.hipRotY = expBlend(p.hipRotY, t.hipRotY, crisp, dt);
    p.hipRotZ = expBlend(p.hipRotZ, t.hipRotZ, crisp, dt);
    p.spineRotX = expBlend(p.spineRotX, t.spineRotX, crisp, dt);
    p.spineRotY = expBlend(p.spineRotY, t.spineRotY, crisp, dt);
    p.spineRotZ = expBlend(p.spineRotZ, t.spineRotZ, crisp, dt);
    p.headRotX = expBlend(p.headRotX, t.headRotX, crisp, dt);
    p.headRotY = expBlend(p.headRotY, t.headRotY, crisp, dt);
    p.headRotZ = expBlend(p.headRotZ, t.headRotZ, crisp, dt);
    p.armLRotX = expBlend(p.armLRotX, t.armLRotX, crisp, dt);
    p.armLRotY = expBlend(p.armLRotY, t.armLRotY, crisp, dt);
    p.armLRotZ = expBlend(p.armLRotZ, t.armLRotZ, crisp, dt);
    p.forearmLRotX = expBlend(p.forearmLRotX, t.forearmLRotX, crisp, dt);
    p.armRRotX = expBlend(p.armRRotX, t.armRRotX, crisp, dt);
    p.armRRotY = expBlend(p.armRRotY, t.armRRotY, crisp, dt);
    p.armRRotZ = expBlend(p.armRRotZ, t.armRRotZ, crisp, dt);
    p.forearmRRotX = expBlend(p.forearmRRotX, t.forearmRRotX, crisp, dt);
    p.legLRotX = expBlend(p.legLRotX, t.legLRotX, crisp, dt);
    p.legLRotZ = expBlend(p.legLRotZ, t.legLRotZ, crisp, dt);
    p.shinLRotX = expBlend(p.shinLRotX, t.shinLRotX, crisp, dt);
    p.legRRotX = expBlend(p.legRRotX, t.legRRotX, crisp, dt);
    p.legRRotZ = expBlend(p.legRRotZ, t.legRRotZ, crisp, dt);
    p.shinRRotX = expBlend(p.shinRRotX, t.shinRRotX, crisp, dt);
    p.skirtScaleXZ = expBlend(p.skirtScaleXZ, t.skirtScaleXZ, 10, dt);
    p.skirtScaleY = expBlend(p.skirtScaleY, t.skirtScaleY, 10, dt);
    p.tailRootRotX = expBlend(p.tailRootRotX, t.tailRootRotX, 12, dt);
    p.tailRootRotY = expBlend(p.tailRootRotY, t.tailRootRotY, 12, dt);
    p.tailRootRotZ = expBlend(p.tailRootRotZ, t.tailRootRotZ, 12, dt);
    p.tailCurlX = expBlend(p.tailCurlX, t.tailCurlX, 10, dt);
    p.earTiltX = expBlend(p.earTiltX, t.earTiltX, 12, dt);
    p.earTiltZ = expBlend(p.earTiltZ, t.earTiltZ, 12, dt);

    if (anim === 'spin_attack') {
      p.bodyRotY = this.spinAngle;
      p.bodyRotX = expBlend(p.bodyRotX, 0, 16, dt);
      p.bodyOffsetY = expBlend(p.bodyOffsetY, 0, 16, dt);
    } else if (anim === 'roll_dash' || anim === 'double_jump') {
      p.bodyRotX = t.bodyRotX;
      p.bodyRotY = expBlend(p.bodyRotY, 0, 16, dt);
      p.bodyOffsetY = expBlend(p.bodyOffsetY, t.bodyOffsetY, 18, dt);
    } else {
      const wrapPi = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
      p.bodyRotX = expBlend(wrapPi(p.bodyRotX), 0, 16, dt);
      p.bodyRotY = expBlend(wrapPi(p.bodyRotY), 0, 16, dt);
      p.bodyRotZ = expBlend(p.bodyRotZ, 0, 16, dt);
      p.bodyOffsetY = expBlend(p.bodyOffsetY, 0, 18, dt);
    }

    // --- Squash & stretch ---
    const sqY = Math.max(0.68, Math.min(1.34, stepSpring(this.squashSpring, 1, 220, 16, dt)));
    const sqXZ = 1 / Math.sqrt(sqY);
    rig.bodyPivot.scale.set(sqXZ, sqY, sqXZ);
    rig.bodyPivot.position.y = p.bodyOffsetY;
    rig.bodyPivot.rotation.set(p.bodyRotX, p.bodyRotY, p.bodyRotZ);

    // --- Apply joints ---
    rig.hips.position.set(p.hipX, p.hipY, 0);
    rig.hips.rotation.set(p.hipRotX, p.hipRotY, p.hipRotZ);
    rig.spine.rotation.set(p.spineRotX, p.spineRotY, p.spineRotZ);
    // Lively subtle ribcage breathing expansion
    const breathAmp = anim === 'idle' ? 0.022 : 0.012;
    rig.spine.scale.set(1 + breathe * breathAmp * 0.65, 1 + breathe * breathAmp, 1 + breathe * breathAmp * 0.9);
    rig.head.rotation.set(p.headRotX, p.headRotY, p.headRotZ);

    rig.armL.rotation.set(p.armLRotX, p.armLRotY, p.armLRotZ);
    rig.forearmL.rotation.x = p.forearmLRotX;
    rig.armR.rotation.set(p.armRRotX, p.armRRotY, p.armRRotZ);
    rig.forearmR.rotation.x = p.forearmRRotX;

    rig.legL.rotation.set(p.legLRotX, 0, p.legLRotZ);
    rig.shinL.rotation.x = p.shinLRotX;
    rig.legR.rotation.set(p.legRRotX, 0, p.legRRotZ);
    rig.shinR.rotation.x = p.shinRRotX;

    // Bouncy spring-driven pleated skirt flare reacting to jumps/falls/landings!
    const accY = (state.vel.y - this.lastVelY) / dt;
    this.lastVelY = state.vel.y;
    const skirtTarget = state.grounded
      ? 0
      : Math.max(-0.18, Math.min(0.28, -state.vel.y * 0.015));
    const skirtBounce = Math.max(-0.22, Math.min(0.34, stepSpring(this.skirtBounceSpring, skirtTarget, 145, 9.5, dt)));
    const accelFlare = Math.max(-0.08, Math.min(0.08, -accY * 0.0012));
    rig.skirtGroup.scale.set(
      Math.max(0.84, p.skirtScaleXZ + skirtBounce * 0.85 + accelFlare),
      Math.max(0.76, p.skirtScaleY - skirtBounce * 0.42),
      Math.max(0.84, p.skirtScaleXZ + skirtBounce * 0.85 + accelFlare),
    );

    // --- Secondary spring physics: silky hair & ahoge ---
    const velLagPitch = Math.max(-0.55, Math.min(0.65, state.vel.y * -0.024 + hSpeed * 0.04));
    const hairPitch = stepSpring(this.hairPitchSpring, velLagPitch + (anim === 'tail_glide' ? 0.35 : 0), 95, 10, dt);
    const hairRoll = stepSpring(
      this.hairRollSpring,
      Math.sin(this.time * 2.8) * 0.03 + p.hipRotZ * -0.7,
      80,
      9,
      dt,
    );

    rig.hairBackPanels.forEach((panel, idx) => {
      const wave = Math.sin(this.time * (anim === 'run' ? 8.5 : 2.6) - idx * 0.7) * (anim === 'run' ? 0.06 : 0.024);
      panel.rotation.x = 0.14 + hairPitch * (0.75 + idx * 0.22) + wave;
      panel.rotation.z = hairRoll * (0.8 + idx * 0.2);
    });
    rig.hairSideL.rotation.x = hairPitch * 0.32;
    rig.hairSideL.rotation.z = 0.06 + hairRoll * 0.45;
    rig.hairSideR.rotation.x = hairPitch * 0.32;
    rig.hairSideR.rotation.z = -0.06 + hairRoll * 0.45;

    const ahogeTarget = Math.sin(this.time * 4.2) * 0.08 + hSpeed * 0.035 - state.vel.y * 0.022;
    rig.ahoge.rotation.x = stepSpring(this.ahogeSpring, ahogeTarget, 120, 7, dt);

    // --- Independent fox ear twitches ---
    this.earTwitchTimerL -= dt;
    if (this.earTwitchTimerL <= 0) {
      this.earTwitchDurL = 0.16;
      this.earTwitchTimerL = 2.6 + Math.random() * 3.8;
    }
    this.earTwitchTimerR -= dt;
    if (this.earTwitchTimerR <= 0) {
      this.earTwitchDurR = 0.16;
      this.earTwitchTimerR = 2.9 + Math.random() * 4.2;
    }
    let twitchL = 0;
    if (this.earTwitchDurL > 0) {
      this.earTwitchDurL -= dt;
      twitchL = Math.sin((this.earTwitchDurL / 0.16) * Math.PI * 2) * 0.22;
    }
    let twitchR = 0;
    if (this.earTwitchDurR > 0) {
      this.earTwitchDurR -= dt;
      twitchR = Math.sin((this.earTwitchDurR / 0.16) * Math.PI * 2) * 0.22;
    }
    rig.earL.rotation.set(p.earTiltX - twitchL * 0.35, 0.08, -0.26 - p.earTiltZ - twitchL);
    rig.earR.rotation.set(p.earTiltX - twitchR * 0.35, -0.08, 0.26 + p.earTiltZ + twitchR);

    // --- Articulated 5-segment plush fox tail ---
    if (anim === 'tail_glide') {
      rig.tailRoot.rotation.set(p.tailRootRotX, 0, this.helicopterAngle);
    } else if (anim === 'spin_attack') {
      rig.tailRoot.rotation.set(p.tailRootRotX, p.tailRootRotY, 0);
    } else {
      rig.tailRoot.rotation.set(p.tailRootRotX, p.tailRootRotY, p.tailRootRotZ);
    }

    const baseSwayFreq = t.tailSwayFreq;
    const baseSwayAmp = t.tailSwayAmp;
    rig.tailSegments.forEach((seg, i) => {
      const lag = i * 0.55;
      const swayY = Math.sin(this.time * baseSwayFreq - lag) * baseSwayAmp * (0.65 + i * 0.22);
      const liftX =
        p.tailCurlX +
        Math.cos(this.time * baseSwayFreq * 0.7 - lag) * 0.045 +
        (anim === 'tail_glide' ? 0.0 : Math.max(-0.22, Math.min(0.22, state.vel.y * -0.012)));

      const springYaw = stepSpring(this.tailYawSprings[i], swayY, 75 - i * 8, 8.5, dt);
      const springPitch = stepSpring(this.tailPitchSprings[i], liftX, 85 - i * 8, 9.0, dt);

      if (anim === 'tail_glide') {
        seg.rotation.set(i === 0 ? 0.55 : 0.14, springYaw * 0.2, 0);
      } else if (anim === 'air_dash') {
        const dashFlutter = Math.sin(this.time * 28 - i * 1.1) * 0.04;
        seg.rotation.set(0.02 + dashFlutter * 0.6, dashFlutter, 0);
      } else {
        seg.rotation.set(springPitch, springYaw, 0);
      }
    });

    // --- Glowing emissive spin vortex ribbon cone ---
    const targetVortex = anim === 'spin_attack' ? 1 : anim === 'tail_glide' ? 0.44 : 0;
    this.vortexOpacity = expBlend(this.vortexOpacity, targetVortex, 18, dt);
    rig.spinVortex.visible = this.vortexOpacity > 0.02;
    if (rig.spinVortex.visible) {
      rig.spinVortex.rotation.y += dt * (anim === 'spin_attack' ? 19 : 11);
      const vScale = anim === 'tail_glide' ? 0.72 : 1.0 + Math.sin(this.time * 28) * 0.06;
      rig.spinVortex.scale.set(vScale, anim === 'tail_glide' ? 0.55 : 1.0, vScale);
      rig.spinVortex.position.y = anim === 'tail_glide' ? 1.05 : 0.85;
      rig.spinVortex.traverse((child) => {
        if ('material' in child) {
          const mat = (child as THREE.Mesh).material as THREE.MeshBasicMaterial;
          if (mat && 'opacity' in mat) {
            mat.opacity = this.vortexOpacity * (mat.userData.baseOpacity ?? 0.72);
          }
        }
      });
    }

    // --- Spirit Shield Aura & Floating Fox-Spirit Charm ---
    rig.shieldAura.visible = state.hasShield;
    rig.shieldCharm.visible = state.hasShield;
    if (state.hasShield) {
      rig.shieldAura.rotation.y += dt * 0.9;
      const pulse = 1 + Math.sin(this.time * 4.5) * 0.035;
      rig.shieldAura.scale.setScalar(pulse);
      const charmAng = this.time * 2.1;
      rig.shieldCharm.position.set(
        Math.cos(charmAng) * 0.76,
        1.15 + Math.sin(this.time * 3.8) * 0.14,
        Math.sin(charmAng) * 0.76,
      );
      rig.shieldCharm.rotation.y = -charmAng + Math.PI * 0.5;
      rig.shieldCharm.rotation.z = Math.sin(this.time * 4.2) * 0.18;
    }

    // --- Warm Golden ¡Fiebre Kitsune! Shimmer Aura ---
    const targetFever = state.feverTimer > 0 ? 1 : 0;
    this.feverOpacity = expBlend(this.feverOpacity, targetFever, 10, dt);
    rig.feverAuraGroup.visible = this.feverOpacity > 0.02;
    if (rig.feverAuraGroup.visible) {
      const pulse = 1 + Math.sin(this.time * 9.0) * 0.048;
      rig.feverAuraGroup.scale.set(pulse, 1 + Math.sin(this.time * 6.5) * 0.03, pulse);
      const cylMat = rig.feverCylinder.material as THREE.MeshBasicMaterial;
      cylMat.opacity = this.feverOpacity * (0.48 + Math.sin(this.time * 12.0) * 0.12);
      if (cylMat.map) {
        cylMat.map.offset.y -= dt * 1.45;
        cylMat.map.offset.x += dt * 0.22;
      }
      rig.feverCylinder.rotation.y += dt * 1.8;

      const rMatA = rig.feverRingA.material as THREE.MeshBasicMaterial;
      rMatA.opacity = this.feverOpacity * 0.78;
      rig.feverRingA.rotation.z += dt * 3.4;
      rig.feverRingA.rotation.x = Math.PI * 0.5 + Math.sin(this.time * 4.2) * 0.28;
      rig.feverRingA.position.y = 0.76 + Math.sin(this.time * 5.2) * 0.14;

      const rMatB = rig.feverRingB.material as THREE.MeshBasicMaterial;
      rMatB.opacity = this.feverOpacity * 0.68;
      rig.feverRingB.rotation.z -= dt * 2.8;
      rig.feverRingB.rotation.x = Math.PI * 0.5 - Math.cos(this.time * 3.6) * 0.34;
      rig.feverRingB.position.y = 1.12 + Math.cos(this.time * 4.8) * 0.14;
    }

    // --- Auto-blink & facial expression selection ---
    let desiredExpr: FaceExpression = 'happy';
    if (this.expressionOverride) {
      desiredExpr = this.expressionOverride;
    } else if (anim === 'hurt') {
      desiredExpr = 'hurt';
    } else if (
      anim === 'spin_attack' ||
      anim === 'roll_dash' ||
      anim === 'air_dash' ||
      anim === 'skid' ||
      anim === 'ground_pound' ||
      anim === 'wall_slide'
    ) {
      desiredExpr = 'determined';
    } else {
      if (this.blinkRemaining > 0) {
        this.blinkRemaining -= dt;
        desiredExpr = 'blink';
      } else {
        this.blinkCountdown -= dt;
        if (this.blinkCountdown <= 0) {
          this.blinkRemaining = 0.13;
          this.blinkCountdown = 2.5 + Math.random() * 2.0;
          desiredExpr = 'blink';
        } else {
          desiredExpr = 'happy';
        }
      }
    }

    if (desiredExpr !== this.currentExpression) {
      this.currentExpression = desiredExpr;
      onExpressionChange(desiredExpr);
    }
  }
}
