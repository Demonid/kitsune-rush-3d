import type { BiomeId, LevelDefinition, LevelRank, SaveData } from '../types';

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
  onSettingsChange?: (bloom: boolean, screenShake: boolean) => void;
  onBackToTitle?: () => void;
  onUiSelect?: () => void;
}

export interface LevelCompleteResult {
  levelId: number;
  levelCode?: string;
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
  deaths?: number;
  isFinalLevel?: boolean;
  hasNextLevel?: boolean;
  rank?: LevelRank;
  isNewBestRank?: boolean;
}

interface WorldTheme {
  id: 1 | 2 | 3 | 4 | 5;
  shortName: string;
  fullName: string;
  biome: BiomeId;
  accent: string;
  accentSoft: string;
  bgDark: string;
  bgTop: string;
  bgMid: string;
  bgBot: string;
  islandFill: string;
  islandStroke: string;
  pathColor: string;
  decorSvg: string;
}

const WORLD_THEMES: Record<1 | 2 | 3 | 4 | 5, WorldTheme> = {
  1: {
    id: 1,
    shortName: 'M1 Bosque Ámbar',
    fullName: 'Mundo 1 • Bosque Ámbar',
    biome: 'amber_forest',
    accent: '#f4a261',
    accentSoft: '#ffe1b5',
    bgDark: '#2f4534',
    bgTop: '#3e2d24',
    bgMid: '#4f3a29',
    bgBot: '#213328',
    islandFill: '#3b6438',
    islandStroke: '#f4a261',
    pathColor: '#ffd166',
    decorSvg: `
      <circle cx="840" cy="88" r="46" fill="#ffbe76" opacity="0.22"/>
      <circle cx="840" cy="88" r="28" fill="#ffd89e" opacity="0.45"/>
      <g opacity="0.28" fill="#f4845f">
        <path d="M120 120 l12 -14 l12 14 l-12 10 z"/>
        <path d="M350 95 l9 -11 l9 11 l-9 8 z"/>
        <path d="M620 140 l10 -12 l10 12 l-10 9 z"/>
        <path d="M460 440 l11 -13 l11 13 l-11 9 z"/>
      </g>
      <g opacity="0.32" fill="#e76f51">
        <rect x="822" y="136" width="8" height="38" rx="2"/>
        <rect x="850" y="136" width="8" height="38" rx="2"/>
        <rect x="812" y="134" width="56" height="7" rx="3"/>
        <rect x="818" y="146" width="44" height="5" rx="2"/>
      </g>
    `,
  },
  2: {
    id: 2,
    shortName: 'M2 Cascada',
    fullName: 'Mundo 2 • Ruinas de la Cascada',
    biome: 'cascade_ruins',
    accent: '#48cae4',
    accentSoft: '#c2f4ff',
    bgDark: '#1b4754',
    bgTop: '#143c4c',
    bgMid: '#1f5b6e',
    bgBot: '#112a38',
    islandFill: '#245e66',
    islandStroke: '#6fdff4',
    pathColor: '#90f1ff',
    decorSvg: `
      <rect x="260" y="0" width="22" height="520" fill="#7ce8ff" opacity="0.1"/>
      <rect x="740" y="0" width="30" height="520" fill="#7ce8ff" opacity="0.09"/>
      <g stroke="#90f1ff" stroke-width="2" opacity="0.22" fill="none">
        <path d="M60 430 Q120 418 180 430 T300 430"/>
        <path d="M640 445 Q710 432 780 445 T920 445"/>
        <circle cx="150" cy="110" r="18"/>
        <circle cx="150" cy="110" r="32" opacity="0.5"/>
      </g>
    `,
  },
  3: {
    id: 3,
    shortName: 'M3 Crepúsculo',
    fullName: 'Mundo 3 • Santuario Crepuscular',
    biome: 'twilight_shrine',
    accent: '#e07aff',
    accentSoft: '#f3d1ff',
    bgDark: '#301d4d',
    bgTop: '#24143e',
    bgMid: '#432058',
    bgBot: '#1a1230',
    islandFill: '#3b245e',
    islandStroke: '#ff70e4',
    pathColor: '#67e8ff',
    decorSvg: `
      <circle cx="165" cy="96" r="42" fill="#ffd9a8" opacity="0.18"/>
      <circle cx="165" cy="96" r="28" fill="#ffe8c4" opacity="0.45"/>
      <circle cx="182" cy="88" r="24" fill="#24143e"/>
      <g fill="#ff4fd8" opacity="0.24">
        <circle cx="380" cy="110" r="6"/><circle cx="580" cy="88" r="5"/>
        <circle cx="840" cy="145" r="7"/><circle cx="290" cy="430" r="5"/>
      </g>
      <g fill="#36e2ff" opacity="0.26">
        <circle cx="490" cy="140" r="4"/><circle cx="720" cy="96" r="6"/>
        <circle cx="670" cy="420" r="5"/><circle cx="900" cy="390" r="4"/>
      </g>
    `,
  },
  4: {
    id: 4,
    shortName: 'M4 Forja',
    fullName: 'Mundo 4 • Forja Volcánica',
    biome: 'volcanic_foundry',
    accent: '#ff6b4a',
    accentSoft: '#ffc8b8',
    bgDark: '#4a1b17',
    bgTop: '#2e1114',
    bgMid: '#5c201a',
    bgBot: '#290d0c',
    islandFill: '#54241e',
    islandStroke: '#ff8a5c',
    pathColor: '#ffb703',
    decorSvg: `
      <ellipse cx="500" cy="520" rx="540" ry="90" fill="#ff5400" opacity="0.18"/>
      <polygon points="80,520 185,320 290,520" fill="#2b1214" opacity="0.55"/>
      <polygon points="710,520 825,295 940,520" fill="#2b1214" opacity="0.55"/>
      <g fill="#ffbe0b" opacity="0.4">
        <circle cx="190" cy="150" r="3.5"/><circle cx="430" cy="105" r="4"/>
        <circle cx="610" cy="160" r="3"/><circle cx="810" cy="120" r="4.5"/>
        <circle cx="520" cy="410" r="3.5"/><circle cx="310" cy="390" r="3"/>
      </g>
    `,
  },
  5: {
    id: 5,
    shortName: 'M5 Ciudadela',
    fullName: 'Mundo 5 • Ciudadela Estelar',
    biome: 'starlight_citadel',
    accent: '#ffd166',
    accentSoft: '#fff2b8',
    bgDark: '#1c2654',
    bgTop: '#0f1636',
    bgMid: '#24316b',
    bgBot: '#131838',
    islandFill: '#243269',
    islandStroke: '#ffd166',
    pathColor: '#ffe07d',
    decorSvg: `
      <path d="M0 160 Q280 70 520 150 T1000 100" fill="none" stroke="#80edff" stroke-width="26" opacity="0.08"/>
      <path d="M0 180 Q300 100 560 165 T1000 120" fill="none" stroke="#c77dff" stroke-width="18" opacity="0.09"/>
      <g fill="#fff2b8" opacity="0.72">
        <circle cx="110" cy="72" r="2.8"/><circle cx="240" cy="130" r="2"/>
        <circle cx="410" cy="60" r="3.2"/><circle cx="560" cy="95" r="2.2"/>
        <circle cx="710" cy="66" r="3"/><circle cx="880" cy="108" r="2.5"/>
        <circle cx="160" cy="420" r="2.4"/><circle cx="850" cy="430" r="2.8"/>
      </g>
    `,
  },
};

const WORLD_NODE_POSITIONS = [
  { x: 16, y: 66 },
  { x: 39, y: 38 },
  { x: 63, y: 62 },
  { x: 84, y: 34 },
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

function worldOfLevel(lvl: LevelDefinition): 1 | 2 | 3 | 4 | 5 {
  const w = lvl.world ?? Math.ceil(lvl.id / 4);
  return Math.max(1, Math.min(5, w)) as 1 | 2 | 3 | 4 | 5;
}

function stageOfLevel(lvl: LevelDefinition): 1 | 2 | 3 | 4 {
  const s = lvl.stage ?? (((lvl.id - 1) % 4) + 1);
  return Math.max(1, Math.min(4, s)) as 1 | 2 | 3 | 4;
}

function codeOfLevel(lvl: LevelDefinition): string {
  return lvl.code || `${worldOfLevel(lvl)}-${stageOfLevel(lvl)}`;
}

function difficultyColor(d: number): string {
  if (d <= 3) return '#4ade80';
  if (d <= 6) return '#fbbf24';
  if (d <= 8) return '#fb7185';
  return '#ff4d6d';
}

function ensureMenuStyles(): void {
  const existing = document.getElementById(MENU_STYLE_ID);
  if (existing) existing.remove();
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
      animation: krFadeIn 0.24s ease;
    }
    .kr-screen.is-active {
      display: flex;
    }
    @keyframes krFadeIn {
      from { opacity: 0; transform: scale(0.985); }
      to { opacity: 1; transform: scale(1); }
    }
    @keyframes krNodePulse {
      0%, 100% { box-shadow: 0 0 0 0 rgba(255, 214, 102, 0.62), 0 8px 22px rgba(0,0,0,0.48); }
      50% { box-shadow: 0 0 0 13px rgba(255, 214, 102, 0), 0 10px 26px rgba(0,0,0,0.58); }
    }
    @keyframes krFloatSlow {
      0%, 100% { transform: translateY(0); }
      50% { transform: translateY(-5px); }
    }

    .kr-panel {
      background: linear-gradient(155deg, rgba(42, 28, 30, 0.8), rgba(24, 17, 25, 0.82));
      border: 1.5px solid rgba(255, 210, 168, 0.38);
      box-shadow: 0 22px 52px rgba(0, 0, 0, 0.48), inset 0 1px 0 rgba(255, 244, 228, 0.24);
      backdrop-filter: blur(16px);
      -webkit-backdrop-filter: blur(16px);
      border-radius: 24px;
    }

    .kr-btn {
      appearance: none;
      border: 1.5px solid rgba(255, 220, 186, 0.36);
      background: linear-gradient(145deg, rgba(66, 46, 44, 0.82), rgba(40, 26, 32, 0.86));
      color: #fff6ed;
      font-weight: 850;
      font-size: 14px;
      letter-spacing: 0.6px;
      padding: 12px 22px;
      border-radius: 14px;
      cursor: pointer;
      transition: transform 0.16s ease, box-shadow 0.16s ease, border-color 0.16s ease, filter 0.16s ease;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      text-transform: uppercase;
    }
    .kr-btn:hover, .kr-btn:focus-visible, .kr-btn.kr-pad-focus {
      outline: none;
      transform: translateY(-2px);
      border-color: #ffd166;
      box-shadow: 0 10px 22px rgba(0, 0, 0, 0.38), 0 0 16px rgba(244, 162, 97, 0.48), 0 0 0 2px rgba(255, 209, 102, 0.45);
      filter: brightness(1.1);
    }
    .kr-slider-row.kr-pad-focus {
      outline: none;
      transform: translateY(-1px);
      border-radius: 10px;
      padding: 4px 6px;
      margin: -4px -6px;
      background: rgba(255, 209, 102, 0.14);
      box-shadow: 0 0 0 2px rgba(255, 209, 102, 0.72), 0 0 14px rgba(244, 162, 97, 0.35);
    }
    .kr-btn:active {
      transform: translateY(0) scale(0.98);
    }
    .kr-btn:disabled {
      opacity: 0.55;
      cursor: not-allowed;
      transform: none;
      filter: none;
    }
    .kr-btn-primary {
      background: linear-gradient(135deg, #ffd166, #f4845f 55%, #e86a82);
      color: #241008;
      border-color: #fff2c8;
      box-shadow: 0 10px 26px rgba(244, 132, 95, 0.48);
    }
    .kr-btn-primary:hover, .kr-btn-primary:focus-visible {
      box-shadow: 0 14px 32px rgba(244, 162, 97, 0.65);
    }
    .kr-btn-ghost {
      background: rgba(255, 240, 224, 0.1);
      border-color: rgba(255, 224, 194, 0.28);
      font-size: 13px;
      padding: 9px 16px;
    }

    /* ---- TITLE SCREEN (Left Glass Card, Open Right Diorama) ---- */
    .kr-title-screen {
      flex-direction: column;
      justify-content: space-between;
      align-items: flex-start;
      padding: clamp(20px, 4vw, 48px);
      background: linear-gradient(90deg, rgba(18, 12, 16, 0.64) 0%, rgba(18, 12, 16, 0.22) 44%, rgba(18, 12, 16, 0.02) 72%);
      pointer-events: none;
    }
    .kr-title-top {
      width: 100%;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 10px;
      pointer-events: none;
    }
    .kr-title-top-left, .kr-title-top-right {
      display: flex;
      align-items: center;
      gap: 10px;
      pointer-events: auto;
    }
    .kr-pad-pill {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 6px 14px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 800;
      background: rgba(34, 24, 26, 0.78);
      border: 1px solid rgba(255, 214, 174, 0.32);
      backdrop-filter: blur(10px);
      color: #f0dfd0;
    }
    .kr-pad-dot {
      width: 9px;
      height: 9px;
      border-radius: 50%;
      background: #9a8b84;
    }
    .kr-pad-pill.is-connected {
      border-color: rgba(94, 234, 132, 0.75);
      color: #ddffe7;
    }
    .kr-pad-pill.is-connected .kr-pad-dot {
      background: #4ade80;
      box-shadow: 0 0 10px #4ade80;
    }

    .kr-title-card {
      max-width: 405px;
      padding: 26px 28px;
      pointer-events: auto;
      animation: krFloatSlow 5.2s ease-in-out infinite;
      border-color: rgba(255, 214, 168, 0.44);
    }
    .kr-title-eyebrow {
      display: inline-block;
      font-size: 11px;
      font-weight: 900;
      letter-spacing: 1.5px;
      text-transform: uppercase;
      color: #ffd166;
      background: rgba(244, 162, 97, 0.18);
      border: 1px solid rgba(255, 209, 102, 0.44);
      padding: 4px 12px;
      border-radius: 999px;
      margin-bottom: 12px;
    }
    .kr-title-logo {
      margin: 0;
      font-size: clamp(34px, 4.6vw, 50px);
      line-height: 0.96;
      font-weight: 950;
      letter-spacing: 0.8px;
      background: linear-gradient(180deg, #fff9ee 0%, #ffd166 48%, #f4845f 92%);
      -webkit-background-clip: text;
      background-clip: text;
      color: transparent;
      filter: drop-shadow(0 6px 14px rgba(0, 0, 0, 0.48));
    }
    .kr-title-sub {
      margin: 10px 0 20px;
      font-size: 14px;
      font-weight: 700;
      line-height: 1.45;
      color: rgba(255, 238, 222, 0.9);
    }
    .kr-title-actions {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .kr-title-progress {
      margin-top: 16px;
      padding-top: 12px;
      border-top: 1px solid rgba(255, 220, 186, 0.22);
      display: flex;
      justify-content: space-between;
      font-size: 12px;
      font-weight: 800;
      color: #ffe3bd;
    }
    .kr-title-footer {
      font-size: 12px;
      font-weight: 700;
      color: rgba(255, 234, 212, 0.82);
      background: rgba(24, 16, 20, 0.56);
      border: 1px solid rgba(255, 214, 174, 0.2);
      padding: 6px 15px;
      border-radius: 999px;
      backdrop-filter: blur(8px);
      pointer-events: auto;
    }

    /* ---- 20-LEVEL 5-WORLD ARCHIPELAGO MAP ---- */
    .kr-map-screen {
      flex-direction: column;
      padding: 14px 18px;
      gap: 12px;
      background: radial-gradient(circle at 50% 35%, #224457 0%, #162233 58%, #101320 100%);
    }
    .kr-map-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 10px;
      padding: 9px 16px;
    }
    .kr-map-title-group h2 {
      margin: 0;
      font-size: 20px;
      font-weight: 950;
      color: #ffe9cf;
      letter-spacing: 0.7px;
    }
    .kr-map-title-group span {
      font-size: 12px;
      font-weight: 700;
      color: rgba(255, 228, 198, 0.78);
    }
    .kr-map-header-right {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
    }
    .kr-toggle {
      display: inline-flex;
      align-items: center;
      gap: 9px;
      cursor: pointer;
      font-size: 12px;
      font-weight: 850;
      color: #fff2df;
      background: linear-gradient(135deg, rgba(244, 162, 97, 0.2), rgba(232, 106, 130, 0.2));
      padding: 7px 14px;
      border-radius: 999px;
      border: 1.5px solid rgba(255, 209, 102, 0.55);
      transition: filter 0.16s ease, box-shadow 0.16s ease;
    }
    .kr-toggle:hover {
      filter: brightness(1.12);
      box-shadow: 0 0 14px rgba(244, 162, 97, 0.35);
    }
    .kr-toggle input {
      accent-color: #ffd166;
      width: 16px;
      height: 16px;
      cursor: pointer;
    }

    /* World Selector Tabs */
    .kr-world-tabs {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 6px;
      overflow-x: auto;
    }
    .kr-world-tab-hint {
      font-size: 10px;
      font-weight: 900;
      padding: 3px 8px;
      border-radius: 7px;
      background: rgba(255, 236, 214, 0.12);
      border: 1px solid rgba(255, 214, 174, 0.3);
      color: #ffe3bd;
      flex-shrink: 0;
    }
    .kr-world-tab {
      flex: 1 1 0;
      min-width: 128px;
      appearance: none;
      cursor: pointer;
      border: 1.5px solid rgba(255, 224, 194, 0.2);
      background: rgba(18, 14, 22, 0.45);
      color: rgba(255, 238, 220, 0.8);
      border-radius: 14px;
      padding: 8px 12px;
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 2px;
      transition: transform 0.15s ease, border-color 0.15s ease, background 0.15s ease, box-shadow 0.15s ease;
    }
    .kr-world-tab:hover {
      transform: translateY(-2px);
      border-color: var(--wt-accent, #ffd166);
    }
    .kr-world-tab.is-active {
      background: linear-gradient(145deg, var(--wt-bg, #3a2b2a), rgba(20, 14, 24, 0.92));
      border-color: var(--wt-accent, #ffd166);
      color: #fff;
      box-shadow: 0 0 18px color-mix(in srgb, var(--wt-accent, #ffd166) 36%, transparent);
    }
    .kr-wt-name {
      font-size: 12px;
      font-weight: 900;
      white-space: nowrap;
    }
    .kr-wt-prog {
      font-size: 10px;
      font-weight: 800;
      color: var(--wt-accent, #ffd166);
      letter-spacing: 0.4px;
    }

    .kr-map-body {
      flex: 1;
      min-height: 0;
      display: grid;
      grid-template-columns: 1fr 345px;
      gap: 14px;
    }
    .kr-map-canvas {
      position: relative;
      overflow: hidden;
      transition: background 0.35s ease;
    }
    .kr-map-world-banner {
      position: absolute;
      top: 14px;
      left: 16px;
      z-index: 3;
      padding: 5px 14px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 900;
      letter-spacing: 0.7px;
      text-transform: uppercase;
      background: rgba(16, 12, 20, 0.68);
      border: 1px solid rgba(255, 224, 194, 0.34);
      backdrop-filter: blur(8px);
      pointer-events: none;
    }
    .kr-map-svg {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
    }
    .kr-map-island {
      position: absolute;
      transform: translate(-50%, -22%);
      width: 174px;
      height: 76px;
      border-radius: 50%;
      pointer-events: none;
      z-index: 1;
      box-shadow: 0 18px 0 rgba(0, 0, 0, 0.34), 0 26px 32px rgba(0, 0, 0, 0.42);
    }
    .kr-map-island.is-boss {
      width: 198px;
      height: 86px;
    }
    .kr-map-node {
      position: absolute;
      transform: translate(-50%, -50%);
      width: 78px;
      height: 78px;
      border-radius: 50%;
      border: 3.5px solid #fff2cc;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      color: #fff;
      font-weight: 950;
      box-shadow: 0 10px 24px rgba(0, 0, 0, 0.5);
      transition: transform 0.2s cubic-bezier(0.22, 1.5, 0.36, 1), filter 0.2s ease;
      z-index: 2;
    }
    .kr-map-node.is-boss {
      width: 90px;
      height: 90px;
      border-color: #ffd166;
    }
    .kr-map-node:hover {
      transform: translate(-50%, -56%) scale(1.09);
    }
    .kr-map-node.is-selected {
      transform: translate(-50%, -56%) scale(1.16);
      animation: krNodePulse 1.8s ease-in-out infinite;
    }
    .kr-map-node.is-locked {
      filter: grayscale(0.82) brightness(0.6);
      border-color: rgba(220, 210, 200, 0.42);
    }
    .kr-map-node-crown {
      position: absolute;
      top: -22px;
      font-size: 22px;
      filter: drop-shadow(0 3px 6px rgba(0,0,0,0.65));
      pointer-events: none;
    }
    .kr-map-node-code {
      font-size: 21px;
      line-height: 1;
      text-shadow: 0 2px 6px rgba(0, 0, 0, 0.72);
    }
    .kr-map-node-sub {
      font-size: 10px;
      opacity: 0.9;
      margin-top: 2px;
      letter-spacing: 0.4px;
    }
    .kr-map-node-lock {
      font-size: 16px;
      line-height: 1;
    }
    .kr-map-node-code-dim {
      font-size: 12px;
      font-weight: 900;
      margin-top: 3px;
      opacity: 0.88;
      letter-spacing: 0.4px;
      color: #f3e8df;
      text-shadow: 0 1px 4px rgba(0, 0, 0, 0.75);
    }
    .kr-map-node-label {
      position: absolute;
      top: calc(100% + 10px);
      white-space: nowrap;
      font-size: 12px;
      font-weight: 850;
      padding: 4px 11px;
      border-radius: 999px;
      background: rgba(16, 14, 22, 0.88);
      border: 1px solid rgba(255, 224, 194, 0.35);
      color: #fff4e6;
      pointer-events: none;
    }
    .kr-map-node-badges {
      position: absolute;
      bottom: -11px;
      display: flex;
      gap: 3px;
      font-size: 10px;
      background: rgba(18, 14, 22, 0.92);
      padding: 2px 7px;
      border-radius: 999px;
      border: 1px solid rgba(255, 214, 130, 0.5);
      pointer-events: none;
    }

    /* Preview Card */
    .kr-map-preview {
      padding: 13px 16px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 8px;
      overflow-y: auto;
      scrollbar-width: thin;
      scrollbar-color: rgba(255, 206, 162, 0.34) rgba(18, 12, 20, 0.28);
    }
    .kr-map-preview::-webkit-scrollbar,
    .kr-modal-card::-webkit-scrollbar {
      width: 6px;
      height: 6px;
    }
    .kr-map-preview::-webkit-scrollbar-track,
    .kr-modal-card::-webkit-scrollbar-track {
      background: rgba(18, 12, 20, 0.28);
      border-radius: 999px;
    }
    .kr-map-preview::-webkit-scrollbar-thumb,
    .kr-modal-card::-webkit-scrollbar-thumb {
      background: rgba(255, 206, 162, 0.34);
      border-radius: 999px;
    }
    .kr-map-preview::-webkit-scrollbar-thumb:hover,
    .kr-modal-card::-webkit-scrollbar-thumb:hover {
      background: rgba(255, 209, 102, 0.55);
    }
    .kr-preview-biome {
      display: inline-block;
      font-size: 10px;
      font-weight: 950;
      letter-spacing: 0.9px;
      text-transform: uppercase;
      padding: 3px 10px;
      border-radius: 999px;
      margin-bottom: 5px;
      color: #21120c;
    }
    .kr-preview-name {
      margin: 0;
      font-size: 21px;
      font-weight: 950;
      line-height: 1.08;
      color: #fff6ed;
    }
    .kr-preview-sub {
      margin: 3px 0 8px;
      font-size: 12px;
      color: rgba(255, 232, 208, 0.82);
      line-height: 1.3;
    }
    .kr-diff-wrap {
      background: rgba(0, 0, 0, 0.28);
      border: 1px solid rgba(255, 220, 186, 0.2);
      border-radius: 11px;
      padding: 6px 10px;
      margin-bottom: 7px;
    }
    .kr-diff-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 11px;
      font-weight: 850;
      color: #ffe8cc;
      margin-bottom: 4px;
    }
    .kr-diff-pips {
      display: grid;
      grid-template-columns: repeat(10, 1fr);
      gap: 4px;
    }
    .kr-diff-pip {
      height: 7px;
      border-radius: 4px;
      background: rgba(255, 255, 255, 0.12);
    }
    .kr-diff-pip.is-on {
      box-shadow: 0 0 8px currentColor;
    }
    .kr-preview-meta {
      display: flex;
      flex-wrap: wrap;
      gap: 5px;
      margin-bottom: 7px;
    }
    .kr-chip {
      font-size: 10.5px;
      font-weight: 850;
      padding: 2.5px 9px;
      border-radius: 999px;
      background: rgba(255, 240, 224, 0.12);
      border: 1px solid rgba(255, 220, 186, 0.28);
      color: #ffe9cf;
    }
    .kr-preview-stats {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 6px;
      margin-bottom: 7px;
    }
    .kr-stat-box {
      background: rgba(0, 0, 0, 0.28);
      border: 1px solid rgba(255, 220, 186, 0.18);
      border-radius: 10px;
      padding: 6px 7px;
      text-align: center;
    }
    .kr-stat-label {
      font-size: 9px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.6px;
      color: rgba(255, 224, 190, 0.68);
    }
    .kr-stat-val {
      font-size: 15px;
      font-weight: 950;
      margin-top: 2px;
      color: #ffe8c8;
      font-variant-numeric: tabular-nums;
    }
    .kr-preview-collectibles {
      display: flex;
      flex-direction: column;
      gap: 5px;
      background: rgba(0, 0, 0, 0.26);
      border-radius: 12px;
      padding: 8px 11px;
      border: 1px solid rgba(255, 220, 186, 0.18);
      font-size: 11.5px;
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

    /* ---- CENTERED MODALS ---- */
    .kr-modal-screen {
      justify-content: center;
      align-items: center;
      padding: 14px;
      background: rgba(14, 10, 18, 0.64);
      backdrop-filter: blur(6px);
    }
    .kr-modal-card {
      width: min(760px, 94vw);
      max-height: 94vh;
      overflow-y: auto;
      padding: 18px 24px;
      scrollbar-width: thin;
      scrollbar-color: rgba(255, 206, 162, 0.34) rgba(18, 12, 20, 0.28);
    }
    .kr-modal-card.is-narrow {
      width: min(500px, 92vw);
    }
    .kr-modal-title {
      margin: 0 0 4px;
      font-size: 26px;
      font-weight: 950;
      text-align: center;
      letter-spacing: 0.7px;
      background: linear-gradient(180deg, #fff6e6, #ffd166 60%, #f4845f);
      -webkit-background-clip: text;
      background-clip: text;
      color: transparent;
    }
    .kr-modal-sub {
      margin: 0 0 12px;
      text-align: center;
      font-size: 12.5px;
      color: rgba(255, 232, 208, 0.84);
    }

    .kr-pause-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 14px;
      align-items: start;
    }
    .kr-pause-actions {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .kr-pause-actions .kr-btn {
      padding: 9px 16px;
      font-size: 13px;
    }
    .kr-volume-box {
      background: rgba(0, 0, 0, 0.28);
      border: 1px solid rgba(255, 224, 190, 0.2);
      border-radius: 14px;
      padding: 10px 12px;
      display: flex;
      flex-direction: column;
      gap: 7px;
    }
    .kr-volume-box .kr-btn {
      padding: 7px 14px;
      font-size: 12px;
    }
    .kr-slider-row {
      display: flex;
      flex-direction: column;
      gap: 3px;
      font-size: 11.5px;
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
      gap: 10px;
      margin-top: 10px;
    }
    .kr-ctrl-col {
      background: rgba(0, 0, 0, 0.28);
      border: 1px solid rgba(255, 224, 190, 0.2);
      border-radius: 13px;
      padding: 9px 12px;
      font-size: 11.5px;
    }
    .kr-ctrl-col h4 {
      margin: 0 0 5px;
      font-size: 11px;
      letter-spacing: 0.8px;
      text-transform: uppercase;
      color: #ffd166;
    }
    .kr-ctrl-item {
      display: flex;
      justify-content: space-between;
      gap: 8px;
      padding: 2.5px 0;
      border-bottom: 1px dashed rgba(255, 224, 190, 0.12);
    }
    .kr-ctrl-item:last-child { border-bottom: none; }
    .kr-ctrl-key {
      font-weight: 900;
      color: #fff3d6;
      white-space: nowrap;
    }

    /* Level Complete + Animated Rank Stamp */
    .kr-rank-stamp-wrap {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 6px;
      margin: -4px 0 14px;
    }
    .kr-rank-stamp {
      width: 96px;
      height: 96px;
      border-radius: 50%;
      display: grid;
      place-items: center;
      font-size: 56px;
      font-weight: 950;
      line-height: 1;
      border: 4px solid #fff8d6;
      letter-spacing: -1px;
      animation: krRankStampIn 0.58s cubic-bezier(0.22, 1.55, 0.36, 1) forwards;
    }
    .kr-rank-stamp.is-rank-S {
      background: linear-gradient(135deg, #fff9c4, #ffd166 42%, #ff8fab 100%);
      color: #361306;
      box-shadow: 0 0 38px rgba(255, 214, 102, 0.92), 0 0 64px rgba(255, 138, 178, 0.55), inset 0 2px 10px rgba(255, 255, 255, 0.8);
      text-shadow: 0 2px 0 rgba(255, 255, 255, 0.65);
      animation: krRankStampIn 0.58s cubic-bezier(0.22, 1.55, 0.36, 1) forwards, krRankSGlow 2.2s ease-in-out 0.6s infinite;
    }
    .kr-rank-stamp.is-rank-A {
      background: linear-gradient(135deg, #e2ffe9, #4ade80 55%, #16a34a);
      color: #062b12;
      box-shadow: 0 0 28px rgba(74, 222, 128, 0.72), inset 0 2px 8px rgba(255, 255, 255, 0.65);
    }
    .kr-rank-stamp.is-rank-B {
      background: linear-gradient(135deg, #e0f7ff, #38bdf8 55%, #0284c7);
      color: #062036;
      box-shadow: 0 0 26px rgba(56, 189, 248, 0.7), inset 0 2px 8px rgba(255, 255, 255, 0.65);
    }
    .kr-rank-stamp.is-rank-C {
      background: linear-gradient(135deg, #ffe7cc, #f4a261 55%, #b45309);
      color: #2f1404;
      box-shadow: 0 0 22px rgba(244, 162, 97, 0.62), inset 0 2px 8px rgba(255, 255, 255, 0.55);
    }
    .kr-rank-badges {
      display: flex;
      gap: 7px;
      flex-wrap: wrap;
      justify-content: center;
      align-items: center;
    }
    .kr-rank-caption {
      font-size: 11px;
      font-weight: 950;
      letter-spacing: 1px;
      text-transform: uppercase;
      color: #ffe8b8;
    }
    .kr-badge-new-rank {
      font-size: 10.5px;
      font-weight: 950;
      padding: 3px 10px;
      border-radius: 999px;
      background: linear-gradient(135deg, #ff7eb3, #ffd166);
      color: #2c0b16;
      border: 1px solid #fff6d6;
      box-shadow: 0 0 14px rgba(255, 198, 102, 0.65);
    }
    .kr-badge-no-deaths {
      font-size: 10.5px;
      font-weight: 950;
      padding: 3px 11px;
      border-radius: 999px;
      background: linear-gradient(135deg, #ffe875, #f4a261);
      color: #2b1306;
      border: 1px solid #fff8d4;
      box-shadow: 0 0 14px rgba(255, 209, 102, 0.72);
    }

    /* World Map Node & Preview Rank Medals */
    .kr-node-rank {
      position: absolute;
      top: -6px;
      right: -8px;
      width: 27px;
      height: 27px;
      border-radius: 50%;
      display: grid;
      place-items: center;
      font-size: 14px;
      font-weight: 950;
      border: 2px solid #fff7d6;
      box-shadow: 0 4px 10px rgba(0, 0, 0, 0.55);
      pointer-events: none;
    }
    .kr-node-rank.is-boss-pos {
      right: auto;
      left: -8px;
    }
    .kr-node-rank.is-rank-S { background: linear-gradient(135deg, #fff6b8, #ffd166 50%, #ff8fab); color: #361306; box-shadow: 0 0 14px rgba(255, 209, 102, 0.85), 0 4px 10px rgba(0,0,0,0.5); }
    .kr-node-rank.is-rank-A { background: linear-gradient(135deg, #d8ffe4, #4ade80 55%, #16a34a); color: #052e16; }
    .kr-node-rank.is-rank-B { background: linear-gradient(135deg, #dff6ff, #38bdf8 55%, #0284c7); color: #062036; }
    .kr-node-rank.is-rank-C { background: linear-gradient(135deg, #ffe2c6, #f4a261 55%, #b45309); color: #2f1404; }
    .kr-preview-rank-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 5px 10px;
      border-radius: 11px;
      background: rgba(0, 0, 0, 0.28);
      border: 1px solid rgba(255, 220, 186, 0.2);
      margin-bottom: 7px;
      font-size: 11.5px;
      font-weight: 850;
      color: #ffe8cc;
    }
    .kr-preview-rank-medal {
      display: inline-grid;
      place-items: center;
      min-width: 28px;
      height: 24px;
      padding: 0 8px;
      border-radius: 999px;
      font-size: 12.5px;
      font-weight: 950;
      border: 2px solid #fff7d6;
    }
    .kr-preview-rank-medal.is-rank-S { background: linear-gradient(135deg, #fff6b8, #ffd166 50%, #ff8fab); color: #361306; box-shadow: 0 0 14px rgba(255, 209, 102, 0.72); }
    .kr-preview-rank-medal.is-rank-A { background: linear-gradient(135deg, #d8ffe4, #4ade80 55%, #16a34a); color: #052e16; }
    .kr-preview-rank-medal.is-rank-B { background: linear-gradient(135deg, #dff6ff, #38bdf8 55%, #0284c7); color: #062036; }
    .kr-preview-rank-medal.is-rank-C { background: linear-gradient(135deg, #ffe2c6, #f4a261 55%, #b45309); color: #2f1404; }
    .kr-preview-rank-medal.is-none {
      background: rgba(255, 255, 255, 0.08);
      border-color: rgba(255, 224, 194, 0.24);
      color: rgba(255, 232, 204, 0.5);
    }

    @keyframes krRankStampIn {
      0% { opacity: 0; transform: scale(2.1) rotate(-18deg); }
      65% { opacity: 1; transform: scale(0.92) rotate(4deg); }
      100% { opacity: 1; transform: scale(1) rotate(0deg); }
    }
    @keyframes krRankSGlow {
      0%, 100% { filter: brightness(1); transform: scale(1); }
      50% { filter: brightness(1.18); transform: scale(1.06); }
    }

    .kr-results-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 11px;
      margin-bottom: 16px;
    }
    .kr-result-tile {
      background: rgba(0, 0, 0, 0.3);
      border: 1px solid rgba(255, 224, 190, 0.22);
      border-radius: 16px;
      padding: 13px;
      text-align: center;
    }
    .kr-result-tile .label {
      font-size: 10px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.8px;
      color: rgba(255, 228, 198, 0.72);
    }
    .kr-result-tile .value {
      font-size: 22px;
      font-weight: 950;
      color: #fff6ed;
      margin-top: 4px;
    }
    .kr-result-badge {
      display: inline-block;
      margin-top: 6px;
      font-size: 10px;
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

    @media (max-width: 880px) {
      .kr-map-body { grid-template-columns: 1fr; }
      .kr-pause-grid, .kr-controls-grid { grid-template-columns: 1fr; }
      .kr-map-canvas { min-height: 280px; }
      .kr-title-screen { background: rgba(18, 12, 16, 0.56); }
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
  private selectedWorld: 1 | 2 | 3 | 4 | 5 = 1;
  private selectedLevelId = 1;
  private activeScreen:
    | 'none'
    | 'title'
    | 'world_map'
    | 'pause'
    | 'controls'
    | 'level_complete'
    | 'game_over'
    | 'victory_finale' = 'none';
  private focusedIndex = 0;
  private gamepadConnected = false;
  private gamepadName = '';
  private returnToScreen: 'title' | 'none' = 'title';

  // Unified Xbox Gamepad polling across ALL menu screens
  private padRafId: number | null = null;
  private padLoopToken = 0;
  private prevPadButtons: Record<string, boolean> = {};
  private padNavCooldown = 0;
  private padTransitionGuard = 0;

  private onKeyDown = (e: KeyboardEvent): void => {
    if (this.activeScreen === 'none') return;

    if (this.activeScreen === 'world_map') {
      if (this.currentLevels.length === 0) return;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        this.moveStageSelection(1);
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        this.moveStageSelection(-1);
      } else if (e.key === 'q' || e.key === 'Q' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        this.switchWorld(-1);
      } else if (e.key === 'e' || e.key === 'E' || e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        this.switchWorld(1);
      } else if (e.key === 'y' || e.key === 'Y') {
        e.preventDefault();
        this.toggleUnlockAllFromPad();
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this.tryLaunchSelectedLevel();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        this.callbacks.onUiSelect?.();
        this.callbacks.onBackToTitle?.();
        if (this.currentSave) this.showTitle(this.currentSave);
      }
      return;
    }

    if (this.activeScreen === 'controls') {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
        e.preventDefault();
        this.closeControlsModal();
      }
      return;
    }

    // Generic menu navigation (title, pause, level_complete, game_over, victory_finale)
    const items = this.getFocusableMenuItems();
    if (items.length === 0) return;

    if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
      e.preventDefault();
      this.moveMenuFocus(1);
    } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
      e.preventDefault();
      this.moveMenuFocus(-1);
    } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
      e.preventDefault();
      if (!this.adjustFocusedSlider(5)) {
        if (
          this.activeScreen === 'level_complete' ||
          this.activeScreen === 'game_over' ||
          this.activeScreen === 'victory_finale'
        ) {
          this.moveMenuFocus(1);
        }
      }
    } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
      e.preventDefault();
      if (!this.adjustFocusedSlider(-5)) {
        if (
          this.activeScreen === 'level_complete' ||
          this.activeScreen === 'game_over' ||
          this.activeScreen === 'victory_finale'
        ) {
          this.moveMenuFocus(-1);
        }
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      this.activateFocusedItem();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      if (this.activeScreen === 'pause') {
        this.callbacks.onUiSelect?.();
        this.callbacks.onResume?.();
      } else if (this.activeScreen === 'game_over' || this.activeScreen === 'level_complete') {
        this.callbacks.onUiSelect?.();
        this.callbacks.onOpenWorldMap?.();
      } else if (this.activeScreen === 'victory_finale') {
        this.callbacks.onUiSelect?.();
        this.callbacks.onBackToTitle?.();
      }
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
          ? `Mando Xbox conectado${name ? `: ${name.slice(0, 24)}` : ''}`
          : 'Mando Xbox no detectado';
      }
    }
  }

  public hideAll(): void {
    this.activeScreen = 'none';
    this.stopMenuPadLoop();
    [
      this.titleEl,
      this.mapEl,
      this.pauseEl,
      this.controlsEl,
      this.completeEl,
      this.gameOverEl,
      this.victoryEl,
    ].forEach((el) => {
      el.classList.remove('is-active');
      el.querySelectorAll('.kr-pad-focus').forEach((n) => n.classList.remove('kr-pad-focus'));
    });
  }

  public showTitle(save: SaveData): void {
    this.hideAll();
    this.currentSave = save;

    const totalCrystals = Object.values(save.levels).reduce(
      (acc, l) => acc + l.starCrystals.filter(Boolean).length,
      0
    );
    const totalGemsBadges = Object.values(save.levels).filter((l) => l.allCratesGem).length;
    const totalLevelsMax = Math.max(20, this.currentLevels.length);
    const totalCrystalsMax = totalLevelsMax * 3;

    this.titleEl.innerHTML = `
      <div class="kr-title-top">
        <div class="kr-title-top-left">
          <div class="kr-pad-pill ${this.gamepadConnected ? 'is-connected' : ''}">
            <span class="kr-pad-dot"></span>
            <span class="kr-pad-label">${
              this.gamepadConnected
                ? `Mando Xbox conectado${this.gamepadName ? `: ${escapeHtml(this.gamepadName.slice(0, 24))}` : ''}`
                : 'Mando Xbox no detectado'
            }</span>
          </div>
        </div>
        <div class="kr-title-top-right">
          <button class="kr-btn kr-btn-ghost" data-act="mute" title="Silenciar audio">
            ${save.muted ? '🔇' : '🔊'} ${save.muted ? 'Silencio' : 'Audio'}
          </button>
        </div>
      </div>

      <div class="kr-panel kr-title-card">
        <span class="kr-title-eyebrow">Edición Kitsune • 2.5D</span>
        <h1 class="kr-title-logo">KITSUNE<br/>RUSH 2.5D</h1>
        <p class="kr-title-sub">Plataformero 2.5D • 20 Niveles • 5 Jefes</p>
        <div class="kr-title-actions">
          <button class="kr-btn kr-btn-primary" data-act="play">▶ JUGAR</button>
          <button class="kr-btn" data-act="map">🗺 MAPA DE MUNDOS</button>
          <button class="kr-btn kr-btn-ghost" data-act="controls">🎮 CONTROLES</button>
        </div>
        <div class="kr-title-progress">
          <span>✦ ${totalCrystals}/${totalCrystalsMax} Cristales</span>
          <span>💎 ${totalGemsBadges}/${totalLevelsMax} Gemas</span>
        </div>
      </div>

      <div class="kr-title-footer">
        Mando Xbox Plug & Play • Teclado completo • Salto de Pared y Rodar-Salto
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
    this.enterMenuScreen('title', 0);
  }

  public showWorldMap(levels: LevelDefinition[], save: SaveData): void {
    this.hideAll();
    this.currentLevels = levels;
    this.currentSave = save;

    const existing = levels.find((l) => l.id === this.selectedLevelId);
    if (existing) {
      this.selectedWorld = worldOfLevel(existing);
    } else {
      const fallback =
        levels.find((l) => l.id === save.unlockedLevel) ??
        levels[0];
      if (fallback) {
        this.selectedLevelId = fallback.id;
        this.selectedWorld = worldOfLevel(fallback);
      }
    }

    this.renderWorldMapShell();
    this.mapEl.classList.add('is-active');
    this.enterMenuScreen('world_map', 0);
  }

  private renderWorldMapShell(): void {
    const levels = this.currentLevels;
    const save = this.currentSave;
    if (!save || levels.length === 0) return;

    const totalCrystals = levels.reduce(
      (sum, l) => sum + (save.levels[l.id]?.starCrystals.filter(Boolean).length ?? 0),
      0
    );
    const totalGems = levels.reduce(
      (sum, l) => sum + (save.levels[l.id]?.allCratesGem ? 1 : 0),
      0
    );

    const worldIds: Array<1 | 2 | 3 | 4 | 5> = [1, 2, 3, 4, 5];
    const tabsHtml = worldIds
      .map((wid) => {
        const theme = WORLD_THEMES[wid];
        const wLevels = levels.filter((l) => worldOfLevel(l) === wid);
        const doneCount = wLevels.filter((l) => save.levels[l.id]?.completed).length;
        const active = this.selectedWorld === wid;
        return `
          <button
            class="kr-world-tab ${active ? 'is-active' : ''}"
            style="--wt-accent:${theme.accent}; --wt-bg:${theme.bgDark}"
            data-world-tab="${wid}"
          >
            <span class="kr-wt-name">${escapeHtml(theme.shortName)}</span>
            <span class="kr-wt-prog">${doneCount}/${wLevels.length || 4} completados</span>
          </button>
        `;
      })
      .join('');

    this.mapEl.innerHTML = `
      <div class="kr-panel kr-map-header">
        <div class="kr-map-title-group">
          <h2>ARCHIPIÉLAGO KITSUNE</h2>
          <span>${levels.length} Niveles • ${totalCrystals}/${levels.length * 3} Cristales • ${totalGems}/${levels.length} Gemas</span>
        </div>
        <div class="kr-map-header-right">
          <label class="kr-toggle">
            <input type="checkbox" data-act="unlock-all" ${save.unlockAll ? 'checked' : ''} />
            <span>Modo Libre (Desbloquear ${levels.length} Niveles)</span>
          </label>
          <button class="kr-btn kr-btn-ghost" data-act="back-title">← Título</button>
        </div>
      </div>

      <div class="kr-panel kr-world-tabs">
        <span class="kr-world-tab-hint">Q / LB</span>
        ${tabsHtml}
        <span class="kr-world-tab-hint">E / RB</span>
      </div>

      <div class="kr-map-body">
        <div class="kr-panel kr-map-canvas"></div>
        <aside class="kr-panel kr-map-preview"></aside>
      </div>
    `;

    this.mapEl.querySelectorAll('[data-world-tab]').forEach((tab) => {
      tab.addEventListener('click', () => {
        const wid = Number(tab.getAttribute('data-world-tab')) as 1 | 2 | 3 | 4 | 5;
        if (wid === this.selectedWorld) return;
        this.selectedWorld = wid;
        const wLevels = this.currentLevels.filter((l) => worldOfLevel(l) === wid);
        if (wLevels.length > 0) this.selectedLevelId = wLevels[0].id;
        this.callbacks.onUiSelect?.();
        this.updateWorldMapContent();
      });
    });

    this.mapEl.querySelector('[data-act="unlock-all"]')?.addEventListener('change', (e) => {
      const checked = (e.target as HTMLInputElement).checked;
      save.unlockAll = checked;
      this.callbacks.onUiSelect?.();
      this.callbacks.onToggleUnlockAll?.(checked);
      this.updateWorldMapContent();
    });

    this.mapEl.querySelector('[data-act="back-title"]')?.addEventListener('click', () => {
      this.callbacks.onUiSelect?.();
      this.callbacks.onBackToTitle?.();
      this.showTitle(save);
    });

    this.updateWorldMapContent();
  }

  private updateWorldMapContent(): void {
    const save = this.currentSave;
    const canvas = this.mapEl.querySelector<HTMLDivElement>('.kr-map-canvas');
    if (!save || !canvas) return;

    // Update active tab styling
    this.mapEl.querySelectorAll('[data-world-tab]').forEach((tab) => {
      const wid = Number(tab.getAttribute('data-world-tab'));
      tab.classList.toggle('is-active', wid === this.selectedWorld);
    });

    const theme = WORLD_THEMES[this.selectedWorld];
    const wLevels = this.currentLevels
      .filter((l) => worldOfLevel(l) === this.selectedWorld)
      .sort((a, b) => a.id - b.id);

    if (wLevels.length > 0 && !wLevels.some((l) => l.id === this.selectedLevelId)) {
      this.selectedLevelId = wLevels[0].id;
    }

    canvas.style.background = `linear-gradient(180deg, ${theme.bgTop} 0%, ${theme.bgMid} 52%, ${theme.bgBot} 100%)`;

    const points = wLevels
      .map((_, i) => {
        const p = WORLD_NODE_POSITIONS[i] ?? { x: 18 + i * 22, y: 50 };
        return `${p.x * 10},${p.y * 5.2}`;
      })
      .join(' L ');

    const islandsHtml = wLevels
      .map((lvl, i) => {
        const p = WORLD_NODE_POSITIONS[i] ?? { x: 18 + i * 22, y: 50 };
        const isBoss = Boolean(lvl.hasBoss) || stageOfLevel(lvl) === 4;
        return `<div class="kr-map-island ${isBoss ? 'is-boss' : ''}" style="left:${p.x}%; top:${p.y}%; background: radial-gradient(ellipse at 50% 35%, ${theme.islandFill}, ${theme.bgDark}); border: 3.5px solid ${theme.islandStroke};"></div>`;
      })
      .join('');

    const nodesHtml = wLevels
      .map((lvl, i) => {
        const pos = WORLD_NODE_POSITIONS[i] ?? { x: 18 + i * 22, y: 50 };
        const unlocked = save.unlockAll || lvl.id <= save.unlockedLevel;
        const prog = save.levels[lvl.id];
        const isSelected = lvl.id === this.selectedLevelId;
        const isBoss = Boolean(lvl.hasBoss) || stageOfLevel(lvl) === 4;
        const code = codeOfLevel(lvl);
        const badges = [
          prog?.completed ? '✓' : '',
          prog?.allCratesGem ? '💎' : '',
          prog?.kiraComplete ? '★' : '',
          prog?.starCrystals?.every(Boolean) ? '✦' : '',
        ]
          .filter(Boolean)
          .join('');

        return `
          <button
            class="kr-map-node ${isSelected ? 'is-selected' : ''} ${unlocked ? '' : 'is-locked'} ${isBoss ? 'is-boss' : ''}"
            style="left:${pos.x}%; top:${pos.y}%; background: radial-gradient(circle at 32% 28%, ${theme.accent}, ${theme.bgDark});"
            data-level-id="${lvl.id}"
            title="${escapeHtml(code + ' ' + lvl.name)}"
          >
            ${isBoss ? `<span class="kr-map-node-crown">👑</span>` : ''}
            ${prog?.completed && prog?.bestRank ? `<span class="kr-node-rank is-rank-${prog.bestRank} ${isBoss ? 'is-boss-pos' : ''}">${prog.bestRank}</span>` : ''}
            ${
              unlocked
                ? `<span class="kr-map-node-code">${escapeHtml(code)}</span><span class="kr-map-node-sub">${isBoss ? 'JEFE' : 'ETAPA'}</span>`
                : `<span class="kr-map-node-lock">🔒</span><span class="kr-map-node-code-dim">${escapeHtml(code)}</span>`
            }
            ${badges ? `<span class="kr-map-node-badges">${badges}</span>` : ''}
            <span class="kr-map-node-label">${escapeHtml(lvl.name)}</span>
          </button>
        `;
      })
      .join('');

    canvas.innerHTML = `
      <div class="kr-map-world-banner" style="color:${theme.accentSoft}; border-color:${theme.accent}">
        ${escapeHtml(theme.fullName)}
      </div>
      <svg class="kr-map-svg" viewBox="0 0 1000 520" preserveAspectRatio="xMidYMid slice">
        ${theme.decorSvg}
      </svg>
      <svg class="kr-map-svg" viewBox="0 0 1000 520" preserveAspectRatio="none" style="z-index:1">
        <path d="M ${points}" fill="none" stroke="rgba(0,0,0,0.48)" stroke-width="14" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
        <path d="M ${points}" fill="none" stroke="${theme.pathColor}" stroke-width="6" stroke-dasharray="14 12" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
      </svg>
      ${islandsHtml}
      ${nodesHtml}
    `;

    canvas.querySelectorAll('.kr-map-node').forEach((node) => {
      node.addEventListener('click', () => {
        const id = Number(node.getAttribute('data-level-id'));
        if (!Number.isFinite(id)) return;
        this.callbacks.onUiSelect?.();
        if (this.selectedLevelId === id) {
          this.tryLaunchSelectedLevel();
        } else {
          this.selectedLevelId = id;
          canvas.querySelectorAll('.kr-map-node').forEach((n) => {
            n.classList.toggle('is-selected', Number(n.getAttribute('data-level-id')) === id);
          });
          this.renderMapPreview();
        }
      });
    });

    this.renderMapPreview();
  }

  private renderMapPreview(): void {
    const previewEl = this.mapEl.querySelector('.kr-map-preview');
    if (!previewEl || !this.currentSave) return;
    const lvl = this.currentLevels.find((l) => l.id === this.selectedLevelId) ?? this.currentLevels[0];
    if (!lvl) return;

    const unlocked = this.currentSave.unlockAll || lvl.id <= this.currentSave.unlockedLevel;
    const prog = this.currentSave.levels[lvl.id];
    const theme = WORLD_THEMES[worldOfLevel(lvl)];
    const code = codeOfLevel(lvl);
    const diff = Math.max(1, Math.min(10, Math.round(lvl.difficulty || 1)));
    const dColor = difficultyColor(diff);
    const letters = ['K', 'I', 'R', 'A'];
    const isBoss = Boolean(lvl.hasBoss) || stageOfLevel(lvl) === 4;

    const pipsHtml = Array.from({ length: 10 }, (_, idx) => {
      const on = idx < diff;
      return `<span class="kr-diff-pip ${on ? 'is-on' : ''}" style="${on ? `background:${dColor}; color:${dColor}` : ''}"></span>`;
    }).join('');

    previewEl.innerHTML = `
      <div>
        <span class="kr-preview-biome" style="background:${theme.accent}">${escapeHtml(code)} • ${escapeHtml(theme.shortName.replace(/^M\d+\s*/, ''))}</span>
        <h3 class="kr-preview-name">${escapeHtml(lvl.name)}</h3>
        <p class="kr-preview-sub">${escapeHtml(lvl.subtitle)}</p>

        <div class="kr-diff-wrap">
          <div class="kr-diff-head">
            <span>Dificultad: ${escapeHtml(lvl.difficultyLabel)}</span>
            <span style="color:${dColor}">${diff}/10</span>
          </div>
          <div class="kr-diff-pips">${pipsHtml}</div>
        </div>

        <div class="kr-preview-meta">
          ${lvl.hasPhaseShift ? `<span class="kr-chip" style="border-color:#ff4fd8;color:#ffc4f2">✦ Cambio de Fase</span>` : ''}
          ${isBoss ? `<span class="kr-chip" style="border-color:#ffd166;color:#ffeaa8">👑 Jefe de Mundo</span>` : ''}
          ${prog?.completed ? `<span class="kr-chip" style="border-color:#4ade80;color:#bbf7d0">✓ Completado</span>` : ''}
        </div>

        <div class="kr-preview-rank-row">
          <span>Mejor Rango</span>
          ${
            prog?.bestRank
              ? `<span class="kr-preview-rank-medal is-rank-${prog.bestRank}">Rango ${prog.bestRank}</span>`
              : `<span class="kr-preview-rank-medal is-none">—</span>`
          }
        </div>

        <div class="kr-preview-stats">
          <div class="kr-stat-box">
            <div class="kr-stat-label">Mejor Tiempo</div>
            <div class="kr-stat-val">${formatTime(prog?.bestTimeSec)}</div>
          </div>
          <div class="kr-stat-box">
            <div class="kr-stat-label">Mejores Caídas</div>
            <div class="kr-stat-val">${prog?.bestDeaths !== null && prog?.bestDeaths !== undefined ? `💀 ${prog.bestDeaths}` : '--'}</div>
          </div>
          <div class="kr-stat-box">
            <div class="kr-stat-label">Gemas</div>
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
          ${unlocked ? `▶ JUGAR ${escapeHtml(code)}` : '🔒 NIVEL BLOQUEADO'}
        </button>
        <p style="margin:8px 0 0; font-size:11px; text-align:center; color:rgba(255,232,204,0.68)">
          ←/→ etapa • Q/E o LB/RB mundo • Y: Modo Libre • Enter/A jugar • B/Esc volver
        </p>
      </div>
    `;

    previewEl.querySelector('[data-act="play-selected"]')?.addEventListener('click', () => {
      this.tryLaunchSelectedLevel();
    });
  }

  private moveStageSelection(dir: -1 | 1): void {
    const wLevels = this.currentLevels
      .filter((l) => worldOfLevel(l) === this.selectedWorld)
      .sort((a, b) => a.id - b.id);
    if (wLevels.length === 0) return;

    const idx = wLevels.findIndex((l) => l.id === this.selectedLevelId);
    const nextIdx = (idx + dir + wLevels.length) % wLevels.length;
    this.selectedLevelId = wLevels[nextIdx].id;
    this.callbacks.onUiSelect?.();
    this.mapEl.querySelectorAll('.kr-map-node').forEach((n) => {
      n.classList.toggle('is-selected', Number(n.getAttribute('data-level-id')) === this.selectedLevelId);
    });
    this.renderMapPreview();
  }

  private switchWorld(dir: -1 | 1): void {
    const next = (((this.selectedWorld - 1 + dir) + 5) % 5) + 1;
    this.selectedWorld = next as 1 | 2 | 3 | 4 | 5;
    const wLevels = this.currentLevels
      .filter((l) => worldOfLevel(l) === this.selectedWorld)
      .sort((a, b) => a.id - b.id);
    if (wLevels.length > 0) this.selectedLevelId = wLevels[0].id;
    this.callbacks.onUiSelect?.();
    this.updateWorldMapContent();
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

  private formatGamepadName(raw: string): string {
    if (!raw) return 'Mando Xbox';
    const lower = raw.toLowerCase();
    if (lower.includes('xbox')) return 'Mando Xbox';
    if (lower.includes('dualsense') || lower.includes('dualshock') || lower.includes('playstation')) {
      return 'Mando PlayStation';
    }
    const clean = raw.replace(/\s*\([^)]*\)\s*/g, '').trim();
    return clean.length > 24 ? `${clean.slice(0, 22)}…` : clean || 'Mando';
  }

  private enterMenuScreen(
    screen: Exclude<typeof this.activeScreen, 'none'>,
    defaultFocusIdx = 0
  ): void {
    this.activeScreen = screen;
    this.focusedIndex = defaultFocusIdx;
    this.padNavCooldown = 0.18;
    this.padTransitionGuard = 0.22;
    this.snapshotPadButtons();
    this.applyMenuFocus();
    this.startMenuPadLoop();
  }

  private getActiveScreenEl(): HTMLDivElement | null {
    switch (this.activeScreen) {
      case 'title': return this.titleEl;
      case 'world_map': return this.mapEl;
      case 'pause': return this.pauseEl;
      case 'controls': return this.controlsEl;
      case 'level_complete': return this.completeEl;
      case 'game_over': return this.gameOverEl;
      case 'victory_finale': return this.victoryEl;
      default: return null;
    }
  }

  private getFocusableMenuItems(): HTMLElement[] {
    if (this.activeScreen === 'title') {
      return [
        this.titleEl.querySelector<HTMLElement>('[data-act="play"]'),
        this.titleEl.querySelector<HTMLElement>('[data-act="map"]'),
        this.titleEl.querySelector<HTMLElement>('[data-act="controls"]'),
      ].filter((el): el is HTMLElement => Boolean(el));
    }
    if (this.activeScreen === 'pause') {
      return [
        this.pauseEl.querySelector<HTMLElement>('[data-act="resume"]'),
        this.pauseEl.querySelector<HTMLElement>('[data-act="restart-cp"]'),
        this.pauseEl.querySelector<HTMLElement>('[data-act="restart-lvl"]'),
        this.pauseEl.querySelector<HTMLElement>('[data-act="back-map"]'),
        this.pauseEl.querySelector<HTMLElement>('[data-act="back-title"]'),
        this.pauseEl.querySelector<HTMLInputElement>('[data-act="vol-music"]')?.closest<HTMLElement>('.kr-slider-row') ?? null,
        this.pauseEl.querySelector<HTMLInputElement>('[data-act="vol-sfx"]')?.closest<HTMLElement>('.kr-slider-row') ?? null,
        this.pauseEl.querySelector<HTMLElement>('[data-act="mute"]'),
        this.pauseEl.querySelector<HTMLElement>('[data-act="toggle-bloom"]'),
        this.pauseEl.querySelector<HTMLElement>('[data-act="toggle-shake"]'),
      ].filter((el): el is HTMLElement => Boolean(el));
    }
    if (
      this.activeScreen === 'controls' ||
      this.activeScreen === 'level_complete' ||
      this.activeScreen === 'game_over' ||
      this.activeScreen === 'victory_finale'
    ) {
      const el = this.getActiveScreenEl();
      if (!el) return [];
      return Array.from(el.querySelectorAll<HTMLElement>('button.kr-btn:not(:disabled)'));
    }
    return [];
  }

  private applyMenuFocus(): void {
    const el = this.getActiveScreenEl();
    if (!el) return;
    el.querySelectorAll('.kr-pad-focus').forEach((n) => n.classList.remove('kr-pad-focus'));
    if (this.activeScreen === 'world_map' || this.activeScreen === 'none') return;

    const items = this.getFocusableMenuItems();
    if (items.length === 0) return;
    this.focusedIndex = Math.max(0, Math.min(items.length - 1, this.focusedIndex));
    const target = items[this.focusedIndex];
    target.classList.add('kr-pad-focus');
    target.scrollIntoView?.({ block: 'nearest' });
  }

  private moveMenuFocus(dir: -1 | 1): void {
    const items = this.getFocusableMenuItems();
    if (items.length === 0) return;
    this.focusedIndex = (this.focusedIndex + dir + items.length) % items.length;
    this.callbacks.onUiSelect?.();
    this.applyMenuFocus();
  }

  private adjustFocusedSlider(delta: number): boolean {
    if (this.activeScreen !== 'pause') return false;
    const items = this.getFocusableMenuItems();
    const target = items[this.focusedIndex];
    if (!target || !target.classList.contains('kr-slider-row')) return false;
    const input = target.querySelector<HTMLInputElement>('input[type="range"]');
    if (!input) return false;
    const nextVal = Math.max(0, Math.min(100, Number(input.value) + delta));
    if (nextVal !== Number(input.value)) {
      input.value = String(nextVal);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }
    return true;
  }

  private activateFocusedItem(): void {
    const items = this.getFocusableMenuItems();
    const target = items[this.focusedIndex];
    if (!target) return;
    if (target.classList.contains('kr-slider-row')) {
      this.adjustFocusedSlider(5);
      return;
    }
    target.click();
  }

  private toggleUnlockAllFromPad(): void {
    if (!this.currentSave || this.activeScreen !== 'world_map') return;
    const next = !this.currentSave.unlockAll;
    this.currentSave.unlockAll = next;
    const checkbox = this.mapEl.querySelector<HTMLInputElement>('[data-act="unlock-all"]');
    if (checkbox) checkbox.checked = next;
    this.callbacks.onUiSelect?.();
    this.callbacks.onToggleUnlockAll?.(next);
    this.updateWorldMapContent();
  }

  private closeControlsModal(): void {
    this.callbacks.onUiSelect?.();
    if (this.returnToScreen === 'title' && this.currentSave) {
      this.showTitle(this.currentSave);
    } else {
      this.hideAll();
    }
  }

  private snapshotPadButtons(): void {
    this.prevPadButtons = {};
    try {
      const pads = navigator.getGamepads?.() ?? [];
      const pad = pads.find((p) => p && p.connected);
      if (!pad) return;
      const btn = (i: number) => Boolean(pad.buttons[i]?.pressed || (pad.buttons[i]?.value ?? 0) > 0.5);
      this.prevPadButtons = {
        a: btn(0),
        b: btn(1),
        x: btn(2),
        y: btn(3),
        lb: btn(4),
        rb: btn(5),
        start: btn(9),
        dup: btn(12),
        ddown: btn(13),
        dleft: btn(14),
        dright: btn(15),
      };
    } catch {
      // Ignore Gamepad API restrictions
    }
  }

  private startMenuPadLoop(): void {
    this.stopMenuPadLoop();
    const token = ++this.padLoopToken;
    let lastTs = performance.now();
    const tick = (ts: number) => {
      if (this.padLoopToken !== token || this.activeScreen === 'none') return;
      const dt = Math.min(0.1, (ts - lastTs) / 1000);
      lastTs = ts;
      this.padNavCooldown = Math.max(0, this.padNavCooldown - dt);
      this.padTransitionGuard = Math.max(0, this.padTransitionGuard - dt);

      try {
        const pads = navigator.getGamepads?.() ?? [];
        const pad = pads.find((p) => p && p.connected);

        // Live Xbox controller status pill update on Title Screen
        if (Boolean(pad) !== this.gamepadConnected) {
          this.setGamepadStatus(Boolean(pad), pad ? this.formatGamepadName(pad.id) : '');
        }

        if (pad) {
          const btn = (i: number) =>
            Boolean(pad.buttons[i]?.pressed || (pad.buttons[i]?.value ?? 0) > 0.5);
          const edge = (key: string, pressed: boolean) => {
            const was = Boolean(this.prevPadButtons[key]);
            this.prevPadButtons[key] = pressed;
            return pressed && !was;
          };

          const aEdge = edge('a', btn(0));
          const bEdge = edge('b', btn(1));
          const xEdge = edge('x', btn(2));
          const yEdge = edge('y', btn(3));
          const lbEdge = edge('lb', btn(4));
          const rbEdge = edge('rb', btn(5));
          const startEdge = edge('start', btn(9));
          const dupEdge = edge('dup', btn(12));
          const ddownEdge = edge('ddown', btn(13));
          const dleftEdge = edge('dleft', btn(14));
          const drightEdge = edge('dright', btn(15));

          if (this.padTransitionGuard <= 0) {
            const ax = pad.axes[0] ?? 0;
            const ay = pad.axes[1] ?? 0;

            let moveUp = dupEdge;
            let moveDown = ddownEdge;
            let moveLeft = dleftEdge;
            let moveRight = drightEdge;

            if (this.padNavCooldown <= 0) {
              if (ay < -0.62) {
                moveUp = true;
                this.padNavCooldown = 0.22;
              } else if (ay > 0.62) {
                moveDown = true;
                this.padNavCooldown = 0.22;
              } else if (ax < -0.62) {
                moveLeft = true;
                this.padNavCooldown = 0.22;
              } else if (ax > 0.62) {
                moveRight = true;
                this.padNavCooldown = 0.22;
              }
            }

            if (this.activeScreen === 'world_map') {
              if (lbEdge || moveUp) this.switchWorld(-1);
              if (rbEdge || moveDown) this.switchWorld(1);
              if (moveLeft) this.moveStageSelection(-1);
              if (moveRight) this.moveStageSelection(1);
              if (yEdge) this.toggleUnlockAllFromPad();
              if (aEdge || startEdge) {
                this.tryLaunchSelectedLevel();
              } else if (bEdge) {
                this.callbacks.onUiSelect?.();
                this.callbacks.onBackToTitle?.();
                if (this.currentSave) this.showTitle(this.currentSave);
              }
            } else if (this.activeScreen === 'title') {
              if (moveUp) this.moveMenuFocus(-1);
              if (moveDown) this.moveMenuFocus(1);
              if (xEdge) {
                const muteBtn = this.titleEl.querySelector<HTMLElement>('[data-act="mute"]');
                muteBtn?.click();
              } else if (aEdge || startEdge) {
                this.activateFocusedItem();
              }
            } else if (this.activeScreen === 'pause') {
              if (moveUp) this.moveMenuFocus(-1);
              if (moveDown) this.moveMenuFocus(1);
              if (moveLeft) this.adjustFocusedSlider(-5);
              if (moveRight) this.adjustFocusedSlider(5);
              if (aEdge) {
                this.activateFocusedItem();
              } else if (bEdge || startEdge) {
                this.callbacks.onUiSelect?.();
                this.callbacks.onResume?.();
              }
            } else if (this.activeScreen === 'controls') {
              if (aEdge || bEdge || startEdge) {
                this.closeControlsModal();
              }
            } else if (
              this.activeScreen === 'level_complete' ||
              this.activeScreen === 'game_over' ||
              this.activeScreen === 'victory_finale'
            ) {
              if (moveUp || moveLeft) this.moveMenuFocus(-1);
              if (moveDown || moveRight) this.moveMenuFocus(1);
              if (aEdge || startEdge) {
                this.activateFocusedItem();
              } else if (bEdge) {
                this.callbacks.onUiSelect?.();
                if (this.activeScreen === 'victory_finale') {
                  this.callbacks.onBackToTitle?.();
                } else {
                  this.callbacks.onOpenWorldMap?.();
                }
              }
            }
          }
        }
      } catch {
        // Ignore Gamepad API restrictions
      }

      if (this.padLoopToken === token && (this.activeScreen as string) !== 'none') {
        this.padRafId = requestAnimationFrame(tick);
      }
    };
    this.padRafId = requestAnimationFrame(tick);
  }

  private stopMenuPadLoop(): void {
    this.padLoopToken++;
    if (this.padRafId !== null) {
      cancelAnimationFrame(this.padRafId);
      this.padRafId = null;
    }
    this.prevPadButtons = {};
  }

  public showPause(save: SaveData, inputMode: 'xbox' | 'keyboard' = 'keyboard'): void {
    this.hideAll();
    this.currentSave = save;
    const bloomOn = save.bloomEnabled ?? true;
    const shakeOn = save.screenShakeEnabled ?? true;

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
            <button class="kr-btn kr-btn-ghost" data-act="toggle-bloom">${bloomOn ? '✨ Gráficos: Alto' : '⚡ Gráficos: Rendimiento'}</button>
            <button class="kr-btn kr-btn-ghost" data-act="toggle-shake">${shakeOn ? '📳 Sacudida: Sí' : '📴 Sacudida: No'}</button>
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
      const prevIdx = this.focusedIndex;
      this.showPause(save, inputMode);
      this.focusedIndex = prevIdx;
      this.applyMenuFocus();
    });
    this.pauseEl.querySelector('[data-act="toggle-bloom"]')?.addEventListener('click', () => {
      save.bloomEnabled = !(save.bloomEnabled ?? true);
      this.callbacks.onSettingsChange?.(save.bloomEnabled, save.screenShakeEnabled ?? true);
      this.callbacks.onUiSelect?.();
      const prevIdx = this.focusedIndex;
      this.showPause(save, inputMode);
      this.focusedIndex = prevIdx;
      this.applyMenuFocus();
    });
    this.pauseEl.querySelector('[data-act="toggle-shake"]')?.addEventListener('click', () => {
      save.screenShakeEnabled = !(save.screenShakeEnabled ?? true);
      this.callbacks.onSettingsChange?.(save.bloomEnabled ?? true, save.screenShakeEnabled);
      this.callbacks.onUiSelect?.();
      const prevIdx = this.focusedIndex;
      this.showPause(save, inputMode);
      this.focusedIndex = prevIdx;
      this.applyMenuFocus();
    });

    this.pauseEl.classList.add('is-active');
    this.enterMenuScreen('pause', 0);
  }

  public showControlsModal(): void {
    this.hideAll();
    this.controlsEl.innerHTML = `
      <div class="kr-panel kr-modal-card">
        <h2 class="kr-modal-title">CONTROLES 2.5D</h2>
        <p class="kr-modal-sub">Mando Xbox (Plug & Play con vibración) y teclado listos para acción precisa</p>
        ${this.controlsCardHtml()}
        <div class="kr-row-actions" style="margin-top:18px">
          <button class="kr-btn kr-btn-primary" data-act="close">Entendido</button>
        </div>
      </div>
    `;
    this.controlsEl.querySelector('[data-act="close"]')?.addEventListener('click', () => {
      this.closeControlsModal();
    });
    this.controlsEl.classList.add('is-active');
    this.enterMenuScreen('controls', 0);
  }

  public showLevelComplete(result: LevelCompleteResult): void {
    this.hideAll();
    const letters = ['K', 'I', 'R', 'A'];
    const canNext = result.hasNextLevel !== false && !result.isFinalLevel;
    const codeLabel = result.levelCode ? `${result.levelCode} — ` : `Nivel ${result.levelId} — `;
    const rank = result.rank;
    const noDeaths = result.deaths === 0;

    this.completeEl.innerHTML = `
      <div class="kr-panel kr-modal-card is-narrow">
        <h2 class="kr-modal-title">¡NIVEL COMPLETADO!</h2>
        <p class="kr-modal-sub">${escapeHtml(codeLabel)}${escapeHtml(result.levelName)}</p>

        ${
          rank || noDeaths
            ? `
          <div class="kr-rank-stamp-wrap">
            ${rank ? `<div class="kr-rank-caption">Rango Final</div><div class="kr-rank-stamp is-rank-${rank}">${rank}</div>` : ''}
            <div class="kr-rank-badges">
              ${result.isNewBestRank ? `<span class="kr-badge-new-rank">✨ ¡Nuevo Récord!</span>` : ''}
              ${noDeaths ? `<span class="kr-badge-no-deaths">👑 ¡SIN CAÍDAS!</span>` : ''}
            </div>
          </div>
        `
            : ''
        }

        <div class="kr-results-grid">
          <div class="kr-result-tile">
            <div class="label">Gemas</div>
            <div class="value">💎 ${result.gems}${result.totalGems > 0 ? `/${result.totalGems}` : ''}</div>
            ${result.deaths !== undefined ? `<div class="label" style="margin-top:6px">Caídas: 💀 ${result.deaths}</div>` : ''}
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
    this.enterMenuScreen('level_complete', 0);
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
    this.enterMenuScreen('game_over', 0);
  }

  public showVictoryFinale(save: SaveData): void {
    this.hideAll();
    this.currentSave = save;
    const entries = Object.values(save.levels);
    const totalLevelsMax = Math.max(20, this.currentLevels.length);
    const totalGems = entries.reduce((s, l) => s + l.bestGems, 0);
    const cratesGems = entries.filter((l) => l.allCratesGem).length;
    const kiraSets = entries.filter((l) => l.kiraComplete).length;
    const crystals = entries.reduce((s, l) => s + l.starCrystals.filter(Boolean).length, 0);

    this.victoryEl.innerHTML = `
      <div class="kr-panel kr-modal-card is-narrow">
        <h2 class="kr-modal-title">¡VICTORIA FINAL!</h2>
        <p class="kr-modal-sub">Has conquistado los 20 niveles, derrotado a los 5 jefes y devuelto la luz a la Ciudadela Estelar.</p>
        <div class="kr-results-grid">
          <div class="kr-result-tile">
            <div class="label">Récord Gemas</div>
            <div class="value">💎 ${totalGems}</div>
          </div>
          <div class="kr-result-tile">
            <div class="label">Cristales Estelares</div>
            <div class="value">✦ ${crystals}/${totalLevelsMax * 3}</div>
          </div>
          <div class="kr-result-tile">
            <div class="label">Gemas de Cajas</div>
            <div class="value">📦 ${cratesGems}/${totalLevelsMax}</div>
          </div>
          <div class="kr-result-tile">
            <div class="label">Sets K-I-R-A</div>
            <div class="value">★ ${kiraSets}/${totalLevelsMax}</div>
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
    this.enterMenuScreen('victory_finale', 0);
  }

  public dispose(): void {
    this.activeScreen = 'none';
    this.stopMenuPadLoop();
    window.removeEventListener('keydown', this.onKeyDown);
    this.root.remove();
  }

  private controlsCardHtml(): string {
    return `
      <div class="kr-controls-grid">
        <div class="kr-ctrl-col">
          <h4>🎮 Mando Xbox (2.5D)</h4>
          <div class="kr-ctrl-item"><span>Correr Izquierda / Derecha</span><span class="kr-ctrl-key">Stick Izq / D-Pad</span></div>
          <div class="kr-ctrl-item"><span>Salto / Doble / Planeo</span><span class="kr-ctrl-key">A (mantener)</span></div>
          <div class="kr-ctrl-item"><span>Salto de Pared (Wall-Jump)</span><span class="kr-ctrl-key">A junto a muro</span></div>
          <div class="kr-ctrl-item"><span>Ataque Giro</span><span class="kr-ctrl-key">X</span></div>
          <div class="kr-ctrl-item"><span>Rodar / Roll-Jump</span><span class="kr-ctrl-key">B o RB (+A)</span></div>
          <div class="kr-ctrl-item"><span>Impulso Aéreo (Foxfire Dash)</span><span class="kr-ctrl-key">B / RB en el aire</span></div>
          <div class="kr-ctrl-item"><span>Golpe en Picado</span><span class="kr-ctrl-key">↓+B / LT / RT</span></div>
          <div class="kr-ctrl-item"><span>Cambio de Fase</span><span class="kr-ctrl-key">Y o LB</span></div>
          <div class="kr-ctrl-item"><span>Pausa / Reinicio Checkpoint</span><span class="kr-ctrl-key">Start / Back</span></div>
        </div>
        <div class="kr-ctrl-col">
          <h4>⌨️ Teclado (2.5D)</h4>
          <div class="kr-ctrl-item"><span>Correr Izquierda / Derecha</span><span class="kr-ctrl-key">A / D o ← / →</span></div>
          <div class="kr-ctrl-item"><span>Salto / Doble / Planeo</span><span class="kr-ctrl-key">Espacio</span></div>
          <div class="kr-ctrl-item"><span>Salto de Pared (Wall-Jump)</span><span class="kr-ctrl-key">Espacio en muro</span></div>
          <div class="kr-ctrl-item"><span>Ataque Giro</span><span class="kr-ctrl-key">J / Z / Clic</span></div>
          <div class="kr-ctrl-item"><span>Rodar / Roll-Jump</span><span class="kr-ctrl-key">Shift / K (+Espacio)</span></div>
          <div class="kr-ctrl-item"><span>Impulso Aéreo (Foxfire Dash)</span><span class="kr-ctrl-key">Shift / K en el aire</span></div>
          <div class="kr-ctrl-item"><span>Golpe en Picado</span><span class="kr-ctrl-key">Ctrl / C / S aire</span></div>
          <div class="kr-ctrl-item"><span>Cambio de Fase</span><span class="kr-ctrl-key">E / Q</span></div>
          <div class="kr-ctrl-item"><span>Pausa / Reinicio Checkpoint</span><span class="kr-ctrl-key">Esc o P / R</span></div>
        </div>
      </div>
    `;
  }
}
