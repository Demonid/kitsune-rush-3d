import * as THREE from 'three';
import type { CameraZoneDef, Vec3 } from '../types';

const DEFAULT_OFFSET: Vec3 = { x: 0, y: 6.8, z: 12.2 };
const DEFAULT_LOOK_AHEAD: Vec3 = { x: 0, y: 1.5, z: -2.5 };

export class CameraController {
  public readonly camera: THREE.PerspectiveCamera;
  private currentPos = new THREE.Vector3(0, 7, 14);
  private currentLook = new THREE.Vector3(0, 1.5, 0);
  private activeOffset = new THREE.Vector3(DEFAULT_OFFSET.x, DEFAULT_OFFSET.y, DEFAULT_OFFSET.z);
  private activeLookAhead = new THREE.Vector3(DEFAULT_LOOK_AHEAD.x, DEFAULT_LOOK_AHEAD.y, DEFAULT_LOOK_AHEAD.z);
  private activeMode: 'behind' | 'side' | 'angled' = 'behind';

  private orbitYaw = 0;
  private orbitPitch = 0;
  private shakeTimer = 0;
  private shakeDuration = 0.001;
  private shakeIntensity = 0;
  private baseFov = 58;
  private targetFov = 58;
  private currentFov = 58;
  private fovPunchTimer = 0;

  private tempDesiredPos = new THREE.Vector3();
  private tempDesiredLook = new THREE.Vector3();
  private tempOffset = new THREE.Vector3();
  private tempAxisY = new THREE.Vector3(0, 1, 0);

  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(this.baseFov, aspect, 0.25, 420);
    this.camera.position.copy(this.currentPos);
    this.camera.lookAt(this.currentLook);
  }

  public setAspect(aspect: number): void {
    this.camera.aspect = Math.max(0.5, aspect);
    this.camera.updateProjectionMatrix();
  }

  public getOrbitYaw(): number {
    return this.orbitYaw;
  }

  public getMode(): 'behind' | 'side' | 'angled' {
    return this.activeMode;
  }

  public addShake(intensity: number, duration: number): void {
    if (intensity >= this.shakeIntensity * (this.shakeTimer / Math.max(0.001, this.shakeDuration))) {
      this.shakeIntensity = Math.min(1.6, intensity);
      this.shakeDuration = Math.max(0.05, duration);
      this.shakeTimer = this.shakeDuration;
    }
  }

  public punchFov(deltaFov: number, duration = 0.28): void {
    this.targetFov = THREE.MathUtils.clamp(this.baseFov + deltaFov, 48, 78);
    this.fovPunchTimer = Math.max(this.fovPunchTimer, duration);
  }

  public snapTo(playerPos: Vec3, zones: CameraZoneDef[] = []): void {
    const zone = this.findZone(playerPos, zones);
    if (zone) {
      this.activeOffset.set(zone.offset.x, zone.offset.y, zone.offset.z);
      this.activeLookAhead.set(zone.lookAhead.x, zone.lookAhead.y, zone.lookAhead.z);
      this.activeMode = zone.mode;
    } else {
      this.activeOffset.set(DEFAULT_OFFSET.x, DEFAULT_OFFSET.y, DEFAULT_OFFSET.z);
      this.activeLookAhead.set(DEFAULT_LOOK_AHEAD.x, DEFAULT_LOOK_AHEAD.y, DEFAULT_LOOK_AHEAD.z);
      this.activeMode = 'behind';
    }
    this.orbitYaw = 0;
    this.orbitPitch = 0;
    this.currentPos.set(
      playerPos.x + this.activeOffset.x,
      playerPos.y + this.activeOffset.y,
      playerPos.z + this.activeOffset.z
    );
    this.currentLook.set(
      playerPos.x + this.activeLookAhead.x,
      playerPos.y + this.activeLookAhead.y,
      playerPos.z + this.activeLookAhead.z
    );
    this.camera.position.copy(this.currentPos);
    this.camera.lookAt(this.currentLook);
  }

  public updateShowcase(time: number, center: Vec3 = { x: 0, y: 1.4, z: 0 }): void {
    const angle = Math.sin(time * 0.28) * 0.35;
    const radius = 5.4;
    const camX = center.x + Math.sin(angle) * radius;
    const camZ = center.z + Math.cos(angle) * radius;
    const camY = center.y + 1.15 + Math.sin(time * 0.5) * 0.14;

    this.camera.position.set(camX, camY, camZ);
    this.camera.lookAt(center.x, center.y + 0.1, center.z);
    if (Math.abs(this.camera.fov - 42) > 0.1) {
      this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, 42, 0.08);
      this.camera.updateProjectionMatrix();
    }
  }

  public updateGameplay(
    dt: number,
    playerPos: Vec3,
    playerVel: Vec3,
    zones: CameraZoneDef[],
    camInputX: number,
    camInputY: number,
    bossCenter?: Vec3 | null
  ): void {
    const zone = this.findZone(playerPos, zones);
    const targetOffset = zone ? zone.offset : DEFAULT_OFFSET;
    const targetLook = zone ? zone.lookAhead : DEFAULT_LOOK_AHEAD;
    this.activeMode = zone ? zone.mode : 'behind';

    const zoneLerp = 1 - Math.exp(-dt * 4.5);
    this.activeOffset.lerp(
      this.tempOffset.set(targetOffset.x, targetOffset.y, targetOffset.z),
      zoneLerp
    );
    this.activeLookAhead.lerp(
      this.tempDesiredLook.set(targetLook.x, targetLook.y, targetLook.z),
      zoneLerp
    );

    // Gentle Right Stick orbit around the zone default
    if (Math.abs(camInputX) > 0.01) {
      this.orbitYaw -= camInputX * dt * 2.1;
      this.orbitYaw = THREE.MathUtils.clamp(this.orbitYaw, -1.15, 1.15);
    } else if (this.activeMode !== 'side') {
      // Gently relax back toward zero when moving forward
      this.orbitYaw = THREE.MathUtils.lerp(this.orbitYaw, 0, 1 - Math.exp(-dt * 1.1));
    }

    if (Math.abs(camInputY) > 0.01) {
      this.orbitPitch = THREE.MathUtils.clamp(this.orbitPitch - camInputY * dt * 1.5, -0.35, 0.45);
    } else {
      this.orbitPitch = THREE.MathUtils.lerp(this.orbitPitch, 0, 1 - Math.exp(-dt * 0.9));
    }

    // Compute rotated offset
    this.tempOffset.copy(this.activeOffset);
    this.tempOffset.applyAxisAngle(this.tempAxisY, this.orbitYaw);
    this.tempOffset.y += this.orbitPitch * 5.0;

    // Slight vertical stability when jumping
    const velLeadX = THREE.MathUtils.clamp(playerVel.x * 0.14, -1.8, 1.8);
    const velLeadZ = THREE.MathUtils.clamp(playerVel.z * 0.12, -2.0, 2.0);

    this.tempDesiredPos.set(
      playerPos.x + this.tempOffset.x + velLeadX * 0.4,
      playerPos.y + this.tempOffset.y,
      playerPos.z + this.tempOffset.z + velLeadZ * 0.3
    );

    this.tempDesiredLook.set(
      playerPos.x + this.activeLookAhead.x + velLeadX * 0.7,
      playerPos.y + this.activeLookAhead.y,
      playerPos.z + this.activeLookAhead.z + velLeadZ * 0.7
    );

    // Frame boss arena cleanly when fighting the boss
    if (bossCenter) {
      this.tempDesiredLook.lerp(
        new THREE.Vector3(bossCenter.x, bossCenter.y + 1.8, bossCenter.z),
        0.32
      );
      this.tempDesiredPos.y += 1.6;
      this.tempDesiredPos.z += 3.2;
    }

    const posAlpha = 1 - Math.exp(-dt * 8.2);
    const lookAlpha = 1 - Math.exp(-dt * 11.0);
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
    this.currentFov = THREE.MathUtils.lerp(this.currentFov, this.targetFov, 1 - Math.exp(-dt * 10));
    if (Math.abs(this.camera.fov - this.currentFov) > 0.05) {
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();
    }
  }

  /**
   * Transform 2D stick/keyboard input into world XZ movement aligned to camera.
   */
  public getWorldMoveVector(moveX: number, moveY: number): { x: number; z: number } {
    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    forward.y = 0;
    if (forward.lengthSq() < 0.0001) {
      forward.set(0, 0, -1);
    } else {
      forward.normalize();
    }
    const right = new THREE.Vector3().crossVectors(forward, this.tempAxisY).normalize();
    return {
      x: right.x * moveX + forward.x * moveY,
      z: right.z * moveX + forward.z * moveY,
    };
  }

  private findZone(pos: Vec3, zones: CameraZoneDef[]): CameraZoneDef | null {
    for (let i = 0; i < zones.length; i++) {
      const z = zones[i];
      if (
        pos.x >= z.minX &&
        pos.x <= z.maxX &&
        pos.z >= z.minZ &&
        pos.z <= z.maxZ
      ) {
        return z;
      }
    }
    return null;
  }
}
