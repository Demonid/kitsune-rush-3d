import * as THREE from 'three';
import type { CameraZoneDef, Vec3 } from '../types';

const SIDE_FOV = 38;
const SIDE_Z = 15.0;
const SIDE_Z_ZOOM_OUT = 19.5;
const SIDE_Y_OFFSET = 2.3;
const LOOK_Y_OFFSET = 1.2;
const HALF_DEADZONE_X = 2.4; // 4.8m horizontal deadzone where Kira turns freely with ZERO camera movement
const LEAD_X = 3.8;          // 1.4m forward look-ahead past the deadzone edge once committed
const COMMIT_PUSH_X = 1.2;   // distance pushed past opposite edge before smooth lead flips
const VERTICAL_DEADZONE = 1.35;

export class CameraController {
  public readonly camera: THREE.PerspectiveCamera;
  private currentPos = new THREE.Vector3(0, 3.0, SIDE_Z);
  private currentLook = new THREE.Vector3(1.4, 1.2, 0);
  private anchorY = 0;
  private boxCenterX = 0;
  private targetLeadX = LEAD_X;
  private smoothLeadX = LEAD_X;
  private commitPushX = 0;
  private currentZ = SIDE_Z;

  private peekX = 0;
  private peekY = 0;
  private shakeEnabled = true;
  private shakeTimer = 0;
  private shakeDuration = 0.001;
  private shakeIntensity = 0;
  private bossIntroTimer = 0;
  private bossIntroDuration = 0.75;
  private bossIntroCenter: Vec3 | null = null;
  private baseFov = SIDE_FOV;
  private targetFov = SIDE_FOV;
  private currentFov = SIDE_FOV;
  private fovPunchTimer = 0;

  private tempDesiredPos = new THREE.Vector3();
  private tempDesiredLook = new THREE.Vector3();

  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(this.baseFov, Math.max(0.5, aspect), 0.35, 360);
    this.camera.position.copy(this.currentPos);
    this.camera.lookAt(this.currentLook);
  }

  public setAspect(aspect: number): void {
    this.camera.aspect = Math.max(0.5, aspect);
    this.camera.updateProjectionMatrix();
  }

  public getOrbitYaw(): number {
    return 0;
  }

  public getMode(): 'behind' | 'side' | 'angled' {
    return 'side';
  }

  public setShakeEnabled(enabled: boolean): void {
    this.shakeEnabled = enabled;
    if (!enabled) {
      this.shakeTimer = 0;
      this.shakeIntensity = 0;
    }
  }

  public triggerBossIntro(center: Vec3, duration = 0.75): void {
    this.bossIntroCenter = { x: center.x, y: center.y, z: 0 };
    this.bossIntroDuration = Math.max(0.25, duration);
    this.bossIntroTimer = this.bossIntroDuration;
    this.punchFov(-2.8, duration * 0.85);
  }

  public addShake(intensity: number, duration: number): void {
    if (!this.shakeEnabled) return;
    if (intensity >= this.shakeIntensity * (this.shakeTimer / Math.max(0.001, this.shakeDuration))) {
      this.shakeIntensity = Math.min(1.4, intensity);
      this.shakeDuration = Math.max(0.05, duration);
      this.shakeTimer = this.shakeDuration;
    }
  }

  public punchFov(deltaFov: number, duration = 0.28): void {
    this.targetFov = THREE.MathUtils.clamp(this.baseFov + deltaFov, 33, 50);
    this.fovPunchTimer = Math.max(this.fovPunchTimer, duration);
  }

  public snapTo(playerPos: Vec3, _zones: CameraZoneDef[] = []): void {
    this.anchorY = playerPos.y;
    this.boxCenterX = playerPos.x - HALF_DEADZONE_X;
    this.targetLeadX = LEAD_X;
    this.smoothLeadX = LEAD_X;
    this.commitPushX = 0;
    this.currentZ = SIDE_Z;
    this.peekX = 0;
    this.peekY = 0;
    this.bossIntroTimer = 0;
    this.bossIntroCenter = null;
    this.currentFov = SIDE_FOV;
    this.targetFov = SIDE_FOV;
    this.camera.fov = SIDE_FOV;
    this.camera.updateProjectionMatrix();

    const focusX = this.boxCenterX + this.smoothLeadX;
    this.currentPos.set(
      focusX,
      this.anchorY + SIDE_Y_OFFSET,
      this.currentZ
    );
    this.currentLook.set(
      focusX,
      this.anchorY + LOOK_Y_OFFSET,
      0
    );
    this.camera.position.copy(this.currentPos);
    this.camera.lookAt(this.currentLook);
  }

  public updateShowcase(time: number, center: Vec3 = { x: 0, y: 1.15, z: 0 }): void {
    const angle = Math.sin(time * 0.24) * 0.24;
    const radius = 5.85;
    // Frame Kira comfortably on the RIGHT side so left Title card leaves diorama open
    const targetOffsetX = -0.82;
    const camX = center.x + targetOffsetX + Math.sin(angle) * radius;
    const camZ = center.z + Math.cos(angle) * radius;
    const camY = center.y + 0.36 + Math.sin(time * 0.45) * 0.08;

    this.camera.position.set(camX, camY, camZ);
    this.camera.lookAt(center.x + targetOffsetX, center.y + 0.32, center.z);
    if (Math.abs(this.camera.fov - 38) > 0.1) {
      this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, 38, 0.12);
      this.camera.updateProjectionMatrix();
    }
  }

  public updateGameplay(
    dt: number,
    playerPos: Vec3,
    _playerVel: Vec3,
    _zones: CameraZoneDef[],
    camInputX: number,
    camInputY: number,
    bossCenter?: Vec3 | null,
    zoomOut = false
  ): void {
    // Super Mario World / DKC style horizontal deadzone window:
    // Kira can turn left/right freely inside the window with ZERO camera whip.
    if (playerPos.x > this.boxCenterX + HALF_DEADZONE_X) {
      const push = playerPos.x - (this.boxCenterX + HALF_DEADZONE_X);
      this.boxCenterX = playerPos.x - HALF_DEADZONE_X;
      this.commitPushX = Math.max(0, this.commitPushX) + push;
      if (this.commitPushX >= COMMIT_PUSH_X) {
        this.targetLeadX = LEAD_X;
      }
    } else if (playerPos.x < this.boxCenterX - HALF_DEADZONE_X) {
      const push = this.boxCenterX - HALF_DEADZONE_X - playerPos.x;
      this.boxCenterX = playerPos.x + HALF_DEADZONE_X;
      this.commitPushX = Math.min(0, this.commitPushX) - push;
      if (this.commitPushX <= -COMMIT_PUSH_X) {
        this.targetLeadX = -LEAD_X;
      }
    }

    this.smoothLeadX = THREE.MathUtils.lerp(
      this.smoothLeadX,
      this.targetLeadX,
      1 - Math.exp(-dt * 2.1)
    );

    // Gentle vertical deadzone so tiny hops don't jitter camera
    const dy = playerPos.y - this.anchorY;
    if (dy > VERTICAL_DEADZONE) {
      this.anchorY = playerPos.y - VERTICAL_DEADZONE;
    } else if (dy < -VERTICAL_DEADZONE) {
      this.anchorY = playerPos.y + VERTICAL_DEADZONE;
    }

    // Optional subtle right-stick peek
    const targetPeekX = THREE.MathUtils.clamp(camInputX * 2.8, -2.8, 2.8);
    const targetPeekY = THREE.MathUtils.clamp(camInputY * 1.8, -1.8, 1.8);
    const peekLerp = 1 - Math.exp(-dt * 6.5);
    this.peekX = THREE.MathUtils.lerp(this.peekX, targetPeekX, peekLerp);
    this.peekY = THREE.MathUtils.lerp(this.peekY, targetPeekY, peekLerp);

    // Smooth zoom out in Boss arenas or Blast Barrel flights
    const targetZ = bossCenter || zoomOut ? SIDE_Z_ZOOM_OUT : SIDE_Z;
    this.currentZ = THREE.MathUtils.lerp(this.currentZ, targetZ, 1 - Math.exp(-dt * 3.2));

    // Strictly parallel X (camPosX === focusX) so there is zero horizontal yaw swivel!
    let focusX = this.boxCenterX + this.smoothLeadX + this.peekX;
    let focusY = this.anchorY + LOOK_Y_OFFSET + this.peekY;
    let camPosX = focusX;
    let camPosY = this.anchorY + SIDE_Y_OFFSET + this.peekY * 0.65;

    if (bossCenter) {
      // Frame the whole 2D boss arena clearly
      focusX = THREE.MathUtils.lerp(playerPos.x, bossCenter.x, 0.56) + this.peekX * 0.4;
      focusY = Math.max(bossCenter.y + 1.9, playerPos.y + 1.2) + this.peekY * 0.4;
      camPosX = focusX;
      camPosY = focusY + 1.25;
    }

    if (this.bossIntroTimer > 0 && this.bossIntroCenter) {
      this.bossIntroTimer = Math.max(0, this.bossIntroTimer - dt);
      const t = this.bossIntroTimer / Math.max(0.001, this.bossIntroDuration);
      const ease = Math.sin(t * Math.PI);
      focusX = THREE.MathUtils.lerp(focusX, this.bossIntroCenter.x, ease * 0.72);
      focusY = THREE.MathUtils.lerp(focusY, this.bossIntroCenter.y + 2.1, ease * 0.65);
      camPosX = focusX;
      camPosY = focusY + 1.1;
      if (this.bossIntroTimer <= 0) {
        this.bossIntroCenter = null;
      }
    }

    this.tempDesiredPos.set(camPosX, camPosY, this.currentZ);
    this.tempDesiredLook.set(focusX, focusY, 0);

    const posAlpha = 1 - Math.exp(-dt * 6.8);
    const lookAlpha = 1 - Math.exp(-dt * 8.5);
    this.currentPos.lerp(this.tempDesiredPos, posAlpha);
    this.currentLook.lerp(this.tempDesiredLook, lookAlpha);

    // Apply screen shake
    let shakeX = 0;
    let shakeY = 0;
    if (this.shakeEnabled && this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      const decay = this.shakeTimer / this.shakeDuration;
      const amp = this.shakeIntensity * decay * decay;
      shakeX = (Math.random() * 2 - 1) * amp;
      shakeY = (Math.random() * 2 - 1) * amp;
    }

    this.camera.position.set(
      this.currentPos.x + shakeX,
      this.currentPos.y + shakeY,
      this.currentPos.z
    );
    this.camera.lookAt(this.currentLook);

    // Smooth FOV punch recovery
    if (this.fovPunchTimer > 0) {
      this.fovPunchTimer = Math.max(0, this.fovPunchTimer - dt);
      if (this.fovPunchTimer <= 0) {
        this.targetFov = this.baseFov;
      }
    } else {
      this.targetFov = this.baseFov;
    }
    this.currentFov = THREE.MathUtils.lerp(this.currentFov, this.targetFov, 1 - Math.exp(-dt * 9.5));
    if (Math.abs(this.camera.fov - this.currentFov) > 0.05) {
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();
    }
  }

  /**
   * 2.5D side-scrolling move vector locked strictly to XY gameplay plane (Z = 0).
   */
  public getWorldMoveVector(moveX: number, _moveY: number): { x: number; z: number } {
    return { x: moveX, z: 0 };
  }
}
