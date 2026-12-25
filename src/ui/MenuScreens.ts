import type { BiomeId, LevelDefinition, SaveData } from '../types';

const MENU_STYLE_ID = 'kitsune-menu-styles';

export interface MenuCallbacks {
  onPlayNext?: () => void;
  onOpenWorldMap?: () => void;
  onSelectLevel?: (levelId: number) => void;
  onToggleUnlockAll?: (val: boolean) => void;
  onResume?: () => void;
  onRestartCheckpoint?: () => void;
  onRestartLevel?: () => void;
  onBackToMap?: () => void;
  onVolumeChange?: (music: number, sfx: number, muted: boolean) => void;
  onBackToTitle?: () => void;
  onUiSelect?: () => void;
}

export interface LevelCompleteResult {
  levelId: number;
  levelName: string;
  gems: number;
  totalGems: number;
  cratesBroken: number;
  totalCrates: number;
  allCratesGem: boolean;
  kiraLetters: [boolean, boolean, boolean, boolean];
  kiraComplete: boolean;
  starCrystals: [boolean, boolean, boolean];
  clearTimeSec: number;
  isFinalLevel?: boolean;
  hasNextLevel?: boolean;
}

const BIOME_COLORS: Record<BiomeId, { accent: string; bg: string; chip: string }> = {
  amber_forest: { accent: '#f4a261', bg: '#2f4534', chip: 'Otoño Dorado' },
  cascade_ruins: { accent: '#48cae4', bg: '#1e4854', chip: 'Selva Acuática' },
  twilight_shrine: { accent: '#e07aff', bg: '#31204a', chip: 'Crepúsculo' },
  volcanic_foundry: { accent: '#ff6b4a', bg: '#4a1d19', chip: 'Volcán Ardiente' },
  starlight_citadel: { accent: '#ffd166', bg: '#1d2754', chip: 'Ciudadela Estelar' },
};

const NODE_POSITIONS = [
  { x: 16, y: 68 },
  { x: 33, y: 40 },
  { x: 52, y: 62 },
  { x: 70, y: 34 },
  { x: 86, y: 56 },
];

function formatTime(sec: number | null | undefined): string {
  if (sec === null || sec === undefined || !Number.isFinite(sec)) return '--:--';
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2, '0')}`;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function ensureMenuStyles(): void {
  if (document.getElementById(MENU_STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = MENU_STYLE_ID;
  style.textContent = `
    .kr-menu-root {
      position: fixed;
      inset: 0;
      z-index: 40;
      font-family: 'Segoe UI', 'Trebuchet MS', system-ui, -apple-system, sans-serif;
      color: #fff6ed;
      pointer-events: none;
    }
    .kr-screen {
      position: absolute;
      inset: 0;
      display: none;
      pointer-events: auto;
      animation: krFadeIn 0.25s ease;
    }
    .kr-screen.is-active {
      display: flex;
    }
    @keyframes krFadeIn {
      from { opacity: 0; transform: scale(0.985); }
      to { opacity: 1; transform: scale(1); }
    }
    @keyframes krNodePulse {
      0%, 100% { box-shadow: 0 0 0 0 rgba(255, 214, 102, 0.55), 0 8px 20px rgba(0,0,0,0.45); }
      50% { box-shadow: 0 0 0 11px rgba(255, 214, 102, 0), 0 10px 24px rgba(0,0,0,0.55); }
    }
    @keyframes krFloatSlow {
      0%, 100% { transform: translateY(0); }
      50% { transform: translateY(-6px); }
    }

    .kr-panel {
      background: linear-gradient(155deg, rgba(35, 48, 41, 0.86), rgba(26, 18, 26, 0.86));
      border: 1.5px solid rgba(255, 214, 170, 0.38);
      box-shadow: 0 22px 52px rgba(0, 0, 0, 0.5), inset 0 1px 0 rgba(255, 244, 228, 0.24);
      backdrop-filter: blur(14px);
      -webkit-backdrop-filter: blur(14px);
      border-radius: 24px;
    }

    .kr-btn {
      appearance: none;
      border: 1.5px solid rgba(255, 224, 190, 0.38);
      background: linear-gradient(145deg, rgba(58, 74, 63, 0.85), rgba(38, 28, 36, 0.88));
      color: #fff6ed;
      font-weight: 800;
      font-size: 15px;
      letter-spacing: 0.6px;
      padding: 12px 24px;
      border-radius: 14px;
      cursor: pointer;
      transition: transform 0.16s ease, box-shadow 0.16s ease, border-color 0.16s ease, filter 0.16s ease;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      text-transform: uppercase;
    }
    .kr-btn:hover, .kr-btn:focus-visible {
      outline: none;
      transform: translateY(-2px);
      border-color: #ffd166;
      box-shadow: 0 10px 22px rgba(0, 0, 0, 0.36), 0 0 16px rgba(244, 162, 97, 0.35);
      filter: brightness(1.1);
    }
    .kr-btn:active {
      transform: translateY(0) scale(0.98);
    }
    .kr-btn-primary {
      background: linear-gradient(135deg, #f7b267, #f4845f 55%, #e76f51);
      color: #241008;
      border-color: #fff0c2;
      box-shadow: 0 10px 26px rgba(231, 111, 81, 0.45);
    }
    .kr-btn-primary:hover, .kr-btn-primary:focus-visible {
      box-shadow: 0 14px 30px rgba(244, 162, 97, 0.6);
    }
    .kr-btn-ghost {
      background: rgba(255, 240, 224, 0.1);
      border-color: rgba(255, 228, 198, 0.28);
      font-size: 13px;
      padding: 9px 18px;
    }
    .kr-btn-danger {
      background: linear-gradient(135deg, rgba(168, 42, 62, 0.85), rgba(110, 24, 38, 0.9));
      border-color: rgba(255, 130, 145, 0.45);
    }

    /* ---- TITLE SCREEN ---- */
    .kr-title-screen {
      flex-direction: column;
      justify-content: space-between;
      align-items: flex-start;
      padding: clamp(22px, 5vw, 56px);
      background: radial-gradient(circle at 72% 45%, rgba(244, 162, 97, 0.08) 0%, rgba(16, 12, 20, 0.56) 72%);
      pointer-events: none;
    }
    .kr-title-top {
      width: 100%;
      display: flex;
      justify-content: flex-end;
      align-items: center;
      gap: 10px;
      pointer-events: auto;
    }
    .kr-pad-pill {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 7px 14px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 800;
      background: rgba(28, 36, 32, 0.78);
      border: 1px solid rgba(255, 220, 180, 0.3);
      backdrop-filter: blur(8px);
      color: #ebd8c8;
    }
    .kr-pad-dot {
      width: 9px;
      height: 9px;
      border-radius: 50%;
      background: #8a7e7b;
    }
    .kr-pad-pill.is-connected {
      border-color: rgba(94, 234, 132, 0.7);
      color: #d9ffe4;
    }
    .kr-pad-pill.is-connected .kr-pad-dot {
      background: #4ade80;
      box-shadow: 0 0 10px #4ade80;
    }

    .kr-title-card {
      max-width: 440px;
      padding: 28px 30px;
      pointer-events: auto;
      animation: krFloatSlow 5s ease-in-out infinite;
    }
    .kr-title-eyebrow {
      display: inline-block;
      font-size: 11px;
      font-weight: 900;
      letter-spacing: 2px;
      text-transform: uppercase;
      color: #ffd166;
      background: rgba(244, 162, 97, 0.18);
      border: 1px solid rgba(255, 209, 102, 0.4);
      padding: 4px 12px;
      border-radius: 999px;
      margin-bottom: 12px;
    }
    .kr-title-logo {
      margin: 0;
      font-size: clamp(36px, 5vw, 54px);
      line-height: 0.96;
      font-weight: 950;
      letter-spacing: 1px;
      background: linear-gradient(180deg, #fff8e8 0%, #ffd166 48%, #f4845f 100%);
      -webkit-background-clip: text;
      background-clip: text;
      color: transparent;
      filter: drop-shadow(0 6px 14px rgba(0, 0, 0, 0.5));
    }
    .kr-title-sub {
      margin: 10px 0 22px;
      font-size: 14px;
      line-height: 1.45;
      color: rgba(255, 238, 220, 0.85);
    }
    .kr-title-actions {
      display: flex;
      flex-direction: column;
      gap: 11px;
    }
    .kr-title-footer {
      font-size: 12px;
      color: rgba(255, 232, 204, 0.65);
      background: rgba(20, 16, 20, 0.45);
      padding: 6px 14px;
      border-radius: 999px;
      backdrop-filter: blur(6px);
      pointer-events: auto;
    }

    /* ---- WORLD MAP ---- */
    .kr-map-screen {
      flex-direction: column;
      padding: 18px 22px;
      gap: 14px;
      background: radial-gradient(circle at 50% 40%, #1c5363 0%, #162b3a 55%, #121826 100%);
    }
    .kr-map-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 12px;
      padding: 10px 18px;
    }
    .kr-map-title-group h2 {
      margin: 0;
      font-size: 22px;
      font-weight: 900;
      color: #ffe8c8;
      letter-spacing: 0.7px;
    }
    .kr-map-title-group span {
      font-size: 12px;
      color: rgba(255, 228, 198, 0.75);
    }
    .kr-map-header-right {
      display: flex;
      align-items: center;
      gap: 14px;
      flex-wrap: wrap;
    }
    .kr-toggle {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      cursor: pointer;
      font-size: 13px;
      font-weight: 800;
      color: #ffe8cc;
      background: rgba(255, 240, 224, 0.08);
      padding: 6px 12px;
      border-radius: 999px;
      border: 1px solid rgba(255, 214, 170, 0.3);
    }
    .kr-toggle input {
      accent-color: #f4a261;
      width: 16px;
      height: 16px;
      cursor: pointer;
    }

    .kr-map-body {
      flex: 1;
      min-height: 0;
      display: grid;
      grid-template-columns: 1fr 330px;
      gap: 16px;
    }
    .kr-map-canvas {
      position: relative;
      overflow: hidden;
      background: radial-gradient(circle at 25% 75%, rgba(244, 162, 97, 0.18), transparent 40%),
                  radial-gradient(circle at 80% 30%, rgba(255, 209, 102, 0.18), transparent 45%),
                  linear-gradient(180deg, #163b4f 0%, #1d5164 45%, #163547 100%);
    }
    .kr-map-svg {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
    }
    .kr-map-node {
      position: absolute;
      transform: translate(-50%, -50%);
      width: 68px;
      height: 68px;
      border-radius: 50%;
      border: 3px solid #fff2cc;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      color: #fff;
      font-weight: 900;
      box-shadow: 0 8px 20px rgba(0, 0, 0, 0.45);
      transition: transform 0.2s cubic-bezier(0.22, 1.5, 0.36, 1), filter 0.2s ease;
    }
    .kr-map-node:hover {
      transform: translate(-50%, -56%) scale(1.08);
    }
    .kr-map-node.is-selected {
      transform: translate(-50%, -56%) scale(1.16);
      animation: krNodePulse 1.8s ease-in-out infinite;
    }
    .kr-map-node.is-locked {
      filter: grayscale(0.8) brightness(0.62);
      border-color: rgba(220, 210, 200, 0.45);
    }
    .kr-map-node-num {
      font-size: 24px;
      line-height: 1;
      text-shadow: 0 2px 6px rgba(0, 0, 0, 0.65);
    }
    .kr-map-node-lock {
      font-size: 16px;
    }
    .kr-map-node-label {
      position: absolute;
      top: 76px;
      white-space: nowrap;
      font-size: 12px;
      font-weight: 800;
      padding: 3px 10px;
      border-radius: 999px;
      background: rgba(18, 22, 26, 0.85);
      border: 1px solid rgba(255, 224, 190, 0.3);
      color: #fff3e4;
      pointer-events: none;
    }
    .kr-map-node-badges {
      position: absolute;
      top: -16px;
      display: flex;
      gap: 3px;
      font-size: 11px;
      background: rgba(18, 16, 22, 0.8);
      padding: 2px 6px;
      border-radius: 999px;
      border: 1px solid rgba(255, 214, 130, 0.4);
      pointer-events: none;
    }

    .kr-map-preview {
      padding: 20px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 14px;
    }
    .kr-preview-biome {
      display: inline-block;
      font-size: 11px;
      font-weight: 900;
      letter-spacing: 1px;
      text-transform: uppercase;
      padding: 4px 10px;
      border-radius: 999px;
      margin-bottom: 8px;
      color: #1f1410;
    }
    .kr-preview-name {
      margin: 0;
      font-size: 26px;
      font-weight: 900;
      line-height: 1.1;
      color: #fff6ed;
    }
    .kr-preview-sub {
      margin: 6px 0 14px;
      font-size: 13px;
      color: rgba(255, 232, 208, 0.78);
    }
    .kr-preview-meta {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-bottom: 14px;
    }
    .kr-chip {
      font-size: 11px;
      font-weight: 800;
      padding: 4px 10px;
      border-radius: 999px;
      background: rgba(255, 240, 224, 0.12);
      border: 1px solid rgba(255, 224, 190, 0.25);
      color: #ffe8cc;
    }
    .kr-preview-stats {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
      margin-bottom: 12px;
    }
    .kr-stat-box {
      background: rgba(0, 0, 0, 0.28);
      border: 1px solid rgba(255, 224, 190, 0.18);
      border-radius: 12px;
      padding: 9px 11px;
    }
    .kr-stat-label {
      font-size: 10px;
      text-transform: uppercase;
      letter-spacing: 0.7px;
      color: rgba(255, 224, 190, 0.65);
    }
    .kr-stat-val {
      font-size: 16px;
      font-weight: 900;
      margin-top: 2px;
      color: #ffe8c8;
    }
    .kr-preview-collectibles {
      display: flex;
      flex-direction: column;
      gap: 8px;
      background: rgba(0, 0, 0, 0.25);
      border-radius: 14px;
      padding: 10px 12px;
      border: 1px solid rgba(255, 224, 190, 0.16);
      font-size: 12px;
    }
    .kr-coll-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .kr-mini-kira span {
      display: inline-grid;
      place-items: center;
      width: 20px;
      height: 20px;
      border-radius: 5px;
      font-size: 11px;
      font-weight: 900;
      margin-left: 2px;
      background: rgba(255, 255, 255, 0.08);
      color: rgba(255, 255, 255, 0.35);
    }
    .kr-mini-kira span.is-got {
      background: linear-gradient(135deg, #ffe066, #f4a261);
      color: #2f1606;
    }

    /* ---- CENTERED MODALS (Pause, Controls, Level Complete, Game Over, Finale) ---- */
    .kr-modal-screen {
      justify-content: center;
      align-items: center;
      padding: 20px;
      background: rgba(14, 10, 18, 0.62);
      backdrop-filter: blur(5px);
    }
    .kr-modal-card {
      width: min(720px, 94vw);
      max-height: 92vh;
      overflow-y: auto;
      padding: 26px 30px;
    }
    .kr-modal-card.is-narrow {
      width: min(490px, 92vw);
    }
    .kr-modal-title {
      margin: 0 0 6px;
      font-size: 30px;
      font-weight: 950;
      text-align: center;
      letter-spacing: 0.8px;
      background: linear-gradient(180deg, #fff6e6, #ffd166 65%, #f4845f);
      -webkit-background-clip: text;
      background-clip: text;
      color: transparent;
    }
    .kr-modal-sub {
      margin: 0 0 20px;
      text-align: center;
      font-size: 14px;
      color: rgba(255, 232, 208, 0.8);
    }

    .kr-pause-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 20px;
      align-items: start;
    }
    .kr-pause-actions {
      display: flex;
      flex-direction: column;
      gap: 9px;
    }
    .kr-volume-box {
      background: rgba(0, 0, 0, 0.28);
      border: 1px solid rgba(255, 224, 190, 0.2);
      border-radius: 16px;
      padding: 14px;
      display: flex;
      flex-direction: column;
      gap: 11px;
    }
    .kr-slider-row {
      display: flex;
      flex-direction: column;
      gap: 4px;
      font-size: 12px;
      font-weight: 800;
      color: #ffe8cc;
    }
    .kr-slider-row input[type="range"] {
      width: 100%;
      accent-color: #f4a261;
      cursor: pointer;
    }

    .kr-controls-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
      margin-top: 12px;
    }
    .kr-ctrl-col {
      background: rgba(0, 0, 0, 0.28);
      border: 1px solid rgba(255, 224, 190, 0.2);
      border-radius: 14px;
      padding: 12px 14px;
      font-size: 12px;
    }
    .kr-ctrl-col h4 {
      margin: 0 0 8px;
      font-size: 12px;
      letter-spacing: 0.8px;
      text-transform: uppercase;
      color: #ffd166;
    }
    .kr-ctrl-item {
      display: flex;
      justify-content: space-between;
      gap: 8px;
      padding: 3px 0;
      border-bottom: 1px dashed rgba(255, 224, 190, 0.1);
    }
    .kr-ctrl-item:last-child { border-bottom: none; }
    .kr-ctrl-key {
      font-weight: 900;
      color: #fff3d6;
      white-space: nowrap;
    }

    /* Level Complete */
    .kr-results-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 12px;
      margin-bottom: 18px;
    }
    .kr-result-tile {
      background: rgba(0, 0, 0, 0.3);
      border: 1px solid rgba(255, 224, 190, 0.22);
      border-radius: 16px;
      padding: 14px;
      text-align: center;
    }
    .kr-result-tile .label {
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.8px;
      color: rgba(255, 228, 198, 0.72);
    }
    .kr-result-tile .value {
      font-size: 24px;
      font-weight: 950;
      color: #fff6ed;
      margin-top: 4px;
    }
    .kr-result-badge {
      display: inline-block;
      margin-top: 6px;
      font-size: 11px;
      font-weight: 900;
      padding: 2px 10px;
      border-radius: 999px;
      background: linear-gradient(135deg, #ffe066, #f4a261);
      color: #2b1408;
    }
    .kr-row-actions {
      display: flex;
      gap: 10px;
      justify-content: center;
      flex-wrap: wrap;
      margin-top: 10px;
    }

    @media (max-width: 820px) {
      .kr-map-body { grid-template-columns: 1fr; }
      .kr-pause-grid, .kr-controls-grid { grid-template-columns: 1fr; }
      .kr-map-canvas { min-height: 290px; }
    }
  `;
  document.head.appendChild(style);
}

export class MenuScreens {
  private container: HTMLElement;
  private callbacks: MenuCallbacks;
  private root: HTMLDivElement;

  private titleEl: HTMLDivElement;
  private mapEl: HTMLDivElement;
  private pauseEl: HTMLDivElement;
  private controlsEl: HTMLDivElement;
  private completeEl: HTMLDivElement;
  private gameOverEl: HTMLDivElement;
  private victoryEl: HTMLDivElement;

  private currentLevels: LevelDefinition[] = [];
  private currentSave: SaveData | null = null;
  private selectedLevelId = 1;
  private mapActive = false;
  private gamepadConnected = false;
  private gamepadName = '';
  private returnToScreen: 'title' | 'none' = 'title';

  private onKeyDown = (e: KeyboardEvent): void => {
    if (!this.mapActive || this.currentLevels.length === 0) return;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
      e.preventDefault();
      this.moveMapSelection(1);
    } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
      e.preventDefault();
      this.moveMapSelection(-1);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      this.tryLaunchSelectedLevel();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      this.callbacks.onUiSelect?.();
      this.callbacks.onBackToTitle?.();
      if (this.currentSave) this.showTitle(this.currentSave);
    }
  };

  constructor(container: HTMLElement, callbacks: MenuCallbacks = {}) {
    ensureMenuStyles();
    this.container = container;
    this.callbacks = callbacks;

    this.root = document.createElement('div');
    this.root.className = 'kr-menu-root';

    this.titleEl = this.createScreen('kr-title-screen');
    this.mapEl = this.createScreen('kr-map-screen');
    this.pauseEl = this.createScreen('kr-modal-screen');
    this.controlsEl = this.createScreen('kr-modal-screen');
    this.completeEl = this.createScreen('kr-modal-screen');
    this.gameOverEl = this.createScreen('kr-modal-screen');
    this.victoryEl = this.createScreen('kr-modal-screen');

    this.root.append(
      this.titleEl,
      this.mapEl,
      this.pauseEl,
      this.controlsEl,
      this.completeEl,
      this.gameOverEl,
      this.victoryEl
    );
    this.container.appendChild(this.root);

    window.addEventListener('keydown', this.onKeyDown);
  }

  private createScreen(cls: string): HTMLDivElement {
    const el = document.createElement('div');
    el.className = `kr-screen ${cls}`;
    return el;
  }

  public setGamepadStatus(connected: boolean, name = ''): void {
    this.gamepadConnected = connected;
    this.gamepadName = name;
    const pill = this.titleEl.querySelector('.kr-pad-pill');
    if (pill) {
      pill.classList.toggle('is-connected', connected);
      const label = pill.querySelector('.kr-pad-label');
      if (label) {
        label.textContent = connected
          ? `Mando Xbox conectado${name ? `: ${name.slice(0, 26)}` : ''}`
          : 'Mando Xbox no detectado';
      }
    }
  }

  public hideAll(): void {
    this.mapActive = false;
    [
      this.titleEl,
      this.mapEl,
      this.pauseEl,
      this.controlsEl,
      this.completeEl,
      this.gameOverEl,
      this.victoryEl,
    ].forEach((el) => el.classList.remove('is-active'));
  }

  public showTitle(save: SaveData): void {
    this.hideAll();
    this.currentSave = save;

    const totalCrystals = Object.values(save.levels).reduce(
      (acc, l) => acc + l.starCrystals.filter(Boolean).length,
      0
    );
    const totalGemsBadges = Object.values(save.levels).filter((l) => l.allCratesGem).length;

    this.titleEl.innerHTML = `
      <div class="kr-title-top">
        <div class="kr-pad-pill ${this.gamepadConnected ? 'is-connected' : ''}">
          <span class="kr-pad-dot"></span>
          <span class="kr-pad-label">${
            this.gamepadConnected
              ? `Mando Xbox conectado${this.gamepadName ? `: ${escapeHtml(this.gamepadName.slice(0, 26))}` : ''}`
              : 'Mando Xbox no detectado'
          }</span>
        </div>
        <button class="kr-btn kr-btn-ghost" data-act="mute" title="Silenciar audio">
          ${save.muted ? '🔇' : '🔊'} ${save.muted ? 'Silencio' : 'Audio'}
        </button>
      </div>

      <div class="kr-panel kr-title-card">
        <span class="kr-title-eyebrow">Aventura 3D • Edición Kitsune</span>
        <h1 class="kr-title-logo">KITSUNE<br/>RUSH 3D</h1>
        <p class="kr-title-sub">
          Acompaña a Kira a través de 5 mundos mágicos, destruye cajas, domina los barriles cañón y desafía a Lord Kitsunebi.
        </p>
        <div class="kr-title-actions">
          <button class="kr-btn kr-btn-primary" data-act="play">▶ JUGAR</button>
          <button class="kr-btn" data-act="map">🗺 MAPA DE MUNDOS</button>
          <button class="kr-btn kr-btn-ghost" data-act="controls">🎮 CONTROLES</button>
        </div>
      </div>

      <div class="kr-title-footer">
        Progreso: ${totalCrystals}/15 Cristales Estelares • ${totalGemsBadges}/5 Gemas de Cajas
      </div>
    `;

    this.titleEl.querySelector('[data-act="play"]')?.addEventListener('click', () => {
      this.callbacks.onUiSelect?.();
      if (this.callbacks.onPlayNext) {
        this.callbacks.onPlayNext();
      } else {
        this.callbacks.onSelectLevel?.(Math.max(1, save.unlockedLevel));
      }
    });
    this.titleEl.querySelector('[data-act="map"]')?.addEventListener('click', () => {
      this.callbacks.onUiSelect?.();
      this.callbacks.onOpenWorldMap?.();
    });
    this.titleEl.querySelector('[data-act="controls"]')?.addEventListener('click', () => {
      this.callbacks.onUiSelect?.();
      this.returnToScreen = 'title';
      this.showControlsModal();
    });
    this.titleEl.querySelector('[data-act="mute"]')?.addEventListener('click', () => {
      const nextMuted = !save.muted;
      save.muted = nextMuted;
      this.callbacks.onVolumeChange?.(save.musicVolume, save.sfxVolume, nextMuted);
      this.callbacks.onUiSelect?.();
      this.showTitle(save);
    });

    this.titleEl.classList.add('is-active');
  }

  public showWorldMap(levels: LevelDefinition[], save: SaveData): void {
    this.hideAll();
    this.currentLevels = levels;
    this.currentSave = save;
    this.mapActive = true;

    if (!levels.some((l) => l.id === this.selectedLevelId)) {
      this.selectedLevelId = Math.min(save.unlockedLevel || 1, levels[levels.length - 1]?.id ?? 1);
    }

    const totalCrystals = levels.reduce(
      (sum, l) => sum + (save.levels[l.id]?.starCrystals.filter(Boolean).length ?? 0),
      0
    );

    const pathPoints = levels
      .map((_, i) => {
        const p = NODE_POSITIONS[i] ?? { x: 15 + i * 17, y: 50 };
        return `${p.x * 10},${p.y * 5.2}`;
      })
      .join(' L ');

    const nodesHtml = levels
      .map((lvl, i) => {
        const pos = NODE_POSITIONS[i] ?? { x: 15 + i * 17, y: 50 };
        const unlocked = save.unlockAll || lvl.id <= save.unlockedLevel;
        const prog = save.levels[lvl.id];
        const biome = BIOME_COLORS[lvl.biome];
        const isSelected = lvl.id === this.selectedLevelId;
        const badges = [
          prog?.allCratesGem ? '💎' : '',
          prog?.kiraComplete ? '★' : '',
          prog?.starCrystals?.every(Boolean) ? '✦' : '',
        ]
          .filter(Boolean)
          .join('');

        return `
          <button
            class="kr-map-node ${isSelected ? 'is-selected' : ''} ${unlocked ? '' : 'is-locked'}"
            style="left:${pos.x}%; top:${pos.y}%; background: radial-gradient(circle at 35% 30%, ${biome.accent}, ${biome.bg});"
            data-level-id="${lvl.id}"
            title="${escapeHtml(lvl.name)}"
          >
            ${badges ? `<span class="kr-map-node-badges">${badges}</span>` : ''}
            ${unlocked ? `<span class="kr-map-node-num">${lvl.id}</span>` : `<span class="kr-map-node-lock">🔒</span>`}
            <span class="kr-map-node-label">${escapeHtml(lvl.name)}</span>
          </button>
        `;
      })
      .join('');

    this.mapEl.innerHTML = `
      <div class="kr-panel kr-map-header">
        <div class="kr-map-title-group">
          <h2>MAPA DE MUNDOS</h2>
          <span>Archipiélago Kitsune • ${totalCrystals}/${levels.length * 3} Cristales Estelares</span>
        </div>
        <div class="kr-map-header-right">
          <label class="kr-toggle">
            <input type="checkbox" data-act="unlock-all" ${save.unlockAll ? 'checked' : ''} />
            <span>Modo Libre (Desbloquear Todos)</span>
          </label>
          <button class="kr-btn kr-btn-ghost" data-act="back-title">← Título</button>
        </div>
      </div>

      <div class="kr-map-body">
        <div class="kr-panel kr-map-canvas">
          <svg class="kr-map-svg" viewBox="0 0 1000 520" preserveAspectRatio="none">
            <!-- Stylized floating archipelago islands -->
            <ellipse cx="160" cy="370" rx="115" ry="62" fill="#2f5236" stroke="#85b777" stroke-width="4" opacity="0.9"/>
            <ellipse cx="330" cy="225" rx="110" ry="56" fill="#245864" stroke="#6ccad8" stroke-width="4" opacity="0.9"/>
            <ellipse cx="520" cy="335" rx="120" ry="58" fill="#3a2858" stroke="#c388ff" stroke-width="4" opacity="0.9"/>
            <ellipse cx="700" cy="195" rx="115" ry="58" fill="#5b2620" stroke="#ff865c" stroke-width="4" opacity="0.9"/>
            <ellipse cx="860" cy="305" rx="112" ry="60" fill="#253064" stroke="#ffd166" stroke-width="4" opacity="0.95"/>

            <!-- Golden winding path -->
            <path d="M ${pathPoints}" fill="none" stroke="rgba(0,0,0,0.45)" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M ${pathPoints}" fill="none" stroke="#ffd166" stroke-width="8" stroke-dasharray="16 14" stroke-linecap="round" stroke-linejoin="round"/>

            <!-- Sparkle stars -->
            <circle cx="95" cy="90" r="3" fill="#ffe6a3" opacity="0.7"/>
            <circle cx="445" cy="70" r="2.5" fill="#fff" opacity="0.6"/>
            <circle cx="810" cy="80" r="3.5" fill="#ffd166" opacity="0.8"/>
            <circle cx="910" cy="435" r="2.5" fill="#b8f2ff" opacity="0.7"/>
          </svg>
          ${nodesHtml}
        </div>

        <aside class="kr-panel kr-map-preview"></aside>
      </div>
    `;

    this.renderMapPreview();

    this.mapEl.querySelectorAll('.kr-map-node').forEach((node) => {
      node.addEventListener('click', () => {
        const id = Number(node.getAttribute('data-level-id'));
        if (!Number.isFinite(id)) return;
        this.callbacks.onUiSelect?.();
        if (this.selectedLevelId === id) {
          this.tryLaunchSelectedLevel();
        } else {
          this.selectedLevelId = id;
          this.mapEl.querySelectorAll('.kr-map-node').forEach((n) => {
            n.classList.toggle('is-selected', Number(n.getAttribute('data-level-id')) === id);
          });
          this.renderMapPreview();
        }
      });
    });

    this.mapEl.querySelector('[data-act="unlock-all"]')?.addEventListener('change', (e) => {
      const checked = (e.target as HTMLInputElement).checked;
      save.unlockAll = checked;
      this.callbacks.onUiSelect?.();
      this.callbacks.onToggleUnlockAll?.(checked);
      this.showWorldMap(levels, save);
    });

    this.mapEl.querySelector('[data-act="back-title"]')?.addEventListener('click', () => {
      this.callbacks.onUiSelect?.();
      this.callbacks.onBackToTitle?.();
      this.showTitle(save);
    });

    this.mapEl.classList.add('is-active');
  }

  private renderMapPreview(): void {
    const previewEl = this.mapEl.querySelector('.kr-map-preview');
    if (!previewEl || !this.currentSave) return;
    const lvl = this.currentLevels.find((l) => l.id === this.selectedLevelId) ?? this.currentLevels[0];
    if (!lvl) return;

    const unlocked = this.currentSave.unlockAll || lvl.id <= this.currentSave.unlockedLevel;
    const prog = this.currentSave.levels[lvl.id];
    const biome = BIOME_COLORS[lvl.biome];
    const letters = ['K', 'I', 'R', 'A'];

    previewEl.innerHTML = `
      <div>
        <span class="kr-preview-biome" style="background:${biome.accent}">Nivel ${lvl.id} • ${biome.chip}</span>
        <h3 class="kr-preview-name">${escapeHtml(lvl.name)}</h3>
        <p class="kr-preview-sub">${escapeHtml(lvl.subtitle)}</p>

        <div class="kr-preview-meta">
          <span class="kr-chip">Dificultad: ${escapeHtml(lvl.difficultyLabel)}</span>
          ${lvl.hasPhaseShift ? `<span class="kr-chip" style="border-color:#ff4fd8;color:#ffc4f2">✦ Cambio de Fase</span>` : ''}
          ${lvl.hasBoss ? `<span class="kr-chip" style="border-color:#ff6b6b;color:#ffc9c9">👑 Jefe Final</span>` : ''}
        </div>

        <div class="kr-preview-stats">
          <div class="kr-stat-box">
            <div class="kr-stat-label">Mejor Tiempo</div>
            <div class="kr-stat-val">${formatTime(prog?.bestTimeSec)}</div>
          </div>
          <div class="kr-stat-box">
            <div class="kr-stat-label">Récord Gemas</div>
            <div class="kr-stat-val">💎 ${prog?.bestGems ?? 0}</div>
          </div>
        </div>

        <div class="kr-preview-collectibles">
          <div class="kr-coll-row">
            <span>Gema Todas las Cajas</span>
            <strong>${prog?.allCratesGem ? '💎 Obtenida' : '○ Pendiente'}</strong>
          </div>
          <div class="kr-coll-row">
            <span>Letras K-I-R-A</span>
            <span class="kr-mini-kira">
              ${letters.map((ch) => `<span class="${prog?.kiraComplete ? 'is-got' : ''}">${ch}</span>`).join('')}
            </span>
          </div>
          <div class="kr-coll-row">
            <span>Cristales Estelares</span>
            <strong>${(prog?.starCrystals ?? [false, false, false]).map((got) => (got ? '✦' : '✧')).join(' ')}</strong>
          </div>
        </div>
      </div>

      <div>
        <button class="kr-btn ${unlocked ? 'kr-btn-primary' : ''}" style="width:100%" data-act="play-selected" ${unlocked ? '' : 'disabled'}>
          ${unlocked ? `▶ JUGAR NIVEL ${lvl.id}` : '🔒 NIVEL BLOQUEADO'}
        </button>
        <p style="margin:8px 0 0; font-size:11px; text-align:center; color:rgba(255,232,204,0.6)">
          ← / → para elegir • Enter para jugar
        </p>
      </div>
    `;

    previewEl.querySelector('[data-act="play-selected"]')?.addEventListener('click', () => {
      this.tryLaunchSelectedLevel();
    });
  }

  private moveMapSelection(dir: -1 | 1): void {
    const idx = this.currentLevels.findIndex((l) => l.id === this.selectedLevelId);
    if (idx === -1) return;
    const nextIdx = (idx + dir + this.currentLevels.length) % this.currentLevels.length;
    this.selectedLevelId = this.currentLevels[nextIdx].id;
    this.callbacks.onUiSelect?.();
    this.mapEl.querySelectorAll('.kr-map-node').forEach((n) => {
      n.classList.toggle('is-selected', Number(n.getAttribute('data-level-id')) === this.selectedLevelId);
    });
    this.renderMapPreview();
  }

  private tryLaunchSelectedLevel(): void {
    if (!this.currentSave) return;
    const lvl = this.currentLevels.find((l) => l.id === this.selectedLevelId);
    if (!lvl) return;
    const unlocked = this.currentSave.unlockAll || lvl.id <= this.currentSave.unlockedLevel;
    if (!unlocked) return;
    this.callbacks.onUiSelect?.();
    this.callbacks.onSelectLevel?.(lvl.id);
  }

  public showPause(save: SaveData, inputMode: 'xbox' | 'keyboard' = 'keyboard'): void {
    this.hideAll();
    this.currentSave = save;

    this.pauseEl.innerHTML = `
      <div class="kr-panel kr-modal-card">
        <h2 class="kr-modal-title">PAUSA</h2>
        <p class="kr-modal-sub">Entrada activa: ${inputMode === 'xbox' ? '🎮 Mando Xbox' : '⌨️ Teclado'}</p>

        <div class="kr-pause-grid">
          <div class="kr-pause-actions">
            <button class="kr-btn kr-btn-primary" data-act="resume">▶ Continuar</button>
            <button class="kr-btn" data-act="restart-cp">↺ Reiniciar Checkpoint</button>
            <button class="kr-btn" data-act="restart-lvl">↻ Reiniciar Nivel</button>
            <button class="kr-btn" data-act="back-map">🗺 Mapa de Mundos</button>
            <button class="kr-btn kr-btn-ghost" data-act="back-title">⌂ Pantalla de Título</button>
          </div>

          <div class="kr-volume-box">
            <label class="kr-slider-row">
              <span>Música: <strong data-lbl="music">${Math.round(save.musicVolume * 100)}%</strong></span>
              <input type="range" min="0" max="100" value="${Math.round(save.musicVolume * 100)}" data-act="vol-music" />
            </label>
            <label class="kr-slider-row">
              <span>Efectos (SFX): <strong data-lbl="sfx">${Math.round(save.sfxVolume * 100)}%</strong></span>
              <input type="range" min="0" max="100" value="${Math.round(save.sfxVolume * 100)}" data-act="vol-sfx" />
            </label>
            <button class="kr-btn kr-btn-ghost" data-act="mute">${save.muted ? '🔇 Activar Audio' : '🔊 Silenciar Todo'}</button>
          </div>
        </div>

        ${this.controlsCardHtml()}
      </div>
    `;

    this.pauseEl.querySelector('[data-act="resume"]')?.addEventListener('click', () => {
      this.callbacks.onUiSelect?.();
      this.callbacks.onResume?.();
    });
    this.pauseEl.querySelector('[data-act="restart-cp"]')?.addEventListener('click', () => {
      this.callbacks.onUiSelect?.();
      this.callbacks.onRestartCheckpoint?.();
    });
    this.pauseEl.querySelector('[data-act="restart-lvl"]')?.addEventListener('click', () => {
      this.callbacks.onUiSelect?.();
      this.callbacks.onRestartLevel?.();
    });
    this.pauseEl.querySelector('[data-act="back-map"]')?.addEventListener('click', () => {
      this.callbacks.onUiSelect?.();
      this.callbacks.onBackToMap?.();
    });
    this.pauseEl.querySelector('[data-act="back-title"]')?.addEventListener('click', () => {
      this.callbacks.onUiSelect?.();
      this.callbacks.onBackToTitle?.();
    });

    const musicInput = this.pauseEl.querySelector<HTMLInputElement>('[data-act="vol-music"]');
    const sfxInput = this.pauseEl.querySelector<HTMLInputElement>('[data-act="vol-sfx"]');
    const musicLbl = this.pauseEl.querySelector('[data-lbl="music"]');
    const sfxLbl = this.pauseEl.querySelector('[data-lbl="sfx"]');

    musicInput?.addEventListener('input', () => {
      const v = Number(musicInput.value) / 100;
      save.musicVolume = v;
      if (musicLbl) musicLbl.textContent = `${Math.round(v * 100)}%`;
      this.callbacks.onVolumeChange?.(save.musicVolume, save.sfxVolume, save.muted);
    });
    sfxInput?.addEventListener('input', () => {
      const v = Number(sfxInput.value) / 100;
      save.sfxVolume = v;
      if (sfxLbl) sfxLbl.textContent = `${Math.round(v * 100)}%`;
      this.callbacks.onVolumeChange?.(save.musicVolume, save.sfxVolume, save.muted);
    });
    this.pauseEl.querySelector('[data-act="mute"]')?.addEventListener('click', () => {
      save.muted = !save.muted;
      this.callbacks.onVolumeChange?.(save.musicVolume, save.sfxVolume, save.muted);
      this.callbacks.onUiSelect?.();
      this.showPause(save, inputMode);
    });

    this.pauseEl.classList.add('is-active');
  }

  public showControlsModal(): void {
    this.hideAll();
    this.controlsEl.innerHTML = `
      <div class="kr-panel kr-modal-card">
        <h2 class="kr-modal-title">CONTROLES</h2>
        <p class="kr-modal-sub">Compatibilidad completa con mando Xbox (Plug & Play) y teclado</p>
        ${this.controlsCardHtml()}
        <div class="kr-row-actions" style="margin-top:18px">
          <button class="kr-btn kr-btn-primary" data-act="close">Entendido</button>
        </div>
      </div>
    `;
    this.controlsEl.querySelector('[data-act="close"]')?.addEventListener('click', () => {
      this.callbacks.onUiSelect?.();
      if (this.returnToScreen === 'title' && this.currentSave) {
        this.showTitle(this.currentSave);
      } else {
        this.hideAll();
      }
    });
    this.controlsEl.classList.add('is-active');
  }

  public showLevelComplete(result: LevelCompleteResult): void {
    this.hideAll();
    const letters = ['K', 'I', 'R', 'A'];
    const canNext = result.hasNextLevel !== false && !result.isFinalLevel;

    this.completeEl.innerHTML = `
      <div class="kr-panel kr-modal-card is-narrow">
        <h2 class="kr-modal-title">¡NIVEL COMPLETADO!</h2>
        <p class="kr-modal-sub">Nivel ${result.levelId} — ${escapeHtml(result.levelName)}</p>

        <div class="kr-results-grid">
          <div class="kr-result-tile">
            <div class="label">Gemas</div>
            <div class="value">💎 ${result.gems}${result.totalGems > 0 ? `/${result.totalGems}` : ''}</div>
          </div>
          <div class="kr-result-tile">
            <div class="label">Cajas Rotas</div>
            <div class="value">📦 ${result.cratesBroken}/${result.totalCrates}</div>
            ${result.allCratesGem ? `<div class="kr-result-badge">¡Gema Todas las Cajas!</div>` : ''}
          </div>
          <div class="kr-result-tile">
            <div class="label">Letras K-I-R-A</div>
            <div class="value kr-mini-kira" style="margin-top:8px">
              ${letters.map((ch, i) => `<span class="${result.kiraLetters[i] ? 'is-got' : ''}" style="width:28px;height:28px;font-size:15px">${ch}</span>`).join('')}
            </div>
            ${result.kiraComplete ? `<div class="kr-result-badge">¡Bonus K-I-R-A!</div>` : ''}
          </div>
          <div class="kr-result-tile">
            <div class="label">Cristales Estelares</div>
            <div class="value">${result.starCrystals.map((got) => (got ? '✦' : '✧')).join(' ')}</div>
            <div class="label" style="margin-top:6px">Tiempo: ${formatTime(result.clearTimeSec)}</div>
          </div>
        </div>

        <div class="kr-row-actions">
          ${canNext ? `<button class="kr-btn kr-btn-primary" data-act="next">Siguiente Nivel ▶</button>` : ''}
          <button class="kr-btn ${canNext ? '' : 'kr-btn-primary'}" data-act="map">🗺 Mapa</button>
          <button class="kr-btn kr-btn-ghost" data-act="retry">↻ Repetir</button>
        </div>
      </div>
    `;

    this.completeEl.querySelector('[data-act="next"]')?.addEventListener('click', () => {
      this.callbacks.onUiSelect?.();
      this.callbacks.onPlayNext?.();
    });
    this.completeEl.querySelector('[data-act="map"]')?.addEventListener('click', () => {
      this.callbacks.onUiSelect?.();
      this.callbacks.onOpenWorldMap?.();
    });
    this.completeEl.querySelector('[data-act="retry"]')?.addEventListener('click', () => {
      this.callbacks.onUiSelect?.();
      this.callbacks.onRestartLevel?.();
    });

    this.completeEl.classList.add('is-active');
  }

  public showGameOver(): void {
    this.hideAll();
    this.gameOverEl.innerHTML = `
      <div class="kr-panel kr-modal-card is-narrow">
        <h2 class="kr-modal-title" style="background:linear-gradient(180deg,#ffd6d6,#ff5d73);-webkit-background-clip:text;background-clip:text;">FIN DEL JUEGO</h2>
        <p class="kr-modal-sub">¡No te rindas! Kira puede volver a intentarlo.</p>
        <div class="kr-row-actions" style="flex-direction:column">
          <button class="kr-btn kr-btn-primary" data-act="restart-lvl">↻ Reintentar Nivel</button>
          <button class="kr-btn" data-act="restart-cp">↺ Volver al Checkpoint</button>
          <button class="kr-btn kr-btn-ghost" data-act="map">🗺 Mapa de Mundos</button>
        </div>
      </div>
    `;
    this.gameOverEl.querySelector('[data-act="restart-lvl"]')?.addEventListener('click', () => {
      this.callbacks.onUiSelect?.();
      this.callbacks.onRestartLevel?.();
    });
    this.gameOverEl.querySelector('[data-act="restart-cp"]')?.addEventListener('click', () => {
      this.callbacks.onUiSelect?.();
      this.callbacks.onRestartCheckpoint?.();
    });
    this.gameOverEl.querySelector('[data-act="map"]')?.addEventListener('click', () => {
      this.callbacks.onUiSelect?.();
      this.callbacks.onBackToMap?.();
    });
    this.gameOverEl.classList.add('is-active');
  }

  public showVictoryFinale(save: SaveData): void {
    this.hideAll();
    this.currentSave = save;
    const entries = Object.values(save.levels);
    const totalGems = entries.reduce((s, l) => s + l.bestGems, 0);
    const cratesGems = entries.filter((l) => l.allCratesGem).length;
    const kiraSets = entries.filter((l) => l.kiraComplete).length;
    const crystals = entries.reduce((s, l) => s + l.starCrystals.filter(Boolean).length, 0);

    this.victoryEl.innerHTML = `
      <div class="kr-panel kr-modal-card is-narrow">
        <h2 class="kr-modal-title">¡VICTORIA FINAL!</h2>
        <p class="kr-modal-sub">Has derrotado a Lord Kitsunebi y devuelto la luz a la Ciudadela Estelar.</p>
        <div class="kr-results-grid">
          <div class="kr-result-tile">
            <div class="label">Récord Gemas</div>
            <div class="value">💎 ${totalGems}</div>
          </div>
          <div class="kr-result-tile">
            <div class="label">Cristales Estelares</div>
            <div class="value">✦ ${crystals}/15</div>
          </div>
          <div class="kr-result-tile">
            <div class="label">Gemas de Cajas</div>
            <div class="value">📦 ${cratesGems}/5</div>
          </div>
          <div class="kr-result-tile">
            <div class="label">Sets K-I-R-A</div>
            <div class="value">★ ${kiraSets}/5</div>
          </div>
        </div>
        <div class="kr-row-actions">
          <button class="kr-btn kr-btn-primary" data-act="map">🗺 Mapa de Mundos</button>
          <button class="kr-btn kr-btn-ghost" data-act="title">⌂ Título</button>
        </div>
      </div>
    `;
    this.victoryEl.querySelector('[data-act="map"]')?.addEventListener('click', () => {
      this.callbacks.onUiSelect?.();
      this.callbacks.onOpenWorldMap?.();
    });
    this.victoryEl.querySelector('[data-act="title"]')?.addEventListener('click', () => {
      this.callbacks.onUiSelect?.();
      this.callbacks.onBackToTitle?.();
    });
    this.victoryEl.classList.add('is-active');
  }

  public dispose(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    this.root.remove();
  }

  private controlsCardHtml(): string {
    return `
      <div class="kr-controls-grid">
        <div class="kr-ctrl-col">
          <h4>🎮 Mando Xbox</h4>
          <div class="kr-ctrl-item"><span>Moverse / Cámara</span><span class="kr-ctrl-key">Stick Izq / Der</span></div>
          <div class="kr-ctrl-item"><span>Salto / Doble / Planeo</span><span class="kr-ctrl-key">A (mantener)</span></div>
          <div class="kr-ctrl-item"><span>Ataque Giro</span><span class="kr-ctrl-key">X</span></div>
          <div class="kr-ctrl-item"><span>Rodar / Golpe en picado</span><span class="kr-ctrl-key">B o RB</span></div>
          <div class="kr-ctrl-item"><span>Cambio de Fase</span><span class="kr-ctrl-key">Y o LB</span></div>
          <div class="kr-ctrl-item"><span>Pausa / Checkpoint</span><span class="kr-ctrl-key">Start / Back</span></div>
        </div>
        <div class="kr-ctrl-col">
          <h4>⌨️ Teclado</h4>
          <div class="kr-ctrl-item"><span>Moverse</span><span class="kr-ctrl-key">WASD / Flechas</span></div>
          <div class="kr-ctrl-item"><span>Salto / Doble / Planeo</span><span class="kr-ctrl-key">Espacio</span></div>
          <div class="kr-ctrl-item"><span>Ataque Giro</span><span class="kr-ctrl-key">J / Z / Clic</span></div>
          <div class="kr-ctrl-item"><span>Rodar / Golpe en picado</span><span class="kr-ctrl-key">Shift / C / Ctrl</span></div>
          <div class="kr-ctrl-item"><span>Cambio de Fase</span><span class="kr-ctrl-key">E / Q</span></div>
          <div class="kr-ctrl-item"><span>Pausa / Checkpoint</span><span class="kr-ctrl-key">Esc o P / R</span></div>
        </div>
      </div>
    `;
  }
}
