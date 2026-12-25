import * as THREE from 'three';
import type { CameraZoneDef, Vec3 } from '../types';

const SIDE_FOV = 38;
const SIDE_Z = 15.0;
const SIDE_Z_ZOOM_OUT = 19.5;
const SIDE_Y_OFFSET = 2.3;
const LOOK_Y_OFFSET = 1.2;
const LOOK_AHEAD_X = 2.5;
const VERTICAL_DEADZONE = 1.35;

export class CameraController {
  public readonly camera: THREE.PerspectiveCamera;
  private currentPos = new THREE.Vector3(0, 3.0, SIDE_Z);
  private currentLook = new THREE.Vector3(2.2, 1.2, 0);
  private anchorY = 0;
  private facingDir = 1;
  private smoothLookAheadX = LOOK_AHEAD_X;
  private currentZ = SIDE_Z;

  private peekX = 0;
  private peekY = 0;
  private shakeTimer = 0;
  private shakeDuration = 0.001;
  private shakeIntensity = 0;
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

  public addShake(intensity: number, duration: number): void {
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
    this.facingDir = 1;
    this.smoothLookAheadX = LOOK_AHEAD_X;
    this.currentZ = SIDE_Z;
    this.peekX = 0;
    this.peekY = 0;
    this.currentFov = SIDE_FOV;
    this.targetFov = SIDE_FOV;
    this.camera.fov = SIDE_FOV;
    this.camera.updateProjectionMatrix();

    this.currentPos.set(
      playerPos.x + this.smoothLookAheadX * 0.72,
      this.anchorY + SIDE_Y_OFFSET,
      this.currentZ
    );
    this.currentLook.set(
      playerPos.x + this.smoothLookAheadX,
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
    playerVel: Vec3,
    _zones: CameraZoneDef[],
    camInputX: number,
    camInputY: number,
    bossCenter?: Vec3 | null,
    zoomOut = false
  ): void {
    // Update facing direction for horizontal look-ahead
    if (playerVel.x > 0.8) {
      this.facingDir = 1;
    } else if (playerVel.x < -0.8) {
      this.facingDir = -1;
    }

    const desiredLookAhead =
      this.facingDir * LOOK_AHEAD_X + THREE.MathUtils.clamp(playerVel.x * 0.12, -1.6, 1.6);
    this.smoothLookAheadX = THREE.MathUtils.lerp(
      this.smoothLookAheadX,
      desiredLookAhead,
      1 - Math.exp(-dt * 4.2)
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

    let focusX = playerPos.x + this.smoothLookAheadX + this.peekX;
    let focusY = this.anchorY + LOOK_Y_OFFSET + this.peekY;
    let camPosX = playerPos.x + this.smoothLookAheadX * 0.8 + this.peekX;
    let camPosY = this.anchorY + SIDE_Y_OFFSET + this.peekY * 0.65;

    if (bossCenter) {
      // Frame the whole 2D boss arena clearly
      focusX = THREE.MathUtils.lerp(playerPos.x, bossCenter.x, 0.56) + this.peekX * 0.4;
      focusY = Math.max(bossCenter.y + 1.9, playerPos.y + 1.2) + this.peekY * 0.4;
      camPosX = focusX;
      camPosY = focusY + 1.25;
    }

    this.tempDesiredPos.set(camPosX, camPosY, this.currentZ);
    this.tempDesiredLook.set(focusX, focusY, 0);

    const posAlpha = 1 - Math.exp(-dt * 7.8);
    const lookAlpha = 1 - Math.exp(-dt * 10.5);
    this.currentPos.lerp(this.tempDesiredPos, posAlpha);
    this.currentLook.lerp(this.tempDesiredLook, lookAlpha);

    // Apply screen shake
    let shakeX = 0;
    let shakeY = 0;
    if (this.shakeTimer > 0) {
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
