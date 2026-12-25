import type { HudState } from '../types';

const HUD_STYLE_ID = 'kitsune-hud-styles';

function ensureHudStyles(): void {
  const existing = document.getElementById(HUD_STYLE_ID);
  if (existing) existing.remove();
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
      background: linear-gradient(145deg, rgba(44, 28, 30, 0.72), rgba(24, 18, 26, 0.68));
      border: 1.5px solid rgba(255, 206, 162, 0.36);
      box-shadow: 0 10px 28px rgba(0, 0, 0, 0.34), inset 0 1px 0 rgba(255, 240, 224, 0.26);
      backdrop-filter: blur(12px);
      -webkit-backdrop-filter: blur(12px);
    }

    /* Top Left */
    .kr-hud-tl {
      position: absolute;
      top: 14px;
      left: 16px;
      display: flex;
      flex-direction: column;
      gap: 7px;
      align-items: flex-start;
    }
    .kr-hud-level-pill {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 4px 14px 4px 6px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 900;
      letter-spacing: 0.7px;
      text-transform: uppercase;
      color: #ffe9cf;
    }
    .kr-hud-level-num {
      background: linear-gradient(135deg, #ffd166, #f4845f 65%, #e86a82);
      color: #241008;
      border-radius: 999px;
      padding: 2px 9px;
      font-size: 11px;
      font-weight: 950;
      box-shadow: 0 2px 8px rgba(244, 132, 95, 0.45);
    }
    .kr-hud-vitals-row {
      display: flex;
      align-items: center;
      gap: 7px;
    }
    .kr-hud-vitals {
      display: flex;
      align-items: center;
      gap: 9px;
      padding: 6px 13px;
      border-radius: 999px;
      transition: border-color 0.2s ease, box-shadow 0.2s ease;
    }
    .kr-hud-vitals.is-hurt {
      border-color: rgba(255, 78, 102, 0.92);
      box-shadow: 0 0 20px rgba(255, 65, 92, 0.65), 0 10px 28px rgba(0, 0, 0, 0.4);
      animation: krHudHurtShake 0.36s cubic-bezier(0.36, 0.07, 0.19, 0.97);
    }
    .kr-hud-hearts {
      display: flex;
      align-items: center;
      gap: 4px;
    }
    .kr-hud-heart {
      width: 22px;
      height: 22px;
      filter: drop-shadow(0 2px 6px rgba(255, 93, 125, 0.55));
      transition: transform 0.22s cubic-bezier(0.22, 1.5, 0.36, 1), opacity 0.2s ease;
    }
    .kr-hud-heart.is-empty {
      opacity: 0.24;
      filter: grayscale(1);
      transform: scale(0.84);
    }

    /* Foxfire Air-Dash Ready Flame Icon */
    .kr-hud-dash {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 26px;
      height: 26px;
      border-radius: 50%;
      border: 1.5px solid rgba(255, 200, 120, 0.35);
      background: rgba(255, 160, 80, 0.12);
      transition: transform 0.22s cubic-bezier(0.22, 1.6, 0.36, 1), opacity 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
    }
    .kr-hud-dash svg {
      width: 17px;
      height: 17px;
    }
    .kr-hud-dash.is-ready {
      border-color: rgba(255, 214, 102, 0.95);
      background: radial-gradient(circle at 50% 60%, rgba(255, 198, 92, 0.42), rgba(244, 106, 62, 0.24));
      box-shadow: 0 0 14px rgba(255, 168, 72, 0.68), inset 0 0 6px rgba(255, 240, 180, 0.4);
      animation: krFlamePulse 1.4s ease-in-out infinite;
    }
    .kr-hud-dash.is-spent {
      opacity: 0.36;
      filter: grayscale(0.88);
      transform: scale(0.86);
      box-shadow: none;
      animation: none;
    }
    .kr-hud-dash.is-recharge {
      animation: krPop 0.28s cubic-bezier(0.22, 1.6, 0.36, 1);
    }

    .kr-hud-shield {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 2px 9px;
      border-radius: 999px;
      background: linear-gradient(135deg, rgba(114, 239, 221, 0.3), rgba(78, 168, 222, 0.34));
      border: 1px solid rgba(145, 248, 255, 0.78);
      color: #d6fcff;
      font-size: 10px;
      font-weight: 900;
      letter-spacing: 0.5px;
      box-shadow: 0 0 14px rgba(86, 207, 225, 0.42);
      animation: krHudPulse 1.8s ease-in-out infinite;
    }
    .kr-hud-shield.is-hidden {
      display: none;
    }
    .kr-hud-deaths {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 6px 12px;
      border-radius: 999px;
      font-size: 13px;
      font-weight: 900;
      font-variant-numeric: tabular-nums;
      color: #ffd7d7;
      border-color: rgba(255, 150, 160, 0.34);
    }
    .kr-hud-deaths.is-bump {
      animation: krPop 0.32s ease;
    }

    /* Top Center */
    .kr-hud-tc {
      position: absolute;
      top: 14px;
      left: 50%;
      transform: translateX(-50%);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 7px;
      min-width: 210px;
    }
    .kr-hud-boss {
      width: min(460px, 44vw);
      padding: 9px 16px 11px;
      border-radius: 16px;
      border-color: rgba(255, 120, 130, 0.68);
      background: linear-gradient(160deg, rgba(58, 18, 28, 0.9), rgba(24, 12, 20, 0.86));
      box-shadow: 0 12px 30px rgba(0, 0, 0, 0.52), 0 0 26px rgba(255, 80, 100, 0.32);
    }
    .kr-hud-boss.is-hidden {
      display: none;
    }
    .kr-hud-boss.is-entering {
      animation: krBossEnter 0.55s cubic-bezier(0.22, 1.35, 0.36, 1) forwards;
    }
    .kr-hud-boss-head {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 10px;
      margin-bottom: 6px;
    }
    .kr-hud-boss-titles {
      display: flex;
      flex-direction: column;
      gap: 1px;
    }
    .kr-hud-boss-name {
      font-size: 13.5px;
      font-weight: 950;
      letter-spacing: 0.9px;
      text-transform: uppercase;
      color: #ffe4c4;
      line-height: 1.1;
      text-shadow: 0 2px 6px rgba(0, 0, 0, 0.78);
    }
    .kr-hud-boss-subtitle {
      font-size: 10.5px;
      font-weight: 800;
      font-style: italic;
      letter-spacing: 0.5px;
      color: rgba(255, 206, 168, 0.86);
      text-shadow: 0 1px 4px rgba(0, 0, 0, 0.72);
    }
    .kr-hud-boss-subtitle.is-hidden {
      display: none;
    }
    .kr-hud-boss-phase {
      font-size: 10px;
      font-weight: 900;
      letter-spacing: 0.6px;
      text-transform: uppercase;
      color: #ffaaa0;
      padding: 2px 9px;
      border-radius: 999px;
      background: rgba(255, 80, 96, 0.24);
      border: 1px solid rgba(255, 135, 135, 0.48);
      flex-shrink: 0;
    }
    .kr-hud-boss-track {
      position: relative;
      height: 12px;
      border-radius: 999px;
      background: rgba(0, 0, 0, 0.58);
      border: 1px solid rgba(255, 196, 155, 0.28);
      overflow: hidden;
    }
    .kr-hud-boss-lag {
      position: absolute;
      inset: 0 auto 0 0;
      background: linear-gradient(90deg, #ffd89b, #fff5dc);
      border-radius: 999px;
      transition: width 0.55s cubic-bezier(0.22, 0.61, 0.36, 1);
    }
    .kr-hud-boss-fill {
      position: absolute;
      inset: 0 auto 0 0;
      background: linear-gradient(90deg, #d4265a, #ff5864, #ff9f43);
      border-radius: 999px;
      box-shadow: 0 0 12px rgba(255, 95, 85, 0.68);
      transition: width 0.14s ease-out;
    }

    .kr-hud-phase-pill {
      display: inline-flex;
      align-items: center;
      gap: 9px;
      padding: 5px 15px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 950;
      letter-spacing: 0.9px;
      text-transform: uppercase;
      transition: border-color 0.2s ease, box-shadow 0.2s ease, transform 0.2s ease;
    }
    .kr-hud-phase-pill.is-hidden {
      display: none;
    }
    .kr-hud-phase-pill.phase-magenta {
      border-color: rgba(255, 79, 216, 0.9);
      background: linear-gradient(135deg, rgba(64, 18, 58, 0.8), rgba(32, 16, 38, 0.78));
      box-shadow: 0 0 20px rgba(255, 79, 216, 0.48), 0 8px 20px rgba(0, 0, 0, 0.34);
    }
    .kr-hud-phase-pill.phase-cyan {
      border-color: rgba(54, 226, 255, 0.9);
      background: linear-gradient(135deg, rgba(16, 52, 68, 0.8), rgba(16, 26, 40, 0.78));
      box-shadow: 0 0 20px rgba(54, 226, 255, 0.48), 0 8px 20px rgba(0, 0, 0, 0.34);
    }
    .kr-hud-phase-dot {
      width: 10px;
      height: 10px;
      border-radius: 50%;
      transition: transform 0.2s ease, background 0.2s ease;
    }
    .phase-magenta .kr-hud-phase-dot.is-m {
      background: #ff4fd8;
      box-shadow: 0 0 11px #ff4fd8;
      transform: scale(1.22);
    }
    .phase-magenta .kr-hud-phase-dot.is-c {
      background: rgba(54, 226, 255, 0.26);
    }
    .phase-cyan .kr-hud-phase-dot.is-c {
      background: #36e2ff;
      box-shadow: 0 0 11px #36e2ff;
      transform: scale(1.22);
    }
    .phase-cyan .kr-hud-phase-dot.is-m {
      background: rgba(255, 79, 216, 0.26);
    }
    .phase-magenta .kr-hud-phase-text { color: #ffc2f3; }
    .phase-cyan .kr-hud-phase-text { color: #c0f8ff; }
    .kr-hud-phase-key {
      font-size: 9px;
      font-weight: 900;
      padding: 1px 6px;
      border-radius: 5px;
      background: rgba(255, 255, 255, 0.14);
      border: 1px solid rgba(255, 255, 255, 0.3);
      color: #fff;
    }

    /* Top Right */
    .kr-hud-tr {
      position: absolute;
      top: 14px;
      right: 16px;
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 7px;
    }
    .kr-hud-counters {
      display: flex;
      align-items: center;
      gap: 11px;
      padding: 6px 14px;
      border-radius: 999px;
    }
    .kr-hud-stat {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      font-weight: 900;
      font-size: 15px;
      font-variant-numeric: tabular-nums;
      text-shadow: 0 2px 6px rgba(0, 0, 0, 0.55);
      transform-origin: center;
    }
    .kr-hud-stat.is-pop {
      animation: krStatPop 0.26s cubic-bezier(0.22, 1.7, 0.36, 1);
    }
    .kr-hud-stat-sub {
      font-size: 11px;
      color: rgba(255, 224, 196, 0.72);
      font-weight: 800;
    }
    .kr-hud-sep {
      width: 1px;
      height: 18px;
      background: rgba(255, 214, 178, 0.28);
    }
    .kr-hud-collectibles {
      display: flex;
      align-items: center;
      gap: 9px;
      padding: 5px 12px;
      border-radius: 999px;
    }
    .kr-hud-kira {
      display: flex;
      gap: 4px;
    }
    .kr-hud-letter {
      width: 23px;
      height: 23px;
      border-radius: 7px;
      display: grid;
      place-items: center;
      font-size: 12px;
      font-weight: 950;
      background: rgba(255, 240, 224, 0.08);
      border: 1.5px solid rgba(255, 212, 168, 0.3);
      color: rgba(255, 228, 196, 0.34);
      transition: transform 0.28s cubic-bezier(0.22, 1.6, 0.36, 1), background 0.25s ease;
    }
    .kr-hud-letter.is-got {
      background: linear-gradient(145deg, #ffe270, #f4a261 65%, #f4845f);
      border-color: #fff6c6;
      color: #361a08;
      box-shadow: 0 0 12px rgba(255, 209, 102, 0.75);
      transform: scale(1.1);
    }
    .kr-hud-crystals {
      display: flex;
      gap: 3px;
      align-items: center;
    }
    .kr-hud-crystal {
      width: 20px;
      height: 20px;
      opacity: 0.24;
      filter: grayscale(1);
      transition: transform 0.3s cubic-bezier(0.22, 1.6, 0.36, 1), opacity 0.25s ease;
    }
    .kr-hud-crystal.is-got {
      opacity: 1;
      filter: drop-shadow(0 0 9px rgba(100, 235, 255, 0.88));
      transform: scale(1.15);
    }
    .kr-hud-meta-row {
      display: flex;
      align-items: center;
      gap: 7px;
    }
    .kr-hud-timer {
      font-size: 12.5px;
      font-weight: 900;
      font-variant-numeric: tabular-nums;
      color: #ffe8cf;
      padding: 3.5px 11px;
      border-radius: 999px;
      letter-spacing: 0.35px;
      min-width: 58px;
      text-align: center;
    }

    /* Live Combo Multiplier Pill + Decay Bar + ¡FIEBRE KITSUNE! */
    .kr-hud-combo {
      position: relative;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 3px;
      padding: 4px 13px 5px;
      border-radius: 13px;
      color: #2b1308;
      background: linear-gradient(135deg, #ffe873, #f4a261 60%, #ff8fa3);
      box-shadow: 0 0 18px rgba(255, 190, 96, 0.72), 0 6px 14px rgba(0, 0, 0, 0.35);
      border: 1.5px solid #fff4cc;
      transform: scale(0.75);
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.2s ease, transform 0.22s cubic-bezier(0.22, 1.6, 0.36, 1);
      overflow: hidden;
    }
    .kr-hud-combo.is-active {
      opacity: 1;
      transform: scale(1);
    }
    .kr-hud-combo.is-pop {
      animation: krComboPop 0.25s cubic-bezier(0.22, 1.65, 0.36, 1);
    }
    .kr-hud-combo.is-fever {
      background: linear-gradient(90deg, #ffe66d, #ff8fa3, #a0e9ff, #ffd166, #ff8fab, #ffe66d);
      background-size: 320% 100%;
      border-color: #fffbe0;
      color: #240d0a;
      box-shadow: 0 0 26px rgba(255, 214, 102, 0.92), 0 0 42px rgba(255, 128, 178, 0.55);
      animation: krFeverShift 2.2s linear infinite, krFeverPulse 0.85s ease-in-out infinite;
    }
    .kr-hud-combo-label {
      font-size: 12px;
      font-weight: 950;
      letter-spacing: 0.55px;
      white-space: nowrap;
      line-height: 1.1;
      text-shadow: 0 1px 0 rgba(255, 255, 255, 0.42);
    }
    .kr-hud-combo-bar {
      width: 100%;
      min-width: 68px;
      height: 4px;
      border-radius: 999px;
      background: rgba(36, 14, 10, 0.28);
      overflow: hidden;
    }
    .kr-hud-combo-bar-fill {
      height: 100%;
      width: 100%;
      border-radius: 999px;
      background: linear-gradient(90deg, #7c1f0e, #ffffff);
      transition: width 0.06s linear;
    }
    .kr-hud-combo.is-fever .kr-hud-combo-bar-fill {
      background: linear-gradient(90deg, #ffffff, #fff2a6, #ffffff);
    }

    /* Toast (inside .kr-hud-tc flex flow so it NEVER overlaps Boss HP or Phase pill) */
    .kr-hud-toast {
      margin-top: 2px;
      padding: 7px 20px;
      border-radius: 999px;
      font-size: 13px;
      font-weight: 900;
      letter-spacing: 0.35px;
      color: #fff8f0;
      background: linear-gradient(145deg, rgba(28, 16, 24, 0.94), rgba(18, 12, 20, 0.92));
      border: 1.5px solid rgba(255, 196, 132, 0.85);
      box-shadow: 0 10px 26px rgba(0, 0, 0, 0.58), 0 0 18px rgba(244, 162, 97, 0.32);
      text-shadow: 0 1px 4px rgba(0, 0, 0, 0.7);
      opacity: 0;
      transform: translateY(-8px) scale(0.96);
      transition: opacity 0.22s ease, transform 0.24s cubic-bezier(0.22, 1.35, 0.36, 1);
      white-space: nowrap;
      max-width: 82vw;
      overflow: hidden;
      text-overflow: ellipsis;
      pointer-events: none;
    }
    .kr-hud-toast.is-visible {
      opacity: 1;
      transform: translateY(0) scale(1);
    }

    /* Bottom Center */
    .kr-hud-bc {
      position: absolute;
      bottom: 12px;
      left: 50%;
      transform: translateX(-50%);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 6px;
      max-width: 94vw;
    }
    .kr-hud-hint {
      padding: 6px 18px;
      border-radius: 999px;
      font-size: 13px;
      font-weight: 850;
      color: #fff4e0;
      border-color: rgba(255, 209, 102, 0.72);
      background: linear-gradient(145deg, rgba(52, 28, 28, 0.86), rgba(32, 24, 34, 0.82));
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
      gap: 9px;
      padding: 5px 14px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 800;
      color: rgba(255, 238, 222, 0.92);
    }
    .kr-hud-ctrl {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      white-space: nowrap;
    }
    .kr-hud-glyph {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 20px;
      height: 19px;
      padding: 0 6px;
      border-radius: 999px;
      font-size: 10px;
      font-weight: 950;
      letter-spacing: 0.2px;
      background: rgba(255, 236, 218, 0.16);
      border: 1px solid rgba(255, 218, 178, 0.45);
      color: #fff8f0;
    }
    .kr-hud-glyph.is-xbox-a { background: #2fb344; border-color: #a6efb2; color: #fff; }
    .kr-hud-glyph.is-xbox-x { background: #2c7be5; border-color: #a5cbff; color: #fff; }
    .kr-hud-glyph.is-xbox-b { background: #e03e52; border-color: #ffadb8; color: #fff; }
    .kr-hud-glyph.is-xbox-y { background: #e6a800; border-color: #ffe89e; color: #2b1a00; }
    .kr-hud-glyph.is-kb { border-radius: 6px; background: rgba(255, 224, 194, 0.2); }
    .kr-hud-ctrl-wall {
      color: #ffd8a8;
      padding-left: 4px;
      border-left: 1px solid rgba(255, 214, 178, 0.28);
    }

    @keyframes krHudPulse {
      0%, 100% { filter: brightness(1); }
      50% { filter: brightness(1.22); }
    }
    @keyframes krFlamePulse {
      0%, 100% { transform: scale(1); filter: brightness(1); }
      50% { transform: scale(1.08); filter: brightness(1.2); }
    }
    @keyframes krBossEnter {
      0% { opacity: 0; transform: translateY(-28px) scale(0.9); filter: brightness(1.4); }
      65% { opacity: 1; transform: translateY(4px) scale(1.02); filter: brightness(1.1); }
      100% { opacity: 1; transform: translateY(0) scale(1); filter: brightness(1); }
    }
    @keyframes krHudHurtShake {
      0%, 100% { transform: translateX(0); }
      18% { transform: translateX(-6px); }
      38% { transform: translateX(6px); }
      58% { transform: translateX(-4px); }
      78% { transform: translateX(3px); }
    }
    @keyframes krStatPop {
      0% { transform: scale(1); }
      45% { transform: scale(1.28); filter: brightness(1.3); }
      100% { transform: scale(1); }
    }
    @keyframes krComboPop {
      0% { transform: scale(0.92); }
      50% { transform: scale(1.18); }
      100% { transform: scale(1); }
    }
    @keyframes krFeverShift {
      0% { background-position: 0% 50%; }
      100% { background-position: 320% 50%; }
    }
    @keyframes krFeverPulse {
      0%, 100% { transform: scale(1); }
      50% { transform: scale(1.06); }
    }
    @keyframes krPop {
      0% { transform: scale(1); }
      45% { transform: scale(1.24); }
      100% { transform: scale(1); }
    }
    @media (max-width: 720px) {
      .kr-hud-controls { display: none; }
      .kr-hud-stat { font-size: 13px; }
      .kr-hud-boss { width: 62vw; }
    }
  `;
  document.head.appendChild(style);
}

const HEART_SVG = `
  <svg viewBox="0 0 24 24" class="kr-hud-heart" aria-hidden="true">
    <path fill="#ff5d73" stroke="#ffd8e0" stroke-width="1.4"
      d="M12 20.6l-1.45-1.32C5.4 14.6 2 11.52 2 7.72 2 4.64 4.42 2.25 7.5 2.25c1.74 0 3.41.81 4.5 2.09 1.09-1.28 2.76-2.09 4.5-2.09 3.08 0 5.5 2.39 5.5 5.47 0 3.8-3.4 6.88-8.55 11.57L12 20.6z"/>
  </svg>`;

const FOXFIRE_FLAME_SVG = `
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path fill="#ff8547" stroke="#fff3c4" stroke-width="1.2"
      d="M12.4 2.2c.2 2.9-1.4 4.6-2.8 6.1C7.6 10.4 6 12.1 6 15a6 6 0 0 0 12 0c0-2.6-1.4-4.7-2.6-6.2-.1 1.6-.9 2.7-1.9 3.1.4-2.8.1-6.5-1.1-9.7z"/>
    <path fill="#ffe878"
      d="M12 12.2c.3 1.4-.4 2.3-1.1 3.1-.7.8-1.1 1.5-1.1 2.4a2.2 2.2 0 0 0 4.4 0c0-1.1-.6-2-1.2-2.7-.2.6-.5 1-.9 1.1.2-1.2.2-2.5-.1-3.9z"/>
  </svg>`;

const GEM_SVG = `
  <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true">
    <polygon points="12,2 21,9 12,22 3,9" fill="#ff9f43" stroke="#fff3c4" stroke-width="1.6"/>
    <polygon points="12,2 16.5,9 12,22 7.5,9" fill="#ffd166" opacity="0.88"/>
  </svg>`;

const CRATE_SVG = `
  <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true">
    <rect x="3" y="3" width="18" height="18" rx="3" fill="#c97a3a" stroke="#f6d5aa" stroke-width="1.6"/>
    <line x1="4" y1="4" x2="20" y2="20" stroke="#7a3e16" stroke-width="2"/>
    <line x1="20" y1="4" x2="4" y2="20" stroke="#7a3e16" stroke-width="2"/>
  </svg>`;

const CRYSTAL_SVG = `
  <svg viewBox="0 0 24 24" class="kr-hud-crystal" aria-hidden="true">
    <polygon points="12,1.5 19.5,9.5 12,22.5 4.5,9.5" fill="#48dbfb" stroke="#e0fbff" stroke-width="1.6"/>
    <polygon points="12,1.5 15.5,9.5 12,22.5 8.5,9.5" fill="#c8f7ff" opacity="0.72"/>
  </svg>`;

const KIRA_CHARS = ['K', 'I', 'R', 'A'] as const;

function formatTimeTenths(sec: number): string {
  const tenthsTotal = Math.max(0, Math.floor(sec * 10));
  const tenths = tenthsTotal % 10;
  const totalSec = Math.floor(tenthsTotal / 10);
  const m = Math.floor(totalSec / 60);
  const r = totalSec % 60;
  return `${m}:${r.toString().padStart(2, '0')}.${tenths}`;
}

export class HudOverlay {
  private container: HTMLElement;
  private root: HTMLDivElement;

  private levelNumEl: HTMLSpanElement;
  private levelNameEl: HTMLSpanElement;
  private vitalsEl: HTMLDivElement;
  private heartsEl: HTMLDivElement;
  private dashEl: HTMLDivElement;
  private shieldEl: HTMLDivElement;
  private deathsWrapEl: HTMLDivElement;
  private deathsValEl: HTMLSpanElement;

  private bossWrapEl: HTMLDivElement;
  private bossNameEl: HTMLSpanElement;
  private bossSubtitleEl: HTMLSpanElement;
  private bossPhaseEl: HTMLSpanElement;
  private bossFillEl: HTMLDivElement;
  private bossLagEl: HTMLDivElement;

  private phasePillEl: HTMLDivElement;
  private phaseTextEl: HTMLSpanElement;
  private phaseKeyEl: HTMLSpanElement;

  private gemStatEl: HTMLDivElement;
  private crateStatEl: HTMLDivElement;
  private gemsEl: HTMLSpanElement;
  private gemsTotalEl: HTMLSpanElement;
  private cratesEl: HTMLSpanElement;
  private cratesTotalEl: HTMLSpanElement;
  private letterEls: HTMLDivElement[] = [];
  private crystalEls: HTMLDivElement[] = [];
  private timerEl: HTMLDivElement;

  private comboEl: HTMLDivElement;
  private comboLabelEl: HTMLSpanElement;
  private comboBarFillEl: HTMLDivElement;

  private toastEl: HTMLDivElement;
  private hintEl: HTMLDivElement;
  private controlsEl: HTMLDivElement;

  private toastTimer: number | null = null;
  private bossLagTimer: number | null = null;
  private lastBossPct = 100;
  private bossVisible = false;
  private lastInputMode: 'xbox' | 'keyboard' | null = null;
  private lastHasPhaseShift: boolean | null = null;
  private lastMaxHp = -1;
  private lastHp = -1;
  private lastGems = -1;
  private lastCrates = -1;
  private lastDashReady: boolean | null = null;
  private lastDeaths = -1;
  private lastCombo = 0;

  constructor(container: HTMLElement) {
    ensureHudStyles();
    this.container = container;

    this.root = document.createElement('div');
    this.root.className = 'kr-hud-root';
    this.root.innerHTML = `
      <div class="kr-hud-tl">
        <div class="kr-hud-level-pill kr-hud-glass">
          <span class="kr-hud-level-num">1-1</span>
          <span class="kr-hud-level-name">Bosque Ámbar</span>
        </div>
        <div class="kr-hud-vitals-row">
          <div class="kr-hud-vitals kr-hud-glass">
            <div class="kr-hud-hearts"></div>
            <div class="kr-hud-dash is-ready" title="Impulso Aéreo (Foxfire Dash)">${FOXFIRE_FLAME_SVG}</div>
            <div class="kr-hud-shield is-hidden">✦ ESCUDO</div>
          </div>
          <div class="kr-hud-deaths kr-hud-glass" title="Caídas en este nivel">
            <span>💀</span><span class="kr-hud-deaths-val">0</span>
          </div>
        </div>
      </div>

      <div class="kr-hud-tc">
        <div class="kr-hud-boss kr-hud-glass is-hidden">
          <div class="kr-hud-boss-head">
            <div class="kr-hud-boss-titles">
              <span class="kr-hud-boss-name">Lord Kitsunebi</span>
              <span class="kr-hud-boss-subtitle is-hidden"></span>
            </div>
            <span class="kr-hud-boss-phase">Fase 1</span>
          </div>
          <div class="kr-hud-boss-track">
            <div class="kr-hud-boss-lag" style="width:100%"></div>
            <div class="kr-hud-boss-fill" style="width:100%"></div>
          </div>
        </div>
        <div class="kr-hud-phase-pill kr-hud-glass is-hidden phase-magenta">
          <span class="kr-hud-phase-dot is-m"></span>
          <span class="kr-hud-phase-text">MAGENTA</span>
          <span class="kr-hud-phase-dot is-c"></span>
          <span class="kr-hud-phase-key">E</span>
        </div>
        <div class="kr-hud-toast kr-hud-glass"></div>
      </div>

      <div class="kr-hud-tr">
        <div class="kr-hud-counters kr-hud-glass">
          <div class="kr-hud-stat kr-hud-stat-gem">${GEM_SVG}<span class="kr-hud-gems">0</span><span class="kr-hud-stat-sub kr-hud-gems-total">/0</span></div>
          <div class="kr-hud-sep"></div>
          <div class="kr-hud-stat kr-hud-stat-crate">${CRATE_SVG}<span class="kr-hud-crates">0</span><span class="kr-hud-stat-sub kr-hud-crates-total">/0</span></div>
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
        <div class="kr-hud-meta-row">
          <div class="kr-hud-combo">
            <span class="kr-hud-combo-label">🔥 x2 COMBO</span>
            <div class="kr-hud-combo-bar"><div class="kr-hud-combo-bar-fill"></div></div>
          </div>
          <div class="kr-hud-timer kr-hud-glass">0:00.0</div>
        </div>
      </div>

      <div class="kr-hud-bc">
        <div class="kr-hud-hint kr-hud-glass"></div>
        <div class="kr-hud-controls kr-hud-glass"></div>
      </div>
    `;

    this.levelNumEl = this.root.querySelector('.kr-hud-level-num')!;
    this.levelNameEl = this.root.querySelector('.kr-hud-level-name')!;
    this.vitalsEl = this.root.querySelector('.kr-hud-vitals')!;
    this.heartsEl = this.root.querySelector('.kr-hud-hearts')!;
    this.dashEl = this.root.querySelector('.kr-hud-dash')!;
    this.shieldEl = this.root.querySelector('.kr-hud-shield')!;
    this.deathsWrapEl = this.root.querySelector('.kr-hud-deaths')!;
    this.deathsValEl = this.root.querySelector('.kr-hud-deaths-val')!;

    this.bossWrapEl = this.root.querySelector('.kr-hud-boss')!;
    this.bossNameEl = this.root.querySelector('.kr-hud-boss-name')!;
    this.bossSubtitleEl = this.root.querySelector('.kr-hud-boss-subtitle')!;
    this.bossPhaseEl = this.root.querySelector('.kr-hud-boss-phase')!;
    this.bossFillEl = this.root.querySelector('.kr-hud-boss-fill')!;
    this.bossLagEl = this.root.querySelector('.kr-hud-boss-lag')!;

    this.phasePillEl = this.root.querySelector('.kr-hud-phase-pill')!;
    this.phaseTextEl = this.root.querySelector('.kr-hud-phase-text')!;
    this.phaseKeyEl = this.root.querySelector('.kr-hud-phase-key')!;

    this.gemStatEl = this.root.querySelector('.kr-hud-stat-gem')!;
    this.crateStatEl = this.root.querySelector('.kr-hud-stat-crate')!;
    this.gemsEl = this.root.querySelector('.kr-hud-gems')!;
    this.gemsTotalEl = this.root.querySelector('.kr-hud-gems-total')!;
    this.cratesEl = this.root.querySelector('.kr-hud-crates')!;
    this.cratesTotalEl = this.root.querySelector('.kr-hud-crates-total')!;
    this.letterEls = Array.from(this.root.querySelectorAll('.kr-hud-letter'));
    this.crystalEls = Array.from(this.root.querySelectorAll('.kr-hud-crystal'));
    this.timerEl = this.root.querySelector('.kr-hud-timer')!;

    this.comboEl = this.root.querySelector('.kr-hud-combo')!;
    this.comboLabelEl = this.root.querySelector('.kr-hud-combo-label')!;
    this.comboBarFillEl = this.root.querySelector('.kr-hud-combo-bar-fill')!;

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
    const code = state.levelCode || String(state.levelId);
    this.levelNumEl.textContent = code;
    this.levelNameEl.textContent = state.levelName;

    // Hearts + subtle damage shake
    if (this.lastMaxHp !== state.maxHp) {
      this.heartsEl.innerHTML = HEART_SVG.repeat(Math.max(1, state.maxHp));
      this.lastMaxHp = state.maxHp;
    }
    const heartSvgs = this.heartsEl.querySelectorAll('.kr-hud-heart');
    heartSvgs.forEach((el, idx) => {
      el.classList.toggle('is-empty', idx >= state.hp);
    });
    if (this.lastHp > 0 && state.hp < this.lastHp) {
      this.vitalsEl.classList.remove('is-hurt');
      void this.vitalsEl.offsetWidth;
      this.vitalsEl.classList.add('is-hurt');
    }
    this.lastHp = state.hp;

    // Foxfire Dash Ready Flame icon
    const dashReady = state.airDashReady !== false;
    this.dashEl.classList.toggle('is-ready', dashReady);
    this.dashEl.classList.toggle('is-spent', !dashReady);
    if (this.lastDashReady === false && dashReady) {
      this.dashEl.classList.remove('is-recharge');
      void this.dashEl.offsetWidth;
      this.dashEl.classList.add('is-recharge');
    }
    this.lastDashReady = dashReady;

    // Shield
    this.shieldEl.classList.toggle('is-hidden', !state.hasShield);

    // Deaths counter
    const deaths = Math.max(0, state.deaths ?? 0);
    if (this.lastDeaths !== deaths) {
      this.deathsValEl.textContent = String(deaths);
      if (this.lastDeaths >= 0 && deaths > this.lastDeaths) {
        this.deathsWrapEl.classList.remove('is-bump');
        void this.deathsWrapEl.offsetWidth;
        this.deathsWrapEl.classList.add('is-bump');
      }
      this.lastDeaths = deaths;
    }

    // Boss HP bar with subtitle + entrance animation + delayed damage lag trail
    if (state.bossHp !== undefined && state.bossMaxHp && state.bossMaxHp > 0) {
      if (!this.bossVisible) {
        this.bossVisible = true;
        this.bossWrapEl.classList.remove('is-hidden', 'is-entering');
        void this.bossWrapEl.offsetWidth;
        this.bossWrapEl.classList.add('is-entering');
      }
      const pct = Math.max(0, Math.min(100, (state.bossHp / state.bossMaxHp) * 100));
      this.bossNameEl.textContent = state.bossName || 'Jefe de Mundo';
      if (state.bossSubtitle) {
        this.bossSubtitleEl.textContent = state.bossSubtitle;
        this.bossSubtitleEl.classList.remove('is-hidden');
      } else {
        this.bossSubtitleEl.textContent = '';
        this.bossSubtitleEl.classList.add('is-hidden');
      }
      this.bossPhaseEl.textContent = `Fase ${state.bossPhase ?? 1}`;
      this.bossFillEl.style.width = `${pct}%`;

      if (pct < this.lastBossPct - 0.1) {
        if (this.bossLagTimer !== null) window.clearTimeout(this.bossLagTimer);
        this.bossLagTimer = window.setTimeout(() => {
          this.bossLagEl.style.width = `${pct}%`;
          this.bossLagTimer = null;
        }, 280);
      } else if (pct > this.lastBossPct + 0.1) {
        if (this.bossLagTimer !== null) {
          window.clearTimeout(this.bossLagTimer);
          this.bossLagTimer = null;
        }
        this.bossLagEl.style.width = `${pct}%`;
      }
      this.lastBossPct = pct;
    } else {
      this.bossVisible = false;
      this.bossWrapEl.classList.add('is-hidden');
      this.bossWrapEl.classList.remove('is-entering');
      this.lastBossPct = 100;
      this.bossLagEl.style.width = '100%';
      this.bossFillEl.style.width = '100%';
    }

    // Phase-Shift pill
    if (state.hasPhaseShift) {
      this.phasePillEl.classList.remove('is-hidden');
      const isMagenta = state.activePhase === 'magenta';
      this.phasePillEl.classList.toggle('phase-magenta', isMagenta);
      this.phasePillEl.classList.toggle('phase-cyan', !isMagenta);
      this.phaseTextEl.textContent = isMagenta ? 'MAGENTA' : 'CIAN';
      this.phaseKeyEl.textContent = state.inputMode === 'xbox' ? 'Y' : 'E';
    } else {
      this.phasePillEl.classList.add('is-hidden');
    }

    // Counters + pickup scale pop
    this.gemsEl.textContent = String(state.gems);
    this.gemsTotalEl.textContent = state.totalGems > 0 ? `/${state.totalGems}` : '';
    if (this.lastGems >= 0 && state.gems > this.lastGems) {
      this.gemStatEl.classList.remove('is-pop');
      void this.gemStatEl.offsetWidth;
      this.gemStatEl.classList.add('is-pop');
    }
    this.lastGems = state.gems;

    this.cratesEl.textContent = String(state.cratesBroken);
    this.cratesTotalEl.textContent = `/${state.totalCrates}`;
    if (this.lastCrates >= 0 && state.cratesBroken > this.lastCrates) {
      this.crateStatEl.classList.remove('is-pop');
      void this.crateStatEl.offsetWidth;
      this.crateStatEl.classList.add('is-pop');
    }
    this.lastCrates = state.cratesBroken;

    // K-I-R-A letters
    state.kiraLetters.forEach((got, i) => {
      if (this.letterEls[i]) this.letterEls[i].classList.toggle('is-got', got);
    });

    // Star Crystals
    state.starCrystals.forEach((got, i) => {
      if (this.crystalEls[i]) this.crystalEls[i].classList.toggle('is-got', got);
    });

    // Crisp tabular tenths-of-a-second timer
    this.timerEl.textContent = formatTimeTenths(state.elapsedSec);

    // Live Combo Multiplier Pill + Decay Bar + ¡FIEBRE KITSUNE!
    const fever = Boolean(state.feverActive);
    const ratio = Math.max(0, Math.min(1, state.comboTimerRatio ?? 0));
    if (fever || state.comboCount >= 2) {
      this.comboEl.classList.add('is-active');
      this.comboEl.classList.toggle('is-fever', fever);
      if (fever) {
        this.comboLabelEl.textContent =
          state.comboCount >= 2
            ? `✨ x${state.comboCount} ¡FIEBRE KITSUNE!`
            : `✨ ¡FIEBRE KITSUNE!`;
        this.comboBarFillEl.style.width = `${ratio > 0.02 ? ratio * 100 : 100}%`;
      } else {
        this.comboLabelEl.textContent = `🔥 x${state.comboCount} COMBO`;
        this.comboBarFillEl.style.width = `${ratio * 100}%`;
      }
      if (state.comboCount > this.lastCombo && !fever) {
        this.comboEl.classList.remove('is-pop');
        void this.comboEl.offsetWidth;
        this.comboEl.classList.add('is-pop');
      }
    } else {
      this.comboEl.classList.remove('is-active', 'is-fever');
      this.comboBarFillEl.style.width = '0%';
    }
    this.lastCombo = state.comboCount;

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
    if (this.bossLagTimer !== null) {
      window.clearTimeout(this.bossLagTimer);
      this.bossLagTimer = null;
    }
    this.root.remove();
  }

  private renderControlBar(mode: 'xbox' | 'keyboard', hasPhaseShift: boolean): void {
    if (mode === 'xbox') {
      this.controlsEl.innerHTML = `
        <span class="kr-hud-ctrl"><span class="kr-hud-glyph is-xbox-a">A</span>Saltar</span>
        <span class="kr-hud-ctrl"><span class="kr-hud-glyph is-xbox-x">X</span>Giro</span>
        <span class="kr-hud-ctrl"><span class="kr-hud-glyph is-xbox-b">B</span>Rodar / Dash</span>
        ${hasPhaseShift ? `<span class="kr-hud-ctrl"><span class="kr-hud-glyph is-xbox-y">Y</span>Fase</span>` : ''}
        <span class="kr-hud-ctrl kr-hud-ctrl-wall">Muro + <span class="kr-hud-glyph is-xbox-a">A</span>Salto Pared</span>
      `;
    } else {
      this.controlsEl.innerHTML = `
        <span class="kr-hud-ctrl"><span class="kr-hud-glyph is-kb">Espacio</span>Saltar</span>
        <span class="kr-hud-ctrl"><span class="kr-hud-glyph is-kb">J</span>Giro</span>
        <span class="kr-hud-ctrl"><span class="kr-hud-glyph is-kb">Shift</span>Rodar / Dash</span>
        ${hasPhaseShift ? `<span class="kr-hud-ctrl"><span class="kr-hud-glyph is-kb">E</span>Fase</span>` : ''}
        <span class="kr-hud-ctrl kr-hud-ctrl-wall">Muro + <span class="kr-hud-glyph is-kb">Espacio</span>Salto Pared</span>
      `;
    }
  }
}
