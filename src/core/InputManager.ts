import type { InputState } from '../types';

export type GamepadToastCallback = (connected: boolean, name: string) => void;

const STICK_DEADZONE = 0.16;

function applyRadialDeadzone(x: number, y: number, deadzone: number): [number, number] {
  const mag = Math.hypot(x, y);
  if (mag <= deadzone) return [0, 0];
  const scaled = Math.min(1, (mag - deadzone) / (1 - deadzone));
  return [(x / mag) * scaled, (y / mag) * scaled];
}

function getButton(gp: Gamepad, index: number): boolean {
  const btn = gp.buttons[index];
  return Boolean(btn && (btn.pressed || btn.value > 0.5));
}

export class InputManager {
  private keys = new Set<string>();
  private keyJustPressed = new Set<string>();
  private mouseJustLeft = false;

  private prevGpJump = false;
  private prevGpSpin = false;
  private prevGpRoll = false;
  private prevGpTriggerPound = false;
  private prevGpPhase = false;
  private prevGpPause = false;
  private prevGpReset = false;

  private inputMode: 'xbox' | 'keyboard' = 'keyboard';
  private activeGamepadIndex: number | null = null;
  private gamepadName = '';
  private toastCb: GamepadToastCallback | null = null;
  private disposed = false;

  private onKeyDown = (e: KeyboardEvent) => {
    const code = e.code;
    if (
      code === 'Space' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'Tab'
    ) {
      e.preventDefault();
    }
    if (!this.keys.has(code)) {
      this.keyJustPressed.add(code);
    }
    this.keys.add(code);
    this.inputMode = 'keyboard';
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private onMouseDown = (e: MouseEvent) => {
    if (e.button === 0) {
      const target = e.target as HTMLElement | null;
      if (target && target.closest('button, input, .interactive')) return;
      this.mouseJustLeft = true;
      this.inputMode = 'keyboard';
    }
  };

  private onBlur = () => {
    this.keys.clear();
    this.keyJustPressed.clear();
    this.mouseJustLeft = false;
  };

  private onGamepadConnected = (e: GamepadEvent) => {
    if (this.activeGamepadIndex === null) {
      this.activeGamepadIndex = e.gamepad.index;
    }
    this.gamepadName = this.formatGamepadName(e.gamepad.id);
    this.inputMode = 'xbox';
    this.toastCb?.(true, this.gamepadName);
  };

  private onGamepadDisconnected = (e: GamepadEvent) => {
    const oldName = this.gamepadName || this.formatGamepadName(e.gamepad.id);
    if (this.activeGamepadIndex === e.gamepad.index) {
      this.activeGamepadIndex = null;
      this.gamepadName = '';
      this.prevGpJump = false;
      this.prevGpSpin = false;
      this.prevGpRoll = false;
      this.prevGpTriggerPound = false;
      this.prevGpPhase = false;
      this.prevGpPause = false;
      this.prevGpReset = false;
    }
    this.inputMode = 'keyboard';
    this.toastCb?.(false, oldName);
  };

  constructor(onGamepadToast?: GamepadToastCallback) {
    this.toastCb = onGamepadToast ?? null;
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('blur', this.onBlur);
    window.addEventListener('gamepadconnected', this.onGamepadConnected);
    window.addEventListener('gamepaddisconnected', this.onGamepadDisconnected);

    this.scanExistingGamepad();
  }

  private formatGamepadName(raw: string): string {
    if (!raw) return 'Mando Xbox';
    const lower = raw.toLowerCase();
    if (lower.includes('xbox')) return 'Mando Xbox';
    if (lower.includes('dualsense') || lower.includes('dualshock') || lower.includes('playstation')) {
      return 'Mando PlayStation';
    }
    const clean = raw.replace(/\s*\([^)]*\)\s*/g, '').trim();
    return clean.length > 26 ? `${clean.slice(0, 24)}…` : clean || 'Mando';
  }

  private scanExistingGamepad(): Gamepad | null {
    if (!navigator.getGamepads) return null;
    const pads = navigator.getGamepads();
    if (this.activeGamepadIndex !== null && pads[this.activeGamepadIndex]) {
      const p = pads[this.activeGamepadIndex]!;
      this.gamepadName = this.formatGamepadName(p.id);
      return p;
    }
    for (let i = 0; i < pads.length; i++) {
      const p = pads[i];
      if (p && p.connected) {
        this.activeGamepadIndex = p.index;
        this.gamepadName = this.formatGamepadName(p.id);
        return p;
      }
    }
    return null;
  }

  public setToastCallback(cb: GamepadToastCallback): void {
    this.toastCb = cb;
  }

  public poll(playerGrounded = true): InputState {
    // 2.5D keyboard movement (Left/Right crisp on X; Up/Down kept for barrel aim / ground pound)
    let kbX = 0;
    let kbY = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) kbX -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) kbX += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) kbY += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) kbY -= 1;

    const kbJumpHeld = this.keys.has('Space');
    const kbJumpPressed = this.keyJustPressed.has('Space');
    const kbSpinPressed =
      this.keyJustPressed.has('KeyJ') ||
      this.keyJustPressed.has('KeyZ') ||
      this.mouseJustLeft;
    const kbRollPressed =
      this.keyJustPressed.has('ShiftLeft') ||
      this.keyJustPressed.has('ShiftRight') ||
      this.keyJustPressed.has('KeyK') ||
      this.keyJustPressed.has('KeyX');
    const kbGroundPoundPressed =
      this.keyJustPressed.has('ControlLeft') ||
      this.keyJustPressed.has('ControlRight') ||
      this.keyJustPressed.has('KeyC') ||
      (!playerGrounded &&
        (this.keyJustPressed.has('KeyS') || this.keyJustPressed.has('ArrowDown')));
    const kbPhasePressed =
      this.keyJustPressed.has('KeyE') || this.keyJustPressed.has('KeyQ');
    const kbPausePressed =
      this.keyJustPressed.has('Escape') || this.keyJustPressed.has('KeyP');
    const kbResetPressed = this.keyJustPressed.has('KeyR');

    // Clear edge-triggered keyboard buffers
    this.keyJustPressed.clear();
    this.mouseJustLeft = false;

    // Gamepad poll (Xbox layout)
    const gp = this.scanExistingGamepad();
    let gpX = 0;
    let gpY = 0;
    let gpCamX = 0;
    let gpCamY = 0;
    let gpJumpHeld = false;
    let gpJumpPressed = false;
    let gpSpinPressed = false;
    let gpRollPressed = false;
    let gpGroundPoundPressed = false;
    let gpPhasePressed = false;
    let gpPausePressed = false;
    let gpResetPressed = false;

    if (gp) {
      const [lx, ly] = applyRadialDeadzone(gp.axes[0] ?? 0, -(gp.axes[1] ?? 0), STICK_DEADZONE);
      const [rx, ry] = applyRadialDeadzone(gp.axes[2] ?? 0, -(gp.axes[3] ?? 0), STICK_DEADZONE);

      // D-Pad left/right/up/down
      let dpadX = 0;
      let dpadY = 0;
      if (getButton(gp, 14)) dpadX -= 1;
      if (getButton(gp, 15)) dpadX += 1;
      if (getButton(gp, 12)) dpadY += 1;
      if (getButton(gp, 13)) dpadY -= 1;

      gpX = Math.abs(lx) >= Math.abs(dpadX) ? lx : dpadX;
      gpY = Math.abs(ly) >= Math.abs(dpadY) ? ly : dpadY;
      // Snap strong horizontal stick/dpad cleanly for razor-sharp 2.5D feel
      if (Math.abs(gpX) > 0.85) gpX = Math.sign(gpX);
      gpCamX = rx;
      gpCamY = ry;

      const gpJump = getButton(gp, 0); // A
      const gpSpin = getButton(gp, 2); // X
      const gpRoll = getButton(gp, 1) || getButton(gp, 5); // B or RB
      const gpTriggerPound = getButton(gp, 6) || getButton(gp, 7); // LT or RT
      const gpPhase = getButton(gp, 3) || getButton(gp, 4); // Y or LB
      const gpPause = getButton(gp, 9); // Start
      const gpReset = getButton(gp, 8); // Back/View

      gpJumpHeld = gpJump;
      gpJumpPressed = gpJump && !this.prevGpJump;
      gpSpinPressed = gpSpin && !this.prevGpSpin;
      const gpRollEdge = gpRoll && !this.prevGpRoll;
      const gpTriggerEdge = gpTriggerPound && !this.prevGpTriggerPound;

      const gpHoldingDown = gpY < -0.45;
      gpRollPressed = gpRollEdge && (playerGrounded || !gpHoldingDown);
      // Ground Pound in mid-air via Down+B/RB or LT/RT triggers
      gpGroundPoundPressed =
        !playerGrounded &&
        (gpTriggerEdge || (gpHoldingDown && gpRollEdge));
      gpPhasePressed = gpPhase && !this.prevGpPhase;
      gpPausePressed = gpPause && !this.prevGpPause;
      gpResetPressed = gpReset && !this.prevGpReset;

      this.prevGpJump = gpJump;
      this.prevGpSpin = gpSpin;
      this.prevGpRoll = gpRoll;
      this.prevGpTriggerPound = gpTriggerPound;
      this.prevGpPhase = gpPhase;
      this.prevGpPause = gpPause;
      this.prevGpReset = gpReset;

      const anyGpActivity =
        Math.abs(gpX) > 0.05 ||
        Math.abs(gpY) > 0.05 ||
        Math.abs(gpCamX) > 0.05 ||
        Math.abs(gpCamY) > 0.05 ||
        gpJumpPressed ||
        gpSpinPressed ||
        gpRollEdge ||
        gpTriggerEdge ||
        gpPhasePressed ||
        gpPausePressed ||
        gpResetPressed;
      if (anyGpActivity) {
        this.inputMode = 'xbox';
      }
    }

    const useGpMove = Math.hypot(gpX, gpY) >= Math.hypot(kbX, kbY);
    const moveX = useGpMove ? gpX : kbX;
    const moveY = useGpMove ? gpY : kbY;

    return {
      moveX,
      moveY,
      camX: gpCamX,
      camY: gpCamY,
      jumpHeld: kbJumpHeld || gpJumpHeld,
      jumpPressed: kbJumpPressed || gpJumpPressed,
      spinPressed: kbSpinPressed || gpSpinPressed,
      rollPressed: kbRollPressed || gpRollPressed,
      groundPoundPressed: kbGroundPoundPressed || gpGroundPoundPressed,
      phasePressed: kbPhasePressed || gpPhasePressed,
      pausePressed: kbPausePressed || gpPausePressed,
      resetCheckpointPressed: kbResetPressed || gpResetPressed,
      inputMode: this.inputMode,
      gamepadConnected: gp !== null,
      gamepadName: gp ? this.gamepadName : '',
    };
  }

  public isConfirmPressed(): boolean {
    const gp = this.scanExistingGamepad();
    const gpConfirm = gp ? getButton(gp, 0) : false;
    return this.keys.has('Enter') || this.keys.has('Space') || gpConfirm;
  }

  public getInputMode(): 'xbox' | 'keyboard' {
    return this.inputMode;
  }

  public syncButtons(): void {
    this.keyJustPressed.clear();
    this.mouseJustLeft = false;
    const gp = this.scanExistingGamepad();
    if (gp) {
      this.prevGpJump = getButton(gp, 0);
      this.prevGpSpin = getButton(gp, 2);
      this.prevGpRoll = getButton(gp, 1) || getButton(gp, 5);
      this.prevGpTriggerPound = getButton(gp, 6) || getButton(gp, 7);
      this.prevGpPhase = getButton(gp, 3) || getButton(gp, 4);
      this.prevGpPause = getButton(gp, 9);
      this.prevGpReset = getButton(gp, 8);
    } else {
      this.prevGpJump = false;
      this.prevGpSpin = false;
      this.prevGpRoll = false;
      this.prevGpTriggerPound = false;
      this.prevGpPhase = false;
      this.prevGpPause = false;
      this.prevGpReset = false;
    }
  }

  public rumble(intensity: number, durationMs: number): void {
    const gp = this.scanExistingGamepad();
    if (!gp) return;
    try {
      const actuator = (gp as unknown as {
        vibrationActuator?: {
          playEffect?: (
            type: string,
            params: {
              startDelay: number;
              duration: number;
              weakMagnitude: number;
              strongMagnitude: number;
            }
          ) => Promise<string>;
        };
      }).vibrationActuator;
      if (actuator && typeof actuator.playEffect === 'function') {
        const clamped = Math.max(0, Math.min(1, intensity));
        void actuator.playEffect('dual-rumble', {
          startDelay: 0,
          duration: Math.max(20, Math.min(1000, durationMs)),
          weakMagnitude: clamped * 0.72,
          strongMagnitude: clamped,
        });
      }
    } catch {
      // Safely ignore unsupported actuators
    }
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('mousedown', this.onMouseDown);
    window.removeEventListener('blur', this.onBlur);
    window.removeEventListener('gamepadconnected', this.onGamepadConnected);
    window.removeEventListener('gamepaddisconnected', this.onGamepadDisconnected);
  }
}
