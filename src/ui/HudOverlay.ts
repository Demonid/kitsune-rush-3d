import type { HudState } from '../types';

const HUD_STYLE_ID = 'kitsune-hud-styles';

function ensureHudStyles(): void {
  if (document.getElementById(HUD_STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = HUD_STYLE_ID;
  style.textContent = `
    .kr-hud-root {
      position: fixed;
      inset: 0;
      pointer-events: none;
      z-index: 20;
      font-family: 'Segoe UI', 'Trebuchet MS', system-ui, -apple-system, sans-serif;
      color: #fff6ed;
      user-select: none;
      opacity: 0;
      transition: opacity 0.25s ease;
    }
    .kr-hud-root.is-visible {
      opacity: 1;
    }

    .kr-hud-glass {
      background: linear-gradient(145deg, rgba(36, 48, 41, 0.78), rgba(26, 20, 26, 0.72));
      border: 1.5px solid rgba(255, 214, 170, 0.34);
      box-shadow: 0 10px 28px rgba(0, 0, 0, 0.32), inset 0 1px 0 rgba(255, 240, 224, 0.22);
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
    }

    /* Top Left */
    .kr-hud-tl {
      position: absolute;
      top: 16px;
      left: 18px;
      display: flex;
      flex-direction: column;
      gap: 8px;
      align-items: flex-start;
    }
    .kr-hud-level-pill {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 5px 14px;
      border-radius: 999px;
      font-size: 13px;
      font-weight: 800;
      letter-spacing: 0.6px;
      text-transform: uppercase;
      color: #ffe8cc;
    }
    .kr-hud-level-num {
      background: linear-gradient(135deg, #f4a261, #e76f51);
      color: #1f1412;
      border-radius: 999px;
      padding: 1px 8px;
      font-size: 11px;
      font-weight: 900;
    }
    .kr-hud-vitals {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 7px 14px;
      border-radius: 16px;
    }
    .kr-hud-hearts {
      display: flex;
      align-items: center;
      gap: 5px;
    }
    .kr-hud-heart {
      width: 24px;
      height: 24px;
      filter: drop-shadow(0 2px 5px rgba(231, 76, 94, 0.55));
      transition: transform 0.2s cubic-bezier(0.22, 1.4, 0.36, 1), opacity 0.2s ease;
    }
    .kr-hud-heart.is-empty {
      opacity: 0.28;
      filter: grayscale(1);
      transform: scale(0.86);
    }
    .kr-hud-shield {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 3px 10px;
      border-radius: 999px;
      background: linear-gradient(135deg, rgba(114, 239, 221, 0.28), rgba(78, 168, 222, 0.32));
      border: 1px solid rgba(130, 245, 255, 0.72);
      color: #c8fbff;
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 0.4px;
      box-shadow: 0 0 14px rgba(86, 207, 225, 0.4);
      animation: krHudPulse 1.8s ease-in-out infinite;
    }
    .kr-hud-shield.is-hidden {
      display: none;
    }

    /* Top Center */
    .kr-hud-tc {
      position: absolute;
      top: 16px;
      left: 50%;
      transform: translateX(-50%);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
      min-width: 220px;
    }
    .kr-hud-boss {
      width: min(440px, 44vw);
      padding: 9px 16px 11px;
      border-radius: 16px;
      border-color: rgba(255, 110, 100, 0.58);
      background: linear-gradient(160deg, rgba(52, 18, 24, 0.88), rgba(22, 12, 18, 0.84));
      box-shadow: 0 12px 30px rgba(0, 0, 0, 0.45), 0 0 22px rgba(255, 70, 80, 0.22);
    }
    .kr-hud-boss.is-hidden {
      display: none;
    }
    .kr-hud-boss-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 6px;
    }
    .kr-hud-boss-name {
      font-size: 13px;
      font-weight: 900;
      letter-spacing: 1px;
      text-transform: uppercase;
      color: #ffd1a6;
      text-shadow: 0 2px 6px rgba(0, 0, 0, 0.7);
    }
    .kr-hud-boss-phase {
      font-size: 11px;
      font-weight: 800;
      color: #ff9f87;
      padding: 1px 8px;
      border-radius: 999px;
      background: rgba(255, 80, 80, 0.2);
      border: 1px solid rgba(255, 120, 100, 0.4);
    }
    .kr-hud-boss-track {
      position: relative;
      height: 12px;
      border-radius: 999px;
      background: rgba(0, 0, 0, 0.55);
      border: 1px solid rgba(255, 180, 140, 0.25);
      overflow: hidden;
    }
    .kr-hud-boss-lag {
      position: absolute;
      inset: 0 auto 0 0;
      background: linear-gradient(90deg, #ffe0a3, #fff4d9);
      border-radius: 999px;
      transition: width 0.55s ease-out;
    }
    .kr-hud-boss-fill {
      position: absolute;
      inset: 0 auto 0 0;
      background: linear-gradient(90deg, #c81d4e, #ff4d4f, #ff9f43);
      border-radius: 999px;
      box-shadow: 0 0 12px rgba(255, 90, 70, 0.65);
      transition: width 0.18s ease-out;
    }

    .kr-hud-phase-pill {
      display: inline-flex;
      align-items: center;
      gap: 9px;
      padding: 6px 16px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 900;
      letter-spacing: 0.9px;
      text-transform: uppercase;
      transition: border-color 0.2s ease, box-shadow 0.2s ease;
    }
    .kr-hud-phase-pill.is-hidden {
      display: none;
    }
    .kr-hud-phase-pill.phase-magenta {
      border-color: rgba(255, 79, 216, 0.85);
      box-shadow: 0 0 18px rgba(255, 79, 216, 0.42), 0 8px 20px rgba(0, 0, 0, 0.3);
    }
    .kr-hud-phase-pill.phase-cyan {
      border-color: rgba(54, 226, 255, 0.85);
      box-shadow: 0 0 18px rgba(54, 226, 255, 0.42), 0 8px 20px rgba(0, 0, 0, 0.3);
    }
    .kr-hud-phase-dot {
      width: 11px;
      height: 11px;
      border-radius: 50%;
    }
    .phase-magenta .kr-hud-phase-dot.is-m {
      background: #ff4fd8;
      box-shadow: 0 0 10px #ff4fd8;
      transform: scale(1.2);
    }
    .phase-magenta .kr-hud-phase-dot.is-c {
      background: rgba(54, 226, 255, 0.28);
    }
    .phase-cyan .kr-hud-phase-dot.is-c {
      background: #36e2ff;
      box-shadow: 0 0 10px #36e2ff;
      transform: scale(1.2);
    }
    .phase-cyan .kr-hud-phase-dot.is-m {
      background: rgba(255, 79, 216, 0.28);
    }
    .kr-hud-phase-text {
      color: #fff;
    }
    .phase-magenta .kr-hud-phase-text {
      color: #ffb8ef;
    }
    .phase-cyan .kr-hud-phase-text {
      color: #b8f6ff;
    }

    /* Top Right */
    .kr-hud-tr {
      position: absolute;
      top: 16px;
      right: 18px;
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 8px;
    }
    .kr-hud-counters {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 7px 14px;
      border-radius: 16px;
    }
    .kr-hud-stat {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-weight: 900;
      font-size: 16px;
      font-variant-numeric: tabular-nums;
      text-shadow: 0 2px 6px rgba(0, 0, 0, 0.55);
    }
    .kr-hud-stat-sub {
      font-size: 12px;
      color: rgba(255, 228, 198, 0.72);
      font-weight: 700;
    }
    .kr-hud-sep {
      width: 1px;
      height: 20px;
      background: rgba(255, 224, 190, 0.25);
    }
    .kr-hud-collectibles {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 6px 12px;
      border-radius: 14px;
    }
    .kr-hud-kira {
      display: flex;
      gap: 4px;
    }
    .kr-hud-letter {
      width: 24px;
      height: 24px;
      border-radius: 7px;
      display: grid;
      place-items: center;
      font-size: 13px;
      font-weight: 900;
      background: rgba(255, 255, 255, 0.08);
      border: 1.5px solid rgba(255, 220, 170, 0.28);
      color: rgba(255, 232, 200, 0.35);
      transition: transform 0.28s cubic-bezier(0.22, 1.6, 0.36, 1), background 0.25s ease;
    }
    .kr-hud-letter.is-got {
      background: linear-gradient(145deg, #ffe066, #f4a261);
      border-color: #fff6c2;
      color: #3a1f0b;
      box-shadow: 0 0 12px rgba(255, 209, 102, 0.72);
      transform: scale(1.08);
    }
    .kr-hud-crystals {
      display: flex;
      gap: 4px;
      align-items: center;
    }
    .kr-hud-crystal {
      width: 21px;
      height: 21px;
      opacity: 0.26;
      filter: grayscale(1);
      transition: transform 0.3s cubic-bezier(0.22, 1.6, 0.36, 1), opacity 0.25s ease;
    }
    .kr-hud-crystal.is-got {
      opacity: 1;
      filter: drop-shadow(0 0 8px rgba(100, 232, 255, 0.85));
      transform: scale(1.14);
    }
    .kr-hud-timer {
      font-size: 12px;
      font-weight: 800;
      font-variant-numeric: tabular-nums;
      color: rgba(255, 236, 214, 0.88);
      padding: 3px 10px;
      border-radius: 999px;
    }

    .kr-hud-combo {
      padding: 4px 12px;
      border-radius: 999px;
      font-size: 14px;
      font-weight: 900;
      letter-spacing: 0.5px;
      color: #2b1408;
      background: linear-gradient(135deg, #ffe66d, #f4a261);
      box-shadow: 0 0 16px rgba(255, 190, 90, 0.7);
      border: 1.5px solid #fff3c4;
      transform: scale(0.8);
      opacity: 0;
      transition: opacity 0.2s ease, transform 0.22s cubic-bezier(0.22, 1.6, 0.36, 1);
    }
    .kr-hud-combo.is-active {
      opacity: 1;
      transform: scale(1);
    }

    /* Toast */
    .kr-hud-toast {
      position: absolute;
      top: 78px;
      left: 50%;
      transform: translate(-50%, -14px);
      padding: 8px 20px;
      border-radius: 999px;
      font-size: 14px;
      font-weight: 800;
      letter-spacing: 0.3px;
      color: #fff6ed;
      border-color: rgba(244, 162, 97, 0.75);
      opacity: 0;
      transition: opacity 0.24s ease, transform 0.28s cubic-bezier(0.22, 1.3, 0.36, 1);
      white-space: nowrap;
      max-width: 88vw;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .kr-hud-toast.is-visible {
      opacity: 1;
      transform: translate(-50%, 0);
    }

    /* Bottom Center */
    .kr-hud-bc {
      position: absolute;
      bottom: 14px;
      left: 50%;
      transform: translateX(-50%);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 7px;
      max-width: 92vw;
    }
    .kr-hud-hint {
      padding: 7px 18px;
      border-radius: 999px;
      font-size: 13px;
      font-weight: 800;
      color: #fff4e0;
      border-color: rgba(255, 209, 102, 0.65);
      background: linear-gradient(145deg, rgba(44, 30, 26, 0.86), rgba(26, 36, 30, 0.82));
      opacity: 0;
      transform: translateY(8px);
      transition: opacity 0.22s ease, transform 0.22s ease;
      text-align: center;
    }
    .kr-hud-hint.is-visible {
      opacity: 1;
      transform: translateY(0);
    }
    .kr-hud-controls {
      display: inline-flex;
      flex-wrap: wrap;
      justify-content: center;
      align-items: center;
      gap: 10px;
      padding: 5px 14px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 700;
      color: rgba(255, 236, 218, 0.9);
    }
    .kr-hud-ctrl {
      display: inline-flex;
      align-items: center;
      gap: 5px;
    }
    .kr-hud-glyph {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 20px;
      height: 20px;
      padding: 0 6px;
      border-radius: 999px;
      font-size: 10px;
      font-weight: 900;
      letter-spacing: 0.2px;
      background: rgba(255, 240, 224, 0.16);
      border: 1px solid rgba(255, 220, 180, 0.42);
      color: #fff8f0;
    }
    .kr-hud-glyph.is-xbox-a { background: #2fb344; border-color: #9be7a8; color: #fff; }
    .kr-hud-glyph.is-xbox-x { background: #2c7be5; border-color: #9ec5fe; color: #fff; }
    .kr-hud-glyph.is-xbox-b { background: #e03e52; border-color: #ffa5b0; color: #fff; }
    .kr-hud-glyph.is-xbox-y { background: #e6a800; border-color: #ffe699; color: #2b1a00; }
    .kr-hud-glyph.is-kb { border-radius: 6px; background: rgba(255, 232, 204, 0.18); }

    @keyframes krHudPulse {
      0%, 100% { filter: brightness(1); }
      50% { filter: brightness(1.22); }
    }
    @media (max-width: 720px) {
      .kr-hud-controls { display: none; }
      .kr-hud-stat { font-size: 14px; }
      .kr-hud-boss { width: 62vw; }
    }
  `;
  document.head.appendChild(style);
}

const HEART_SVG = `
  <svg viewBox="0 0 24 24" class="kr-hud-heart" aria-hidden="true">
    <path fill="#ff5d73" stroke="#ffd6dd" stroke-width="1.4"
      d="M12 20.6l-1.45-1.32C5.4 14.6 2 11.52 2 7.72 2 4.64 4.42 2.25 7.5 2.25c1.74 0 3.41.81 4.5 2.09 1.09-1.28 2.76-2.09 4.5-2.09 3.08 0 5.5 2.39 5.5 5.47 0 3.8-3.4 6.88-8.55 11.57L12 20.6z"/>
  </svg>`;

const GEM_SVG = `
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
    <polygon points="12,2 21,9 12,22 3,9" fill="#ff9f43" stroke="#fff3c4" stroke-width="1.6"/>
    <polygon points="12,2 16.5,9 12,22 7.5,9" fill="#ffd166" opacity="0.85"/>
  </svg>`;

const CRATE_SVG = `
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
    <rect x="3" y="3" width="18" height="18" rx="3" fill="#c97a3a" stroke="#f4d0a4" stroke-width="1.6"/>
    <line x1="4" y1="4" x2="20" y2="20" stroke="#7a3e16" stroke-width="2"/>
    <line x1="20" y1="4" x2="4" y2="20" stroke="#7a3e16" stroke-width="2"/>
  </svg>`;

const CRYSTAL_SVG = `
  <svg viewBox="0 0 24 24" class="kr-hud-crystal" aria-hidden="true">
    <polygon points="12,1.5 19.5,9.5 12,22.5 4.5,9.5" fill="#48dbfb" stroke="#e0fbff" stroke-width="1.6"/>
    <polygon points="12,1.5 15.5,9.5 12,22.5 8.5,9.5" fill="#c8f7ff" opacity="0.7"/>
  </svg>`;

const KIRA_CHARS = ['K', 'I', 'R', 'A'] as const;

function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2, '0')}`;
}

export class HudOverlay {
  private container: HTMLElement;
  private root: HTMLDivElement;

  private levelNumEl: HTMLSpanElement;
  private levelNameEl: HTMLSpanElement;
  private heartsEl: HTMLDivElement;
  private shieldEl: HTMLDivElement;

  private bossWrapEl: HTMLDivElement;
  private bossNameEl: HTMLSpanElement;
  private bossPhaseEl: HTMLSpanElement;
  private bossFillEl: HTMLDivElement;
  private bossLagEl: HTMLDivElement;

  private phasePillEl: HTMLDivElement;
  private phaseTextEl: HTMLSpanElement;

  private gemsEl: HTMLSpanElement;
  private gemsTotalEl: HTMLSpanElement;
  private cratesEl: HTMLSpanElement;
  private cratesTotalEl: HTMLSpanElement;
  private letterEls: HTMLDivElement[] = [];
  private crystalEls: HTMLDivElement[] = [];
  private timerEl: HTMLDivElement;
  private comboEl: HTMLDivElement;

  private toastEl: HTMLDivElement;
  private hintEl: HTMLDivElement;
  private controlsEl: HTMLDivElement;

  private toastTimer: number | null = null;
  private lastInputMode: 'xbox' | 'keyboard' | null = null;
  private lastHasPhaseShift: boolean | null = null;
  private lastMaxHp = -1;

  constructor(container: HTMLElement) {
    ensureHudStyles();
    this.container = container;

    this.root = document.createElement('div');
    this.root.className = 'kr-hud-root';
    this.root.innerHTML = `
      <div class="kr-hud-tl">
        <div class="kr-hud-level-pill kr-hud-glass">
          <span class="kr-hud-level-num">1</span>
          <span class="kr-hud-level-name">Bosque Ámbar</span>
        </div>
        <div class="kr-hud-vitals kr-hud-glass">
          <div class="kr-hud-hearts"></div>
          <div class="kr-hud-shield is-hidden">✦ ESCUDO</div>
        </div>
      </div>

      <div class="kr-hud-tc">
        <div class="kr-hud-boss kr-hud-glass is-hidden">
          <div class="kr-hud-boss-head">
            <span class="kr-hud-boss-name">Lord Kitsunebi</span>
            <span class="kr-hud-boss-phase">Fase 1</span>
          </div>
          <div class="kr-hud-boss-track">
            <div class="kr-hud-boss-lag" style="width:100%"></div>
            <div class="kr-hud-boss-fill" style="width:100%"></div>
          </div>
        </div>
        <div class="kr-hud-phase-pill kr-hud-glass is-hidden phase-magenta">
          <span class="kr-hud-phase-dot is-m"></span>
          <span class="kr-hud-phase-text">FASE: MAGENTA</span>
          <span class="kr-hud-phase-dot is-c"></span>
        </div>
      </div>

      <div class="kr-hud-tr">
        <div class="kr-hud-counters kr-hud-glass">
          <div class="kr-hud-stat">${GEM_SVG}<span class="kr-hud-gems">0</span><span class="kr-hud-stat-sub kr-hud-gems-total">/0</span></div>
          <div class="kr-hud-sep"></div>
          <div class="kr-hud-stat">${CRATE_SVG}<span class="kr-hud-crates">0</span><span class="kr-hud-stat-sub kr-hud-crates-total">/0</span></div>
        </div>
        <div class="kr-hud-collectibles kr-hud-glass">
          <div class="kr-hud-kira">
            ${KIRA_CHARS.map((ch) => `<div class="kr-hud-letter">${ch}</div>`).join('')}
          </div>
          <div class="kr-hud-sep"></div>
          <div class="kr-hud-crystals">
            ${[0, 1, 2].map(() => `<div class="kr-hud-crystal-slot">${CRYSTAL_SVG}</div>`).join('')}
          </div>
        </div>
        <div class="kr-hud-timer kr-hud-glass">0:00</div>
        <div class="kr-hud-combo">x2 ¡COMBO!</div>
      </div>

      <div class="kr-hud-toast kr-hud-glass"></div>

      <div class="kr-hud-bc">
        <div class="kr-hud-hint kr-hud-glass"></div>
        <div class="kr-hud-controls kr-hud-glass"></div>
      </div>
    `;

    this.levelNumEl = this.root.querySelector('.kr-hud-level-num')!;
    this.levelNameEl = this.root.querySelector('.kr-hud-level-name')!;
    this.heartsEl = this.root.querySelector('.kr-hud-hearts')!;
    this.shieldEl = this.root.querySelector('.kr-hud-shield')!;

    this.bossWrapEl = this.root.querySelector('.kr-hud-boss')!;
    this.bossNameEl = this.root.querySelector('.kr-hud-boss-name')!;
    this.bossPhaseEl = this.root.querySelector('.kr-hud-boss-phase')!;
    this.bossFillEl = this.root.querySelector('.kr-hud-boss-fill')!;
    this.bossLagEl = this.root.querySelector('.kr-hud-boss-lag')!;

    this.phasePillEl = this.root.querySelector('.kr-hud-phase-pill')!;
    this.phaseTextEl = this.root.querySelector('.kr-hud-phase-text')!;

    this.gemsEl = this.root.querySelector('.kr-hud-gems')!;
    this.gemsTotalEl = this.root.querySelector('.kr-hud-gems-total')!;
    this.cratesEl = this.root.querySelector('.kr-hud-crates')!;
    this.cratesTotalEl = this.root.querySelector('.kr-hud-crates-total')!;
    this.letterEls = Array.from(this.root.querySelectorAll('.kr-hud-letter'));
    this.crystalEls = Array.from(this.root.querySelectorAll('.kr-hud-crystal'));
    this.timerEl = this.root.querySelector('.kr-hud-timer')!;
    this.comboEl = this.root.querySelector('.kr-hud-combo')!;

    this.toastEl = this.root.querySelector('.kr-hud-toast')!;
    this.hintEl = this.root.querySelector('.kr-hud-hint')!;
    this.controlsEl = this.root.querySelector('.kr-hud-controls')!;

    this.container.appendChild(this.root);
  }

  public show(): void {
    this.root.classList.add('is-visible');
  }

  public hide(): void {
    this.root.classList.remove('is-visible');
  }

  public update(state: HudState): void {
    this.levelNumEl.textContent = String(state.levelId);
    this.levelNameEl.textContent = state.levelName;

    // Hearts
    if (this.lastMaxHp !== state.maxHp) {
      this.heartsEl.innerHTML = HEART_SVG.repeat(Math.max(1, state.maxHp));
      this.lastMaxHp = state.maxHp;
    }
    const heartSvgs = this.heartsEl.querySelectorAll('.kr-hud-heart');
    heartSvgs.forEach((el, idx) => {
      el.classList.toggle('is-empty', idx >= state.hp);
    });

    // Shield
    this.shieldEl.classList.toggle('is-hidden', !state.hasShield);

    // Boss HP bar
    if (state.bossHp !== undefined && state.bossMaxHp && state.bossMaxHp > 0) {
      this.bossWrapEl.classList.remove('is-hidden');
      const pct = Math.max(0, Math.min(100, (state.bossHp / state.bossMaxHp) * 100));
      this.bossNameEl.textContent = state.bossName || 'Lord Kitsunebi';
      this.bossPhaseEl.textContent = `Fase ${state.bossPhase ?? 1}`;
      this.bossFillEl.style.width = `${pct}%`;
      this.bossLagEl.style.width = `${pct}%`;
    } else {
      this.bossWrapEl.classList.add('is-hidden');
    }

    // Phase-Shift pill
    if (state.hasPhaseShift) {
      this.phasePillEl.classList.remove('is-hidden');
      const isMagenta = state.activePhase === 'magenta';
      this.phasePillEl.classList.toggle('phase-magenta', isMagenta);
      this.phasePillEl.classList.toggle('phase-cyan', !isMagenta);
      this.phaseTextEl.textContent = isMagenta ? 'FASE: MAGENTA' : 'FASE: CIAN';
    } else {
      this.phasePillEl.classList.add('is-hidden');
    }

    // Counters
    this.gemsEl.textContent = String(state.gems);
    this.gemsTotalEl.textContent = state.totalGems > 0 ? `/${state.totalGems}` : '';
    this.cratesEl.textContent = String(state.cratesBroken);
    this.cratesTotalEl.textContent = `/${state.totalCrates}`;

    // K-I-R-A letters
    state.kiraLetters.forEach((got, i) => {
      if (this.letterEls[i]) this.letterEls[i].classList.toggle('is-got', got);
    });

    // Star Crystals
    state.starCrystals.forEach((got, i) => {
      if (this.crystalEls[i]) this.crystalEls[i].classList.toggle('is-got', got);
    });

    // Timer
    this.timerEl.textContent = formatTime(state.elapsedSec);

    // Combo
    if (state.comboCount >= 2) {
      this.comboEl.textContent = `x${state.comboCount} ¡COMBO!`;
      this.comboEl.classList.add('is-active');
    } else {
      this.comboEl.classList.remove('is-active');
    }

    // Contextual hint
    if (state.activeHint) {
      this.hintEl.textContent = state.activeHint;
      this.hintEl.classList.add('is-visible');
    } else {
      this.hintEl.classList.remove('is-visible');
    }

    // Dynamic control bar
    if (this.lastInputMode !== state.inputMode || this.lastHasPhaseShift !== state.hasPhaseShift) {
      this.lastInputMode = state.inputMode;
      this.lastHasPhaseShift = state.hasPhaseShift;
      this.renderControlBar(state.inputMode, state.hasPhaseShift);
    }
  }

  public showToast(msg: string, durationMs = 2600): void {
    this.toastEl.textContent = msg;
    this.toastEl.classList.add('is-visible');
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
    }
    this.toastTimer = window.setTimeout(() => {
      this.toastEl.classList.remove('is-visible');
      this.toastTimer = null;
    }, durationMs);
  }

  public dispose(): void {
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
      this.toastTimer = null;
    }
    this.root.remove();
  }

  private renderControlBar(mode: 'xbox' | 'keyboard', hasPhaseShift: boolean): void {
    if (mode === 'xbox') {
      this.controlsEl.innerHTML = `
        <span class="kr-hud-ctrl"><span class="kr-hud-glyph is-xbox-a">A</span>Saltar</span>
        <span class="kr-hud-ctrl"><span class="kr-hud-glyph is-xbox-x">X</span>Giro</span>
        <span class="kr-hud-ctrl"><span class="kr-hud-glyph is-xbox-b">B/RB</span>Rodar</span>
        ${hasPhaseShift ? `<span class="kr-hud-ctrl"><span class="kr-hud-glyph is-xbox-y">Y</span>Fase</span>` : ''}
      `;
    } else {
      this.controlsEl.innerHTML = `
        <span class="kr-hud-ctrl"><span class="kr-hud-glyph is-kb">Espacio</span>Saltar</span>
        <span class="kr-hud-ctrl"><span class="kr-hud-glyph is-kb">J / Z</span>Giro</span>
        <span class="kr-hud-ctrl"><span class="kr-hud-glyph is-kb">Shift</span>Rodar</span>
        ${hasPhaseShift ? `<span class="kr-hud-ctrl"><span class="kr-hud-glyph is-kb">E</span>Fase</span>` : ''}
      `;
    }
  }
}
