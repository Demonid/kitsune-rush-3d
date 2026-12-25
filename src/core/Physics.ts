import {
  AIR_DASH_DURATION,
  AIR_DASH_SPEED,
  COYOTE_TIME,
  DOUBLE_JUMP_VELOCITY,
  GRAVITY,
  GROUND_POUND_PAUSE,
  GROUND_POUND_VELOCITY,
  JUMP_BUFFER,
  JUMP_VELOCITY,
  PLAYER_HEIGHT,
  PLAYER_RADIUS,
  ROLL_DURATION,
  ROLL_SPEED,
  RUN_SPEED,
  SPIN_COOLDOWN,
  SPIN_DURATION,
  TAIL_GLIDE_MAX_FALL,
  WALL_JUMP_VEL_X,
  WALL_JUMP_VEL_Y,
  WALL_SLIDE_MAX_FALL,
  type InputState,
  type PhaseColor,
  type PlatformDef,
  type PlayerState,
  type Vec3,
} from '../types';

export interface SolidBox {
  id: string;
  center: Vec3;
  size: Vec3;
  kind: 'platform' | 'crate';
  platformKind?: PlatformDef['kind'];
  carryDelta?: Vec3;
  conveyorVel?: Vec3;
  active?: boolean;
  onLand?: () => void;
  onBounce?: () => number;
  onHeadBonk?: () => void;
}

export interface PhysicsStepEvents {
  jumped: boolean;
  doubleJumped: boolean;
  wallJumped: boolean;
  landed: boolean;
  landSpeed: number;
  bounced: boolean;
  spinStarted: boolean;
  rollStarted: boolean;
  airDashStarted: boolean;
  skidStarted: boolean;
  wallSlidingTick: boolean;
  groundPoundStarted: boolean;
  groundPoundLanded: boolean;
  beganGliding: boolean;
  landedOnBoxIds: string[];
  bonkedBoxIds: string[];
  activePlatformId: string | null;
}

export class PlatformRuntime {
  public readonly def: PlatformDef;
  public center: Vec3;
  public prevCenter: Vec3;
  public active = true;
  public crumbleState: 'idle' | 'shaking' | 'fallen' = 'idle';
  public crumbleTimer = 0;
  private phase = 0;

  constructor(def: PlatformDef) {
    this.def = def;
    this.center = { x: def.pos.x, y: def.pos.y, z: 0 };
    this.prevCenter = { x: def.pos.x, y: def.pos.y, z: 0 };
  }

  public reset(): void {
    this.center = { x: this.def.pos.x, y: this.def.pos.y, z: 0 };
    this.prevCenter = { x: this.def.pos.x, y: this.def.pos.y, z: 0 };
    this.active = true;
    this.crumbleState = 'idle';
    this.crumbleTimer = 0;
    this.phase = 0;
  }

  public update(dt: number, activePhase: PhaseColor): void {
    this.prevCenter.x = this.center.x;
    this.prevCenter.y = this.center.y;
    this.prevCenter.z = 0;

    if (this.def.kind === 'moving' && this.def.moveOffset) {
      const speed = this.def.moveSpeed ?? 1.2;
      this.phase += dt * speed;
      const t = (Math.sin(this.phase) + 1) * 0.5;
      this.center.x = this.def.pos.x + this.def.moveOffset.x * t;
      this.center.y = this.def.pos.y + this.def.moveOffset.y * t;
      this.center.z = 0;
    }

    if (this.def.kind === 'crumbling') {
      if (this.crumbleState === 'shaking') {
        this.crumbleTimer -= dt;
        if (this.crumbleTimer <= 0) {
          this.crumbleState = 'fallen';
          this.crumbleTimer = 2.6;
          this.active = false;
        }
      } else if (this.crumbleState === 'fallen') {
        this.crumbleTimer -= dt;
        if (this.crumbleTimer <= 0) {
          this.crumbleState = 'idle';
          this.active = true;
        }
      } else {
        this.active = true;
      }
    } else if (this.def.kind === 'phase_magenta') {
      this.active = activePhase === 'magenta';
    } else if (this.def.kind === 'phase_cyan') {
      this.active = activePhase === 'cyan';
    } else {
      this.active = true;
    }
  }

  public triggerCrumble(): void {
    if (this.def.kind === 'crumbling' && this.crumbleState === 'idle') {
      this.crumbleState = 'shaking';
      this.crumbleTimer = 0.52;
    }
  }

  public getCarryDelta(): Vec3 {
    return {
      x: this.center.x - this.prevCenter.x,
      y: this.center.y - this.prevCenter.y,
      z: 0,
    };
  }
}

export class PlayerPhysics {
  private coyoteTimer = 0;
  private wallCoyoteTimer = 0;
  private lastWallNormalX = 0;
  private wallJumpLockTimer = 0;
  private jumpBufferTimer = 0;
  private spinCooldownTimer = 0;
  private groundPoundPauseTimer = 0;
  private landAnimTimer = 0;
  private rollDirX = 1;
  private airDashDirX = 1;
  private skidTimer = 0;
  private wallSlideTickTimer = 0;
  private rollMomentumTimer = 0;
  private lastGroundedPlatformId: string | null = null;
  private wasGliding = false;

  public reset(): void {
    this.coyoteTimer = 0;
    this.wallCoyoteTimer = 0;
    this.lastWallNormalX = 0;
    this.wallJumpLockTimer = 0;
    this.jumpBufferTimer = 0;
    this.spinCooldownTimer = 0;
    this.groundPoundPauseTimer = 0;
    this.landAnimTimer = 0;
    this.rollDirX = 1;
    this.airDashDirX = 1;
    this.skidTimer = 0;
    this.wallSlideTickTimer = 0;
    this.rollMomentumTimer = 0;
    this.lastGroundedPlatformId = null;
    this.wasGliding = false;
  }

  public step(
    dt: number,
    player: PlayerState,
    input: InputState,
    worldMove: { x: number; z: number },
    colliders: SolidBox[],
    allowActions = true
  ): PhysicsStepEvents {
    const events: PhysicsStepEvents = {
      jumped: false,
      doubleJumped: false,
      wallJumped: false,
      landed: false,
      landSpeed: 0,
      bounced: false,
      spinStarted: false,
      rollStarted: false,
      airDashStarted: false,
      skidStarted: false,
      wallSlidingTick: false,
      groundPoundStarted: false,
      groundPoundLanded: false,
      beganGliding: false,
      landedOnBoxIds: [],
      bonkedBoxIds: [],
      activePlatformId: null,
    };

    // Strict 2.5D XY gameplay plane lock
    player.pos.z = 0;
    player.vel.z = 0;

    const wasGrounded = player.grounded;
    const moveX = Math.max(-1, Math.min(1, worldMove.x));

    // Timers
    if (player.invulnTimer > 0) player.invulnTimer = Math.max(0, player.invulnTimer - dt);
    if (this.spinCooldownTimer > 0) this.spinCooldownTimer = Math.max(0, this.spinCooldownTimer - dt);
    if (this.landAnimTimer > 0) this.landAnimTimer = Math.max(0, this.landAnimTimer - dt);
    if (this.rollMomentumTimer > 0) this.rollMomentumTimer = Math.max(0, this.rollMomentumTimer - dt);
    if (this.wallJumpLockTimer > 0) this.wallJumpLockTimer = Math.max(0, this.wallJumpLockTimer - dt);
    if (this.wallCoyoteTimer > 0) this.wallCoyoteTimer = Math.max(0, this.wallCoyoteTimer - dt);

    if (player.spinTimer > 0) {
      player.spinTimer = Math.max(0, player.spinTimer - dt);
      if (player.spinTimer === 0) {
        this.spinCooldownTimer = SPIN_COOLDOWN;
      }
    }

    if (player.rollTimer > 0) {
      player.rollTimer = Math.max(0, player.rollTimer - dt);
    }

    if (player.airDashTimer > 0) {
      player.airDashTimer = Math.max(0, player.airDashTimer - dt);
    }

    if (player.feverTimer > 0) {
      player.feverTimer = Math.max(0, player.feverTimer - dt);
    }

    if (this.skidTimer > 0) {
      this.skidTimer = Math.max(0, this.skidTimer - dt);
    }

    if (wasGrounded) {
      this.coyoteTimer = COYOTE_TIME;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    if (allowActions && input.jumpPressed) {
      this.jumpBufferTimer = JUMP_BUFFER;
    } else {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }

    // Carry delta from moving platform & conveyor velocity (XY only)
    let carryX = 0;
    let carryY = 0;
    let convX = 0;
    if (wasGrounded && this.lastGroundedPlatformId) {
      for (let i = 0; i < colliders.length; i++) {
        const b = colliders[i];
        if (b.active === false) continue;
        if (b.id === this.lastGroundedPlatformId) {
          if (b.carryDelta) {
            carryX = b.carryDelta.x;
            carryY = b.carryDelta.y;
          }
          if (b.conveyorVel) {
            convX = b.conveyorVel.x;
          }
          break;
        }
      }
    }

    player.pos.x += carryX;
    player.pos.y += carryY;

    // Spin Attack
    if (
      allowActions &&
      input.spinPressed &&
      player.spinTimer <= 0 &&
      this.spinCooldownTimer <= 0 &&
      !player.groundPounding
    ) {
      player.spinTimer = SPIN_DURATION;
      events.spinStarted = true;
    }

    // Roll-Dash (DKC style, allowed on ground or within coyote window)
    if (
      allowActions &&
      input.rollPressed &&
      player.rollTimer <= 0 &&
      !player.groundPounding &&
      (wasGrounded || this.coyoteTimer > 0)
    ) {
      player.rollTimer = ROLL_DURATION;
      this.rollMomentumTimer = ROLL_DURATION + 0.18;
      this.skidTimer = 0;
      if (Math.abs(moveX) > 0.12) {
        this.rollDirX = moveX >= 0 ? 1 : -1;
      } else {
        this.rollDirX = player.facingYaw >= 0 ? 1 : -1;
      }
      player.facingYaw = this.rollDirX > 0 ? Math.PI / 2 : -Math.PI / 2;
      events.rollStarted = true;
    } else if (
      allowActions &&
      input.rollPressed &&
      !player.grounded &&
      this.coyoteTimer <= 0 &&
      player.airDashReady &&
      player.airDashTimer <= 0 &&
      !player.groundPounding &&
      input.moveY >= -0.45
    ) {
      // Foxfire Air-Dash (blazing horizontal aerial burst!)
      const dir =
        Math.abs(moveX) > 0.1
          ? moveX >= 0
            ? 1
            : -1
          : player.facingYaw >= 0
          ? 1
          : -1;
      this.airDashDirX = dir;
      player.vel.x = dir * AIR_DASH_SPEED;
      player.vel.y = 1.2;
      player.airDashTimer = AIR_DASH_DURATION;
      player.airDashReady = false;
      player.rollTimer = 0;
      player.tailGliding = false;
      player.wallSliding = false;
      this.skidTimer = 0;
      player.facingYaw = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      player.anim = 'air_dash';
      events.airDashStarted = true;
    }

    // Ground Pound trigger in mid-air
    if (
      allowActions &&
      input.groundPoundPressed &&
      !wasGrounded &&
      !player.groundPounding
    ) {
      player.groundPounding = true;
      player.tailGliding = false;
      player.wallSliding = false;
      player.rollTimer = 0;
      player.airDashTimer = 0;
      this.skidTimer = 0;
      this.groundPoundPauseTimer = GROUND_POUND_PAUSE;
      player.vel.x *= 0.15;
      player.vel.y = 0;
      events.groundPoundStarted = true;
    }

    // Horizontal movement (razor-sharp 2.5D XY feel)
    if (player.groundPounding) {
      if (this.groundPoundPauseTimer > 0) {
        this.groundPoundPauseTimer = Math.max(0, this.groundPoundPauseTimer - dt);
        player.vel.y = 0;
      } else {
        player.vel.y = GROUND_POUND_VELOCITY;
      }
    } else if (player.airDashTimer > 0) {
      player.vel.x = this.airDashDirX * AIR_DASH_SPEED;
      player.vel.y = Math.max(0, player.vel.y);
      player.facingYaw = this.airDashDirX > 0 ? Math.PI / 2 : -Math.PI / 2;
    } else if (this.wallJumpLockTimer > 0) {
      // Brief horizontal momentum hold after wall jump so shafts climb effortlessly
      const airInfluence = moveX * 12 * dt;
      player.vel.x = Math.max(
        -WALL_JUMP_VEL_X * 1.08,
        Math.min(WALL_JUMP_VEL_X * 1.08, player.vel.x + airInfluence)
      );
    } else if (player.rollTimer > 0) {
      player.vel.x = this.rollDirX * ROLL_SPEED + convX;
      // Preserve roll-jump burst if rolling off a ledge
      if (!wasGrounded) {
        this.rollMomentumTimer = Math.max(this.rollMomentumTimer, 0.35);
      }
    } else {
      const keepRollBurst = this.rollMomentumTimer > 0 && !wasGrounded;
      const feverBoost = player.feverTimer > 0 ? 1.10 : 1.0;
      const maxSpeed = (keepRollBurst ? 16.0 : RUN_SPEED) * feverBoost;
      const targetVx = Math.abs(moveX) > 0.04 ? moveX * maxSpeed : 0;

      // Crisp skid detection when reversing sharply on ground
      const isReversingHard =
        wasGrounded &&
        Math.abs(player.vel.x) > 6.5 &&
        Math.abs(moveX) > 0.25 &&
        Math.sign(moveX) !== Math.sign(player.vel.x);
      if (isReversingHard) {
        if (this.skidTimer <= 0) {
          events.skidStarted = true;
        }
        this.skidTimer = 0.16;
      } else if (!wasGrounded || Math.abs(player.vel.x) <= 1.8) {
        this.skidTimer = 0;
      }

      let rate: number;
      if (wasGrounded) {
        rate = isReversingHard ? 30.0 : Math.abs(moveX) > 0.04 ? 22.0 : 26.0;
      } else if (player.tailGliding) {
        rate = Math.abs(moveX) > 0.04 ? 12.0 : 6.0;
      } else if (keepRollBurst && Math.sign(moveX) === this.rollDirX) {
        rate = 3.5;
      } else {
        rate = Math.abs(moveX) > 0.04 ? 15.0 : 6.5;
      }

      const t = 1 - Math.exp(-rate * dt);
      player.vel.x += (targetVx + convX - player.vel.x) * t;

      // Snap facing strictly left (-PI/2) or right (+PI/2)
      if (Math.abs(moveX) > 0.08 && !player.wallSliding) {
        player.facingYaw = moveX > 0 ? Math.PI / 2 : -Math.PI / 2;
      }
    }

    // Jumping (normal + coyote + buffer + DKC roll-jump + wall-jump + double jump)
    if (this.jumpBufferTimer > 0 && !player.groundPounding) {
      if (this.coyoteTimer > 0) {
        player.vel.y = JUMP_VELOCITY;
        player.grounded = false;
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        player.tailGliding = false;
        // DKC Roll-Jump: preserve ~16.0 horizontal speed!
        if (player.rollTimer > 0 || this.rollMomentumTimer > 0) {
          const dir =
            player.rollTimer > 0
              ? this.rollDirX
              : Math.abs(player.vel.x) > 3
              ? Math.sign(player.vel.x)
              : this.rollDirX;
          player.vel.x = dir * 16.0;
          player.rollTimer = 0;
          this.rollMomentumTimer = 0.58;
          player.facingYaw = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
        }
        events.jumped = true;
      } else if (player.wallSliding || this.wallCoyoteTimer > 0) {
        const wnx = player.wallSliding ? player.wallNormalX : this.lastWallNormalX;
        const dir = wnx >= 0 ? 1 : -1;
        player.vel.y = WALL_JUMP_VEL_Y;
        player.vel.x = dir * WALL_JUMP_VEL_X;
        player.facingYaw = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
        player.wallSliding = false;
        player.doubleJumpUsed = false;
        player.airDashReady = true;
        player.airDashTimer = 0;
        player.tailGliding = false;
        this.wallCoyoteTimer = 0;
        this.wallJumpLockTimer = 0.13;
        this.jumpBufferTimer = 0;
        events.wallJumped = true;
      } else if (!player.doubleJumpUsed) {
        player.vel.y = DOUBLE_JUMP_VELOCITY;
        player.doubleJumpUsed = true;
        player.airDashTimer = 0;
        player.tailGliding = false;
        this.jumpBufferTimer = 0;
        events.doubleJumped = true;
      }
    }

    // Gravity, variable jump height, tail glide, wall slide (suspended during Foxfire Air-Dash!)
    if (!player.groundPounding && player.airDashTimer <= 0) {
      let grav = GRAVITY;
      if (player.vel.y > 0 && !input.jumpHeld) {
        grav *= 1.85; // crisp short-hop release
      }
      player.vel.y += grav * dt;

      // Kitsune Tail Glide
      if (!wasGrounded && player.vel.y < 0 && input.jumpHeld && allowActions && !player.wallSliding) {
        player.tailGliding = true;
        if (player.vel.y < TAIL_GLIDE_MAX_FALL) {
          player.vel.y = TAIL_GLIDE_MAX_FALL;
        }
      } else {
        player.tailGliding = false;
      }

      if (player.wallSliding && player.vel.y < WALL_SLIDE_MAX_FALL) {
        player.vel.y = WALL_SLIDE_MAX_FALL;
      }
      if (player.vel.y < -38) {
        player.vel.y = -38;
      }
    }

    if (player.tailGliding && !this.wasGliding) {
      events.beganGliding = true;
    }
    this.wasGliding = player.tailGliding;

    const r = PLAYER_RADIUS;
    const h = PLAYER_HEIGHT;

    // Resolve X movement against solid colliders (ignore one_way!)
    let hitWall = false;
    let wallNx = 0;
    let wallIsJumpable = false;

    player.pos.x += player.vel.x * dt;
    for (let i = 0; i < colliders.length; i++) {
      const b = colliders[i];
      if (b.active === false) continue;
      if (b.platformKind === 'one_way') continue;

      const minX = b.center.x - b.size.x * 0.5;
      const maxX = b.center.x + b.size.x * 0.5;
      const minY = b.center.y - b.size.y * 0.5;
      const maxY = b.center.y + b.size.y * 0.5;

      // Ensure collider overlaps Z=0 gameplay plane
      const minZ = b.center.z - b.size.z * 0.5;
      const maxZ = b.center.z + b.size.z * 0.5;
      if (maxZ < -0.5 || minZ > 0.5) continue;

      if (player.pos.y + h <= minY + 0.1 || player.pos.y >= maxY - 0.14) continue;

      if (player.pos.x + r > minX && player.pos.x - r < maxX) {
        if (player.vel.x > 0) {
          player.pos.x = minX - r;
          wallNx = -1;
        } else if (player.vel.x < 0) {
          player.pos.x = maxX + r;
          wallNx = 1;
        } else {
          const distLeft = Math.abs(player.pos.x + r - minX);
          const distRight = Math.abs(maxX - (player.pos.x - r));
          if (distLeft < distRight) {
            player.pos.x = minX - r;
            wallNx = -1;
          } else {
            player.pos.x = maxX + r;
            wallNx = 1;
          }
        }
        player.vel.x = 0;
        if (player.airDashTimer > 0) {
          player.airDashTimer = 0;
        }
        hitWall = true;
        if (
          b.platformKind === 'wall_jump' ||
          (b.kind === 'platform' &&
            (b.platformKind === 'solid' || b.platformKind === 'phase_magenta' || b.platformKind === 'phase_cyan') &&
            b.size.y >= 3.2)
        ) {
          wallIsJumpable = true;
        }
      }
    }

    // Also allow sticky wall-slide proximity check when airborne & pressing into wall
    if (!hitWall && !player.grounded && Math.abs(moveX) > 0.15) {
      const probeDir = Math.sign(moveX);
      const probeX = player.pos.x + probeDir * (r + 0.08);
      for (let i = 0; i < colliders.length; i++) {
        const b = colliders[i];
        if (b.active === false || b.platformKind === 'one_way') continue;
        const canWallJump =
          b.platformKind === 'wall_jump' ||
          (b.kind === 'platform' && b.platformKind === 'solid' && b.size.y >= 3.2);
        if (!canWallJump) continue;
        const minX = b.center.x - b.size.x * 0.5;
        const maxX = b.center.x + b.size.x * 0.5;
        const minY = b.center.y - b.size.y * 0.5;
        const maxY = b.center.y + b.size.y * 0.5;
        if (player.pos.y + h <= minY + 0.2 || player.pos.y >= maxY - 0.2) continue;
        if (probeX >= minX && probeX <= maxX) {
          hitWall = true;
          wallIsJumpable = true;
          wallNx = -probeDir;
          break;
        }
      }
    }

    // Resolve Y movement
    const prevY = player.pos.y;
    const prevVelY = player.vel.y;
    player.pos.y += player.vel.y * dt;

    let landedThisStep = false;
    let landedPlatformId: string | null = null;
    let bouncedThisStep = false;

    for (let i = 0; i < colliders.length; i++) {
      const b = colliders[i];
      if (b.active === false) continue;

      const minZ = b.center.z - b.size.z * 0.5;
      const maxZ = b.center.z + b.size.z * 0.5;
      if (maxZ < -0.5 || minZ > 0.5) continue;

      const minX = b.center.x - b.size.x * 0.5;
      const maxX = b.center.x + b.size.x * 0.5;
      const minY = b.center.y - b.size.y * 0.5;
      const maxY = b.center.y + b.size.y * 0.5;

      // Slightly forgiving edge margin
      if (player.pos.x + r * 0.85 <= minX || player.pos.x - r * 0.85 >= maxX) continue;

      const isOneWay = b.platformKind === 'one_way';

      // Landing on top surface
      const landTolerance = isOneWay ? 0.26 : 0.36;
      if (player.vel.y <= 0 && prevY >= maxY - landTolerance && player.pos.y <= maxY) {
        player.pos.y = maxY;
        events.landedOnBoxIds.push(b.id);
        b.onLand?.();

        if (b.platformKind === 'bouncy') {
          player.vel.y = input.jumpHeld ? 23.0 : 21.0;
          player.grounded = false;
          player.doubleJumpUsed = false;
          player.airDashReady = true;
          player.airDashTimer = 0;
          player.groundPounding = false;
          player.tailGliding = false;
          bouncedThisStep = true;
          events.bounced = true;
        } else if (b.onBounce) {
          const bounceVel = b.onBounce();
          if (bounceVel > 0) {
            player.vel.y = input.jumpHeld ? bounceVel * 1.18 : bounceVel;
            player.grounded = false;
            player.doubleJumpUsed = false;
            player.airDashReady = true;
            player.airDashTimer = 0;
            player.groundPounding = false;
            player.tailGliding = false;
            bouncedThisStep = true;
            events.bounced = true;
          } else {
            player.vel.y = 0;
            landedThisStep = true;
            landedPlatformId = b.id;
          }
        } else {
          player.vel.y = 0;
          landedThisStep = true;
          landedPlatformId = b.id;
        }
      } else if (
        !isOneWay &&
        player.vel.y > 0 &&
        prevY + h <= minY + 0.34 &&
        player.pos.y + h >= minY
      ) {
        // Head bonk underneath solid blocks & crates (pass straight through one_way!)
        player.pos.y = minY - h;
        player.vel.y = 0;
        events.bonkedBoxIds.push(b.id);
        b.onHeadBonk?.();
      }
    }

    if (landedThisStep) {
      player.grounded = true;
      player.doubleJumpUsed = false;
      player.airDashReady = true;
      player.tailGliding = false;
      player.wallSliding = false;
      this.wallCoyoteTimer = 0;
      this.wallJumpLockTimer = 0;
      this.lastGroundedPlatformId = landedPlatformId;
      events.activePlatformId = landedPlatformId;
      if (!wasGrounded) {
        events.landed = true;
        events.landSpeed = Math.abs(prevVelY);
        this.landAnimTimer = 0.14;
        if (player.groundPounding) {
          player.groundPounding = false;
          events.groundPoundLanded = true;
        }
      }
    } else if (!bouncedThisStep) {
      player.grounded = false;
      this.lastGroundedPlatformId = null;
    }

    // Wall slide state
    if (!player.grounded && hitWall && wallIsJumpable && player.vel.y < 1.2 && player.airDashTimer <= 0) {
      player.wallSliding = true;
      player.wallNormalX = wallNx;
      player.wallNormalZ = 0;
      this.lastWallNormalX = wallNx;
      this.wallCoyoteTimer = 0.11;
      player.facingYaw = wallNx > 0 ? Math.PI / 2 : -Math.PI / 2;
      player.tailGliding = false;
      this.wallSlideTickTimer -= dt;
      if (this.wallSlideTickTimer <= 0 && player.vel.y < -0.5) {
        events.wallSlidingTick = true;
        this.wallSlideTickTimer = 0.085;
      }
    } else {
      player.wallSliding = false;
      this.wallSlideTickTimer = 0;
    }

    // Final Z=0 safety lock
    player.pos.z = 0;
    player.vel.z = 0;

    // Vertical downward raycast along Y for Crash 4 drop-shadow ring (includes one_way!)
    let bestY = -Infinity;
    for (let i = 0; i < colliders.length; i++) {
      const b = colliders[i];
      if (b.active === false) continue;
      const minZ = b.center.z - b.size.z * 0.5;
      const maxZ = b.center.z + b.size.z * 0.5;
      if (maxZ < -0.5 || minZ > 0.5) continue;
      const minX = b.center.x - b.size.x * 0.5;
      const maxX = b.center.x + b.size.x * 0.5;
      const maxY = b.center.y + b.size.y * 0.5;
      if (
        player.pos.x >= minX - 0.18 &&
        player.pos.x <= maxX + 0.18 &&
        maxY <= player.pos.y + 0.25 &&
        maxY > bestY
      ) {
        bestY = maxY;
      }
    }
    if (bestY > -Infinity) {
      player.groundShadowY = bestY + 0.04;
      player.shadowValid = true;
    } else {
      player.groundShadowY = player.pos.y - 20;
      player.shadowValid = false;
    }

    // Speed ratio & animation state
    const horizSpeed = Math.abs(player.vel.x);
    player.speedRatio = Math.min(1.5, horizSpeed / RUN_SPEED);

    if (player.spinTimer > 0) {
      player.anim = 'spin_attack';
    } else if (player.groundPounding) {
      player.anim = 'ground_pound';
    } else if (player.airDashTimer > 0) {
      player.anim = 'air_dash';
    } else if (player.rollTimer > 0) {
      player.anim = 'roll_dash';
    } else if (player.wallSliding) {
      player.anim = 'wall_slide';
    } else if (player.tailGliding) {
      player.anim = 'tail_glide';
    } else if (!player.grounded) {
      if (player.vel.y > 0.2) {
        player.anim = player.doubleJumpUsed ? 'double_jump' : 'jump';
      } else {
        player.anim = 'fall';
      }
    } else if (this.skidTimer > 0 && horizSpeed > 1.8) {
      player.anim = 'skid';
    } else if (this.landAnimTimer > 0 && horizSpeed < 1.5) {
      player.anim = 'land';
    } else if (horizSpeed > 6.4) {
      player.anim = 'run';
    } else if (horizSpeed > 0.45) {
      player.anim = 'walk';
    } else {
      player.anim = 'idle';
    }

    return events;
  }
}
