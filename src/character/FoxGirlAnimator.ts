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
    armLRotZ: 0.24,
    forearmLRotX: -0.18,
    armRRotX: 0,
    armRRotY: 0,
    armRRotZ: -0.24,
    forearmRRotX: -0.18,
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
    tailRootRotX: -0.22,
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

  // Squash & stretch elastic spring (1 = neutral; >1 stretches Y and squashes XZ)
  private squashSpring: Spring1D = { value: 1, vel: 0 };

  // Secondary hair/ahoge/tail springs
  private hairPitchSpring: Spring1D = { value: 0, vel: 0 };
  private hairRollSpring: Spring1D = { value: 0, vel: 0 };
  private ahogeSpring: Spring1D = { value: 0, vel: 0 };
  private tailYawSprings: Spring1D[] = Array.from({ length: 5 }, () => ({ value: 0, vel: 0 }));
  private tailPitchSprings: Spring1D[] = Array.from({ length: 5 }, () => ({ value: 0, vel: 0 }));

  // Ear twitch timers
  private earTwitchTimerL = 1.8;
  private earTwitchTimerR = 3.1;
  private earTwitchDurL = 0;
  private earTwitchDurR = 0;

  // Auto-blink state (every 2.5 - 4.5s)
  private blinkCountdown = 2.9;
  private blinkRemaining = 0;
  private expressionOverride: FaceExpression | null = null;
  private currentExpression: FaceExpression = 'happy';

  // Persistent pose buffer (avoids allocations per frame)
  private readonly pose: PoseTarget = defaultPose();
  private readonly target: PoseTarget = defaultPose();

  // Vortex & shield visual intensity
  private vortexOpacity = 0;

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

    // --- Detect state transitions for elastic squash & stretch ---
    if (anim !== this.lastAnim) {
      if (anim === 'jump') {
        this.squashSpring.value = 1.24;
        this.squashSpring.vel = 2.2;
      } else if (anim === 'double_jump') {
        this.squashSpring.value = 1.28;
        this.squashSpring.vel = 2.8;
        this.rollAngle = 0;
      } else if (anim === 'land') {
        this.squashSpring.value = 0.72;
        this.squashSpring.vel = -1.6;
      } else if (anim === 'ground_pound') {
        this.squashSpring.value = 1.26;
        this.squashSpring.vel = 1.8;
      } else if (anim === 'roll_dash') {
        this.rollAngle = 0;
        this.squashSpring.value = 0.84;
      } else if (anim === 'spin_attack') {
        this.spinAngle = 0;
      } else if (anim === 'hurt') {
        this.squashSpring.value = 0.8;
        this.squashSpring.vel = -2.0;
      } else if (anim === 'victory') {
        this.squashSpring.value = 1.18;
        this.squashSpring.vel = 2.0;
      }
      this.lastAnim = anim;
    }

    // Extra impact squash when touching down from fast fall
    if (!this.lastGrounded && state.grounded) {
      const impact = Math.min(1, Math.abs(state.vel.y) / 24);
      this.squashSpring.value = Math.min(this.squashSpring.value, 0.82 - impact * 0.16);
      this.squashSpring.vel = -1.8 - impact * 2.2;
    }
    this.lastGrounded = state.grounded;

    // --- Advance locomotion phase ---
    if (anim === 'walk') {
      this.cyclePhase += dt * (6.2 + speedRatio * 3.0);
    } else if (anim === 'run') {
      this.cyclePhase += dt * (10.5 + speedRatio * 3.8);
    } else if (anim === 'victory') {
      this.cyclePhase += dt * 4.5;
    } else {
      this.cyclePhase += dt * 2.4;
    }

    // --- Build target pose for all 14 AnimStates ---
    const t = this.target;
    const breathe = Math.sin(this.time * 2.4);
    const s = Math.sin(this.cyclePhase);
    const c = Math.cos(this.cyclePhase);

    // Reset baseline
    t.hipY = 0.84;
    t.hipX = 0;
    t.hipRotX = 0;
    t.hipRotY = 0;
    t.hipRotZ = 0;
    t.spineRotX = 0;
    t.spineRotY = 0;
    t.spineRotZ = 0;
    t.headRotX = 0;
    t.headRotY = 0;
    t.headRotZ = 0;
    t.armLRotX = 0.04;
    t.armLRotY = 0;
    t.armLRotZ = 0.28;
    t.forearmLRotX = -0.22;
    t.armRRotX = 0.04;
    t.armRRotY = 0;
    t.armRRotZ = -0.28;
    t.forearmRRotX = -0.22;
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
    t.tailRootRotX = -0.24;
    t.tailRootRotY = 0;
    t.tailRootRotZ = 0;
    t.tailCurlX = 0.24;
    t.tailSwayAmp = 0.16;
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
        t.headRotY = Math.sin(this.time * 0.65) * 0.08;
        t.headRotZ = Math.sin(this.time * 0.9) * 0.035;
        t.armLRotZ = 0.30 + breathe * 0.035;
        t.armRRotZ = -0.30 - breathe * 0.035;
        t.armLRotX = 0.06 + Math.sin(this.time * 1.4) * 0.04;
        t.armRRotX = 0.06 - Math.sin(this.time * 1.4) * 0.04;
        t.forearmLRotX = -0.34;
        t.forearmRRotX = -0.34;
        t.legLRotX = -0.02;
        t.legRRotX = 0.02;
        t.tailSwayAmp = 0.22;
        t.tailSwayFreq = 2.0;
        break;
      }

      case 'walk': {
        const bounce = Math.abs(s);
        t.hipY = 0.825 + bounce * 0.032;
        t.hipRotY = s * 0.12;
        t.hipRotZ = s * 0.045;
        t.spineRotX = 0.09;
        t.spineRotY = -s * 0.14;
        t.headRotX = -0.06;
        t.headRotY = s * 0.06;
        t.legLRotX = -s * 0.56;
        t.shinLRotX = Math.max(0.06, -s * 0.22 + 0.22 + Math.max(0, c) * 0.34);
        t.legRRotX = s * 0.56;
        t.shinRRotX = Math.max(0.06, s * 0.22 + 0.22 + Math.max(0, -c) * 0.34);
        t.armLRotX = s * 0.48;
        t.armLRotZ = 0.30;
        t.forearmLRotX = -0.42 - Math.max(0, -s * 0.24);
        t.armRRotX = -s * 0.48;
        t.armRRotZ = -0.30;
        t.forearmRRotX = -0.42 - Math.max(0, s * 0.24);
        t.skirtScaleXZ = 1.03 + bounce * 0.04;
        t.tailRootRotX = -0.36;
        t.tailCurlX = 0.2;
        t.tailSwayAmp = 0.24;
        t.tailSwayFreq = 4.6;
        t.earTiltX = -0.06;
        break;
      }

      case 'run': {
        const bounce = Math.abs(s);
        t.hipY = 0.81 + bounce * 0.065;
        t.hipRotY = s * 0.20;
        t.hipRotZ = s * 0.055;
        t.spineRotX = 0.26;
        t.spineRotY = -s * 0.22;
        t.headRotX = -0.20;
        t.headRotY = s * 0.08;
        t.legLRotX = -s * 0.96;
        t.shinLRotX = Math.max(0.10, 0.38 - s * 0.18 + Math.max(0, c) * 0.72);
        t.legRRotX = s * 0.96;
        t.shinRRotX = Math.max(0.10, 0.38 + s * 0.18 + Math.max(0, -c) * 0.72);
        // Cute energetic anime dash arm swing
        t.armLRotX = s * 0.78 - 0.1;
        t.armLRotZ = 0.42;
        t.forearmLRotX = -0.82;
        t.armRRotX = -s * 0.78 - 0.1;
        t.armRRotZ = -0.42;
        t.forearmRRotX = -0.82;
        t.skirtScaleXZ = 1.08 + bounce * 0.07;
        t.tailRootRotX = -0.10;
        t.tailCurlX = 0.08;
        t.tailSwayAmp = 0.18;
        t.tailSwayFreq = 7.4;
        t.earTiltX = -0.24;
        t.earTiltZ = 0.08;
        break;
      }

      case 'roll_dash': {
        this.rollAngle += dt * 15.5;
        t.hipY = 0.60;
        t.bodyOffsetY = 0.56;
        t.bodyRotX = this.rollAngle;
        t.spineRotX = 0.78;
        t.headRotX = 0.55;
        t.legLRotX = -1.3;
        t.shinLRotX = 1.6;
        t.legRRotX = -1.3;
        t.shinRRotX = 1.6;
        t.armLRotX = -0.9;
        t.armLRotZ = 0.2;
        t.forearmLRotX = -1.1;
        t.armRRotX = -0.9;
        t.armRRotZ = -0.2;
        t.forearmRRotX = -1.1;
        t.tailRootRotX = -0.95;
        t.tailCurlX = 0.45;
        t.tailSwayAmp = 0.08;
        t.earTiltX = -0.5;
        break;
      }

      case 'jump': {
        t.hipY = 0.87;
        t.spineRotX = -0.06;
        t.headRotX = -0.10;
        t.armLRotX = -0.62;
        t.armLRotZ = 0.66;
        t.forearmLRotX = -0.45;
        t.armRRotX = 0.18;
        t.armRRotZ = -0.58;
        t.forearmRRotX = -0.32;
        t.legLRotX = -0.48;
        t.shinLRotX = 0.82;
        t.legRRotX = 0.30;
        t.shinRRotX = 0.38;
        t.skirtScaleXZ = 1.12;
        t.skirtScaleY = 0.94;
        t.tailRootRotX = -0.55;
        t.tailCurlX = 0.18;
        t.tailSwayAmp = 0.14;
        t.earTiltX = -0.18;
        break;
      }

      case 'double_jump': {
        this.rollAngle += dt * 13.0;
        t.hipY = 0.84;
        t.bodyOffsetY = 0.72;
        t.bodyRotX = Math.min(this.rollAngle, Math.PI * 2);
        t.spineRotX = 0.48;
        t.headRotX = 0.32;
        t.armLRotZ = 0.9;
        t.armRRotZ = -0.9;
        t.legLRotX = -0.82;
        t.shinLRotX = 1.25;
        t.legRRotX = -0.65;
        t.shinRRotX = 1.1;
        t.skirtScaleXZ = 1.18;
        t.tailRootRotX = -0.2;
        t.tailCurlX = 0.35;
        t.earTiltX = -0.32;
        break;
      }

      case 'tail_glide': {
        // Helicopter fluffy fox tail glide!
        this.helicopterAngle += dt * 20.0;
        t.hipY = 0.82 + Math.sin(this.time * 10) * 0.025;
        t.spineRotX = 0.22;
        t.headRotX = -0.22;
        t.armLRotX = 0.0;
        t.armLRotZ = 1.28;
        t.forearmLRotX = -0.12;
        t.armRRotX = 0.0;
        t.armRRotZ = -1.28;
        t.forearmRRotX = -0.12;
        t.legLRotX = 0.22 + Math.sin(this.time * 8) * 0.06;
        t.shinLRotX = 0.36;
        t.legRRotX = -0.12 - Math.sin(this.time * 8) * 0.06;
        t.shinRRotX = 0.48;
        t.skirtScaleXZ = 1.24;
        t.skirtScaleY = 0.88;
        // Propeller windmill fox tail right behind Kira's back!
        t.tailRootRotX = -0.18;
        t.tailCurlX = 0.26;
        t.tailSwayAmp = 0.04;
        t.earTiltX = -0.28;
        t.earTiltZ = 0.14;
        break;
      }

      case 'fall': {
        t.hipY = 0.86;
        t.spineRotX = -0.14;
        t.headRotX = 0.10;
        t.armLRotX = -0.36;
        t.armLRotZ = 1.06 + Math.sin(this.time * 9) * 0.08;
        t.forearmLRotX = -0.28;
        t.armRRotX = -0.36;
        t.armRRotZ = -1.06 - Math.sin(this.time * 9) * 0.08;
        t.forearmRRotX = -0.28;
        t.legLRotX = -0.16;
        t.shinLRotX = 0.42;
        t.legRRotX = 0.14;
        t.shinRRotX = 0.26;
        t.skirtScaleXZ = 1.20;
        t.skirtScaleY = 0.90;
        t.tailRootRotX = 0.42;
        t.tailCurlX = 0.22;
        t.tailSwayAmp = 0.20;
        t.tailSwayFreq = 5.5;
        t.earTiltX = 0.18;
        t.earTiltZ = 0.12;
        break;
      }

      case 'land': {
        t.hipY = 0.68;
        t.spineRotX = 0.26;
        t.headRotX = -0.18;
        t.armLRotZ = 0.72;
        t.armLRotX = 0.18;
        t.armRRotZ = -0.72;
        t.armRRotX = 0.18;
        t.legLRotX = -0.45;
        t.shinLRotX = 0.88;
        t.legRRotX = -0.45;
        t.shinRRotX = 0.88;
        t.skirtScaleXZ = 1.22;
        t.skirtScaleY = 0.86;
        t.tailRootRotX = -0.15;
        t.earTiltX = 0.10;
        t.earTiltZ = 0.18;
        break;
      }

      case 'spin_attack': {
        this.spinAngle += dt * 26.0;
        t.bodyRotY = this.spinAngle;
        t.hipY = 0.82;
        t.spineRotX = 0.06;
        t.armLRotZ = 1.46;
        t.forearmLRotX = 0.0;
        t.armRRotZ = -1.46;
        t.forearmRRotX = 0.0;
        t.legLRotZ = 0.14;
        t.legRRotZ = -0.14;
        t.shinLRotX = 0.16;
        t.shinRRotX = 0.16;
        t.skirtScaleXZ = 1.28;
        t.skirtScaleY = 0.84;
        // Tail streams high & wide horizontally during spin!
        t.tailRootRotX = 0.28;
        t.tailRootRotY = 0.35;
        t.tailCurlX = 0.08;
        t.tailSwayAmp = 0.05;
        t.earTiltX = -0.26;
        t.earTiltZ = 0.22;
        break;
      }

      case 'ground_pound': {
        t.hipY = 0.72;
        t.spineRotX = 0.42;
        t.headRotX = 0.28;
        t.armLRotX = -0.85;
        t.armLRotZ = 0.38;
        t.forearmLRotX = -0.6;
        t.armRRotX = -0.85;
        t.armRRotZ = -0.38;
        t.forearmRRotX = -0.6;
        t.legLRotX = -1.18;
        t.shinLRotX = 1.75;
        t.legRRotX = -1.18;
        t.shinRRotX = 1.75;
        t.skirtScaleXZ = 1.18;
        t.tailRootRotX = 0.82;
        t.tailCurlX = 0.3;
        t.earTiltX = 0.34;
        t.earTiltZ = 0.18;
        break;
      }

      case 'wall_slide': {
        t.hipY = 0.80;
        t.spineRotX = -0.10;
        t.spineRotZ = 0.14;
        t.headRotY = -0.35;
        t.headRotX = -0.06;
        t.armLRotX = -1.35;
        t.armLRotZ = 0.35;
        t.forearmLRotX = -0.3;
        t.armRRotX = 0.18;
        t.armRRotZ = -0.68;
        t.forearmRRotX = -0.45;
        t.legLRotX = -0.36;
        t.shinLRotX = 0.62;
        t.legRRotX = 0.18;
        t.shinRRotX = 0.28;
        t.tailRootRotX = 0.12;
        t.tailRootRotZ = 0.26;
        t.earTiltX = -0.14;
        t.earTiltZ = 0.16;
        break;
      }

      case 'hurt': {
        t.hipY = 0.80;
        t.spineRotX = -0.32;
        t.spineRotZ = Math.sin(this.time * 24) * 0.08;
        t.headRotX = -0.24;
        t.headRotZ = 0.16;
        t.armLRotX = -0.5;
        t.armLRotZ = 1.05;
        t.armRRotX = -0.5;
        t.armRRotZ = -1.05;
        t.legLRotX = -0.3;
        t.shinLRotX = 0.52;
        t.legRRotX = 0.26;
        t.shinRRotX = 0.38;
        t.tailRootRotX = 0.35;
        t.tailSwayAmp = 0.35;
        t.tailSwayFreq = 12;
        t.earTiltX = 0.35;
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
        // Cute joyful wave / cheer!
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

    // --- Exponential smoothing toward target pose ---
    const crisp = anim === 'spin_attack' || anim === 'roll_dash' ? 22 : 14;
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

    // Body spin/flip rotation: snap directly during active spinning states, smoothly decay otherwise
    if (anim === 'spin_attack') {
      p.bodyRotY = this.spinAngle;
      p.bodyRotX = expBlend(p.bodyRotX, 0, 16, dt);
      p.bodyOffsetY = expBlend(p.bodyOffsetY, 0, 16, dt);
    } else if (anim === 'roll_dash' || anim === 'double_jump') {
      p.bodyRotX = t.bodyRotX;
      p.bodyRotY = expBlend(p.bodyRotY, 0, 16, dt);
      p.bodyOffsetY = expBlend(p.bodyOffsetY, t.bodyOffsetY, 18, dt);
    } else {
      // Smooth wrap back to nearest 0
      p.bodyRotX = expBlend(p.bodyRotX % (Math.PI * 2), 0, 16, dt);
      p.bodyRotY = expBlend(p.bodyRotY % (Math.PI * 2), 0, 16, dt);
      p.bodyRotZ = expBlend(p.bodyRotZ, 0, 16, dt);
      p.bodyOffsetY = expBlend(p.bodyOffsetY, 0, 18, dt);
    }

    // --- Squash & stretch ---
    const sqY = Math.max(0.66, Math.min(1.36, stepSpring(this.squashSpring, 1, 220, 16, dt)));
    const sqXZ = 1 / Math.sqrt(sqY);
    rig.bodyPivot.scale.set(sqXZ, sqY, sqXZ);
    rig.bodyPivot.position.y = p.bodyOffsetY;
    rig.bodyPivot.rotation.set(p.bodyRotX, p.bodyRotY, p.bodyRotZ);
    rig.bodyPivot.position.y -= Math.sin(p.bodyRotX) * 0.0; // pivot centered cleanly

    // --- Apply joints ---
    rig.hips.position.set(p.hipX, p.hipY, 0);
    rig.hips.rotation.set(p.hipRotX, p.hipRotY, p.hipRotZ);
    rig.spine.rotation.set(p.spineRotX, p.spineRotY, p.spineRotZ);
    rig.head.rotation.set(p.headRotX, p.headRotY, p.headRotZ);

    rig.armL.rotation.set(p.armLRotX, p.armLRotY, p.armLRotZ);
    rig.forearmL.rotation.x = p.forearmLRotX;
    rig.armR.rotation.set(p.armRRotX, p.armRRotY, p.armRRotZ);
    rig.forearmR.rotation.x = p.forearmRRotX;

    rig.legL.rotation.set(p.legLRotX, 0, p.legLRotZ);
    rig.shinL.rotation.x = p.shinLRotX;
    rig.legR.rotation.set(p.legRRotX, 0, p.legRRotZ);
    rig.shinR.rotation.x = p.shinRRotX;

    rig.skirtGroup.scale.set(p.skirtScaleXZ, p.skirtScaleY, p.skirtScaleXZ);

    // --- Secondary Spring Physics: Hair, Side Locks & Ahoge ---
    const velLagPitch = Math.max(-0.55, Math.min(0.65, state.vel.y * -0.025 + hSpeed * 0.042));
    const hairPitch = stepSpring(this.hairPitchSpring, velLagPitch + (anim === 'tail_glide' ? 0.35 : 0), 95, 10, dt);
    const hairRoll = stepSpring(
      this.hairRollSpring,
      Math.sin(this.time * 2.8) * 0.03 + p.hipRotZ * -0.7,
      80,
      9,
      dt,
    );

    rig.hairBackPanels.forEach((panel, idx) => {
      const wave = Math.sin(this.time * (anim === 'run' ? 8.5 : 2.6) - idx * 0.7) * (anim === 'run' ? 0.06 : 0.025);
      panel.rotation.x = 0.14 + hairPitch * (0.75 + idx * 0.25) + wave;
      panel.rotation.z = hairRoll * (0.8 + idx * 0.2);
    });
    rig.hairSideL.rotation.x = hairPitch * 0.35;
    rig.hairSideL.rotation.z = 0.08 + hairRoll * 0.5;
    rig.hairSideR.rotation.x = hairPitch * 0.35;
    rig.hairSideR.rotation.z = -0.08 + hairRoll * 0.5;

    const ahogeTarget = Math.sin(this.time * 4.2) * 0.08 + hSpeed * 0.035 - state.vel.y * 0.022;
    rig.ahoge.rotation.x = stepSpring(this.ahogeSpring, ahogeTarget, 120, 7, dt);

    // --- Independent Fox Ear Twitches ---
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

    // --- Articulated 5-Segment Ultra-Fluffy Fox Tail ---
    if (anim === 'tail_glide') {
      // Dramatic kitsune propeller windmill spin behind Kira!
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
      } else {
        seg.rotation.set(springPitch, springYaw, 0);
      }
    });

    // --- Spin Vortex Ribbon Cone ---
    const targetVortex = anim === 'spin_attack' ? 1 : anim === 'tail_glide' ? 0.42 : 0;
    this.vortexOpacity = expBlend(this.vortexOpacity, targetVortex, 18, dt);
    rig.spinVortex.visible = this.vortexOpacity > 0.02;
    if (rig.spinVortex.visible) {
      rig.spinVortex.rotation.y += dt * (anim === 'spin_attack' ? 18 : 11);
      const vScale = anim === 'tail_glide' ? 0.72 : 1.0 + Math.sin(this.time * 28) * 0.06;
      rig.spinVortex.scale.set(vScale, anim === 'tail_glide' ? 0.55 : 1.0, vScale);
      rig.spinVortex.position.y = anim === 'tail_glide' ? 1.05 : 0.85;
      rig.spinVortex.traverse((child) => {
        if ('material' in child) {
          const mat = (child as THREE.Mesh).material as THREE.MeshBasicMaterial;
          if (mat && 'opacity' in mat) {
            mat.opacity = this.vortexOpacity * (mat.userData.baseOpacity ?? 0.65);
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

    // --- Auto-blink & facial expression selection ---
    let desiredExpr: FaceExpression = 'happy';
    if (this.expressionOverride) {
      desiredExpr = this.expressionOverride;
    } else if (anim === 'hurt') {
      desiredExpr = 'hurt';
    } else if (anim === 'spin_attack' || anim === 'roll_dash' || anim === 'ground_pound' || anim === 'wall_slide') {
      desiredExpr = 'determined';
    } else {
      // Automatic natural blink every 2.5 - 4.5s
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
