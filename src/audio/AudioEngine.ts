import type { SfxName, TrackName } from '../types';

type OscWave = OscillatorType;

interface TrackNote {
  step: number;
  midi: number;
  len: number; // in steps
  vel?: number;
}

interface DrumHit {
  step: number;
  type: 'kick' | 'snare' | 'hat' | 'open_hat' | 'tom_lo' | 'tom_hi' | 'rim' | 'shaker' | 'taiko' | 'chime';
  vel?: number;
}

interface TrackData {
  bpm: number;
  stepsPerBeat: number; // 2 = eighth notes, 4 = sixteenth notes, 3 = triplets
  totalSteps: number;
  swing?: number; // 0..0.3
  leadWave: OscWave;
  leadFilter?: number;
  leadVol: number;
  leadDecay?: number;
  bassWave: OscWave;
  bassFilter?: number;
  bassVol: number;
  chordWave: OscWave;
  chordFilter?: number;
  chordVol: number;
  arpWave?: OscWave;
  arpVol?: number;
  lead: TrackNote[];
  harmony?: TrackNote[];
  bass: TrackNote[];
  chords: Array<{ step: number; midis: number[]; len: number; vel?: number }>;
  drums: DrumHit[];
}

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function expandChords(
  prog: Array<{ step: number; midis: number[]; len: number; vel?: number }>
): Array<{ step: number; midis: number[]; len: number; vel?: number }> {
  return prog;
}

function buildTracks(): Record<TrackName, TrackData> {
  // ---- MENU: Cheerful adventure marimba/bell waltz-pop (3/4 feel, 126 BPM) ----
  // 8 bars * 6 eighth-note steps = 48 steps
  const menuChords = expandChords([
    { step: 0, midis: [65, 69, 72], len: 6, vel: 0.7 },   // F
    { step: 6, midis: [67, 71, 74], len: 6, vel: 0.7 },   // G
    { step: 12, midis: [64, 67, 71], len: 6, vel: 0.7 },  // Em
    { step: 18, midis: [69, 72, 76], len: 6, vel: 0.7 },  // Am
    { step: 24, midis: [62, 65, 69], len: 6, vel: 0.7 },  // Dm
    { step: 30, midis: [67, 71, 74], len: 6, vel: 0.7 },  // G
    { step: 36, midis: [60, 64, 67], len: 6, vel: 0.75 }, // C
    { step: 42, midis: [60, 64, 70], len: 6, vel: 0.65 }, // C7
  ]);
  const menuLead: TrackNote[] = [
    { step: 0, midi: 72, len: 2 }, { step: 2, midi: 77, len: 2 }, { step: 4, midi: 81, len: 2 },
    { step: 6, midi: 79, len: 3 }, { step: 9, midi: 74, len: 3 },
    { step: 12, midi: 76, len: 2 }, { step: 14, midi: 79, len: 2 }, { step: 16, midi: 83, len: 2 },
    { step: 18, midi: 81, len: 4 }, { step: 22, midi: 76, len: 2 },
    { step: 24, midi: 74, len: 2 }, { step: 26, midi: 77, len: 2 }, { step: 28, midi: 81, len: 2 },
    { step: 30, midi: 83, len: 2 }, { step: 32, midi: 79, len: 2 }, { step: 34, midi: 74, len: 2 },
    { step: 36, midi: 76, len: 3 }, { step: 39, midi: 79, len: 3 },
    { step: 42, midi: 84, len: 3 }, { step: 45, midi: 79, len: 2 },
  ];
  const menuHarmony: TrackNote[] = [];
  for (const c of menuChords) {
    menuHarmony.push({ step: c.step, midi: c.midis[0] + 12, len: 1, vel: 0.55 });
    menuHarmony.push({ step: c.step + 2, midi: c.midis[1] + 12, len: 1, vel: 0.45 });
    menuHarmony.push({ step: c.step + 4, midi: c.midis[2] + 12, len: 1, vel: 0.45 });
  }
  const menuBass: TrackNote[] = [
    { step: 0, midi: 41, len: 2 }, { step: 6, midi: 43, len: 2 },
    { step: 12, midi: 40, len: 2 }, { step: 18, midi: 45, len: 2 },
    { step: 24, midi: 38, len: 2 }, { step: 30, midi: 43, len: 2 },
    { step: 36, midi: 48, len: 2 }, { step: 42, midi: 48, len: 2 }, { step: 46, midi: 43, len: 1 },
  ];
  const menuDrums: DrumHit[] = [];
  for (let b = 0; b < 8; b++) {
    const s = b * 6;
    menuDrums.push({ step: s, type: 'kick', vel: 0.5 });
    menuDrums.push({ step: s + 2, type: 'shaker', vel: 0.4 });
    menuDrums.push({ step: s + 4, type: 'shaker', vel: 0.35 });
    if (b % 2 === 1) menuDrums.push({ step: s + 4, type: 'chime', vel: 0.25 });
  }

  // ---- LEVEL 1: Bright sunlit marimba & flute (Bosque Ámbar, 134 BPM, G major) ----
  // 8 bars * 8 eighth-notes = 64 steps
  const l1Chords = [
    { step: 0, midis: [67, 71, 74], len: 8, vel: 0.55 },  // G
    { step: 8, midis: [62, 66, 69], len: 8, vel: 0.55 },  // D
    { step: 16, midis: [64, 67, 71], len: 8, vel: 0.55 }, // Em
    { step: 24, midis: [60, 64, 67], len: 8, vel: 0.55 }, // C
    { step: 32, midis: [67, 71, 74], len: 8, vel: 0.55 }, // G
    { step: 40, midis: [60, 64, 67], len: 8, vel: 0.55 }, // C
    { step: 48, midis: [62, 66, 69], len: 8, vel: 0.55 }, // D
    { step: 56, midis: [62, 66, 72], len: 8, vel: 0.6 },  // D7
  ];
  const l1Lead: TrackNote[] = [
    { step: 0, midi: 79, len: 2 }, { step: 2, midi: 74, len: 1 }, { step: 3, midi: 79, len: 2 }, { step: 5, midi: 83, len: 2 }, { step: 7, midi: 81, len: 1 },
    { step: 8, midi: 78, len: 2 }, { step: 10, midi: 74, len: 2 }, { step: 12, midi: 78, len: 2 }, { step: 14, midi: 81, len: 2 },
    { step: 16, midi: 79, len: 2 }, { step: 18, midi: 76, len: 1 }, { step: 19, midi: 79, len: 2 }, { step: 21, midi: 83, len: 2 }, { step: 23, midi: 86, len: 1 },
    { step: 24, midi: 84, len: 3 }, { step: 27, midi: 79, len: 2 }, { step: 29, midi: 76, len: 2 },
    { step: 32, midi: 79, len: 2 }, { step: 34, midi: 83, len: 2 }, { step: 36, midi: 86, len: 2 }, { step: 38, midi: 83, len: 2 },
    { step: 40, midi: 84, len: 2 }, { step: 42, midi: 81, len: 1 }, { step: 43, midi: 79, len: 2 }, { step: 45, midi: 76, len: 2 },
    { step: 48, midi: 78, len: 2 }, { step: 50, midi: 81, len: 2 }, { step: 52, midi: 86, len: 2 }, { step: 54, midi: 84, len: 2 },
    { step: 56, midi: 81, len: 3 }, { step: 59, midi: 78, len: 2 }, { step: 61, midi: 74, len: 2 },
  ];
  const l1Harmony: TrackNote[] = [];
  for (const c of l1Chords) {
    for (let i = 0; i < 4; i++) {
      l1Harmony.push({ step: c.step + i * 2 + 1, midi: c.midis[i % 3], len: 1, vel: 0.45 });
    }
  }
  const l1BassRoots = [43, 38, 40, 48, 43, 48, 38, 38];
  const l1Bass: TrackNote[] = [];
  l1BassRoots.forEach((r, bar) => {
    const s = bar * 8;
    l1Bass.push({ step: s, midi: r, len: 2 });
    l1Bass.push({ step: s + 3, midi: r + 7, len: 1 });
    l1Bass.push({ step: s + 4, midi: r, len: 2 });
    l1Bass.push({ step: s + 6, midi: r + 7, len: 2 });
  });
  const l1Drums: DrumHit[] = [];
  for (let bar = 0; bar < 8; bar++) {
    const s = bar * 8;
    l1Drums.push({ step: s, type: 'kick', vel: 0.8 });
    l1Drums.push({ step: s + 2, type: 'snare', vel: 0.55 });
    l1Drums.push({ step: s + 4, type: 'kick', vel: 0.72 });
    l1Drums.push({ step: s + 5, type: 'kick', vel: 0.4 });
    l1Drums.push({ step: s + 6, type: 'snare', vel: 0.6 });
    for (let h = 0; h < 8; h++) {
      l1Drums.push({ step: s + h, type: h % 2 === 1 ? 'open_hat' : 'hat', vel: h % 2 === 1 ? 0.3 : 0.25 });
    }
  }

  // ---- LEVEL 2: Bouncy tropical DKC drums & brassy pluck (Ruinas de la Cascada, 118 BPM) ----
  const l2Chords = [
    { step: 0, midis: [62, 65, 69], len: 8, vel: 0.5 },   // Dm
    { step: 8, midis: [67, 70, 74], len: 8, vel: 0.5 },   // Gm
    { step: 16, midis: [62, 65, 69], len: 8, vel: 0.5 },  // Dm
    { step: 24, midis: [60, 64, 67], len: 8, vel: 0.5 },  // C
    { step: 32, midis: [65, 69, 72], len: 8, vel: 0.5 },  // F
    { step: 40, midis: [67, 70, 74], len: 8, vel: 0.5 },  // Gm
    { step: 48, midis: [69, 73, 76], len: 8, vel: 0.55 }, // A
    { step: 56, midis: [62, 65, 69], len: 8, vel: 0.55 }, // Dm
  ];
  const l2Lead: TrackNote[] = [
    { step: 0, midi: 69, len: 2 }, { step: 2, midi: 74, len: 2 }, { step: 5, midi: 77, len: 2 }, { step: 7, midi: 76, len: 1 },
    { step: 8, midi: 74, len: 3 }, { step: 11, midi: 70, len: 2 }, { step: 13, midi: 74, len: 2 },
    { step: 16, midi: 77, len: 2 }, { step: 18, midi: 76, len: 1 }, { step: 19, midi: 74, len: 2 }, { step: 21, midi: 72, len: 2 },
    { step: 24, midi: 72, len: 2 }, { step: 26, midi: 76, len: 2 }, { step: 28, midi: 79, len: 3 },
    { step: 32, midi: 77, len: 2 }, { step: 34, midi: 81, len: 2 }, { step: 36, midi: 77, len: 2 }, { step: 38, midi: 74, len: 2 },
    { step: 40, midi: 79, len: 3 }, { step: 43, midi: 74, len: 2 }, { step: 45, midi: 70, len: 2 },
    { step: 48, midi: 73, len: 2 }, { step: 50, midi: 76, len: 2 }, { step: 52, midi: 81, len: 2 }, { step: 54, midi: 79, len: 2 },
    { step: 56, midi: 74, len: 4 }, { step: 61, midi: 72, len: 2 },
  ];
  const l2Harmony: TrackNote[] = [];
  for (let s = 0; s < 64; s += 2) {
    const bar = Math.floor(s / 8);
    const ch = l2Chords[bar].midis;
    l2Harmony.push({ step: s + 1, midi: ch[(s / 2) % 3], len: 1, vel: 0.45 });
  }
  const l2Roots = [38, 43, 38, 36, 41, 43, 45, 38];
  const l2Bass: TrackNote[] = [];
  l2Roots.forEach((r, bar) => {
    const s = bar * 8;
    l2Bass.push({ step: s, midi: r, len: 2 });
    l2Bass.push({ step: s + 3, midi: r + 7, len: 2 });
    l2Bass.push({ step: s + 6, midi: r + 10, len: 1 });
    l2Bass.push({ step: s + 7, midi: r + 7, len: 1 });
  });
  const l2Drums: DrumHit[] = [];
  for (let bar = 0; bar < 8; bar++) {
    const s = bar * 8;
    l2Drums.push({ step: s, type: 'kick', vel: 0.85 });
    l2Drums.push({ step: s + 1, type: 'tom_lo', vel: 0.5 });
    l2Drums.push({ step: s + 2, type: 'rim', vel: 0.5 });
    l2Drums.push({ step: s + 3, type: 'tom_hi', vel: 0.6 });
    l2Drums.push({ step: s + 4, type: 'kick', vel: 0.78 });
    l2Drums.push({ step: s + 5, type: 'tom_hi', vel: 0.55 });
    l2Drums.push({ step: s + 6, type: 'rim', vel: 0.55 });
    l2Drums.push({ step: s + 7, type: 'tom_lo', vel: 0.6 });
    for (let h = 0; h < 8; h++) l2Drums.push({ step: s + h, type: 'shaker', vel: h % 2 === 0 ? 0.35 : 0.2 });
  }

  // ---- LEVEL 3: Mystical pentatonic koto/synth pads (Santuario Crepuscular, 104 BPM) ----
  const l3Chords = [
    { step: 0, midis: [57, 64, 67], len: 16, vel: 0.55 }, // Am7
    { step: 16, midis: [53, 60, 64], len: 16, vel: 0.55 }, // Fmaj7
    { step: 32, midis: [55, 62, 67], len: 16, vel: 0.55 }, // G
    { step: 48, midis: [52, 59, 64], len: 16, vel: 0.55 }, // Em
  ];
  const l3Lead: TrackNote[] = [
    { step: 0, midi: 76, len: 3 }, { step: 3, midi: 79, len: 2 }, { step: 5, midi: 81, len: 3 },
    { step: 8, midi: 84, len: 4 }, { step: 12, midi: 81, len: 2 }, { step: 14, midi: 79, len: 2 },
    { step: 16, midi: 76, len: 3 }, { step: 19, midi: 72, len: 2 }, { step: 21, midi: 74, len: 3 },
    { step: 24, midi: 76, len: 6 }, { step: 30, midi: 79, len: 2 },
    { step: 32, midi: 81, len: 3 }, { step: 35, midi: 83, len: 2 }, { step: 37, midi: 86, len: 3 },
    { step: 40, midi: 84, len: 3 }, { step: 43, midi: 81, len: 2 }, { step: 45, midi: 79, len: 3 },
    { step: 48, midi: 76, len: 4 }, { step: 52, midi: 74, len: 2 }, { step: 54, midi: 71, len: 2 },
    { step: 56, midi: 72, len: 6 }, { step: 62, midi: 76, len: 2 },
  ];
  const l3ArpPattern = [69, 72, 76, 79, 81, 79, 76, 72];
  const l3Harmony: TrackNote[] = [];
  for (let s = 0; s < 64; s += 2) {
    const shift = s >= 16 && s < 32 ? -4 : s >= 32 && s < 48 ? -2 : s >= 48 ? -5 : 0;
    l3Harmony.push({ step: s, midi: l3ArpPattern[(s / 2) % l3ArpPattern.length] + shift, len: 1, vel: 0.48 });
  }
  const l3Bass: TrackNote[] = [
    { step: 0, midi: 45, len: 8 }, { step: 8, midi: 45, len: 8 },
    { step: 16, midi: 41, len: 8 }, { step: 24, midi: 41, len: 8 },
    { step: 32, midi: 43, len: 8 }, { step: 40, midi: 43, len: 8 },
    { step: 48, midi: 40, len: 8 }, { step: 56, midi: 40, len: 8 },
  ];
  const l3Drums: DrumHit[] = [];
  for (let bar = 0; bar < 8; bar++) {
    const s = bar * 8;
    l3Drums.push({ step: s, type: 'taiko', vel: 0.72 });
    l3Drums.push({ step: s + 4, type: 'taiko', vel: 0.45 });
    l3Drums.push({ step: s + 6, type: 'rim', vel: 0.35 });
    if (bar % 2 === 0) l3Drums.push({ step: s, type: 'chime', vel: 0.35 });
  }

  // ---- LEVEL 4: Driving energetic synth-rock (Forja Volcánica, 152 BPM, E minor) ----
  const l4Roots = [40, 40, 36, 38, 40, 40, 43, 42];
  const l4Chords = l4Roots.map((r, i) => ({
    step: i * 8,
    midis: [r + 12, r + 19, r + 24],
    len: 4,
    vel: 0.6,
  }));
  const l4Lead: TrackNote[] = [
    { step: 0, midi: 76, len: 2 }, { step: 2, midi: 76, len: 1 }, { step: 3, midi: 79, len: 2 }, { step: 5, midi: 78, len: 2 }, { step: 7, midi: 74, len: 1 },
    { step: 8, midi: 76, len: 3 }, { step: 11, midi: 71, len: 2 }, { step: 13, midi: 74, len: 3 },
    { step: 16, midi: 72, len: 2 }, { step: 18, midi: 76, len: 2 }, { step: 20, midi: 79, len: 2 }, { step: 22, midi: 76, len: 2 },
    { step: 24, midi: 74, len: 2 }, { step: 26, midi: 78, len: 2 }, { step: 28, midi: 81, len: 3 },
    { step: 32, midi: 83, len: 2 }, { step: 34, midi: 81, len: 1 }, { step: 35, midi: 79, len: 2 }, { step: 37, midi: 76, len: 2 }, { step: 39, midi: 79, len: 1 },
    { step: 40, midi: 83, len: 3 }, { step: 43, midi: 86, len: 2 }, { step: 45, midi: 83, len: 3 },
    { step: 48, midi: 84, len: 2 }, { step: 50, midi: 83, len: 2 }, { step: 52, midi: 79, len: 2 }, { step: 54, midi: 76, len: 2 },
    { step: 56, midi: 78, len: 2 }, { step: 58, midi: 78, len: 1 }, { step: 59, midi: 82, len: 2 }, { step: 61, midi: 83, len: 3 },
  ];
  const l4Bass: TrackNote[] = [];
  l4Roots.forEach((r, bar) => {
    const s = bar * 8;
    for (let i = 0; i < 8; i++) {
      l4Bass.push({ step: s + i, midi: i % 2 === 0 ? r : r + 12, len: 1, vel: i % 2 === 0 ? 0.95 : 0.7 });
    }
  });
  const l4Drums: DrumHit[] = [];
  for (let bar = 0; bar < 8; bar++) {
    const s = bar * 8;
    l4Drums.push({ step: s, type: 'kick', vel: 0.95 });
    l4Drums.push({ step: s + 2, type: 'snare', vel: 0.8 });
    l4Drums.push({ step: s + 3, type: 'kick', vel: 0.7 });
    l4Drums.push({ step: s + 4, type: 'kick', vel: 0.9 });
    l4Drums.push({ step: s + 6, type: 'snare', vel: 0.85 });
    l4Drums.push({ step: s + 7, type: 'kick', vel: 0.55 });
    for (let h = 0; h < 8; h++) l4Drums.push({ step: s + h, type: h % 2 === 0 ? 'hat' : 'open_hat', vel: 0.35 });
  }

  // ---- LEVEL 5: Soaring heroic starlight arpeggios (Ciudadela Estelar, 140 BPM) ----
  const l5Chords = [
    { step: 0, midis: [59, 62, 66], len: 8, vel: 0.5 },   // Bm
    { step: 8, midis: [55, 59, 62], len: 8, vel: 0.5 },   // G
    { step: 16, midis: [62, 66, 69], len: 8, vel: 0.55 }, // D
    { step: 24, midis: [57, 61, 64], len: 8, vel: 0.5 },  // A
    { step: 32, midis: [59, 62, 66], len: 8, vel: 0.55 }, // Bm
    { step: 40, midis: [55, 59, 62], len: 8, vel: 0.55 }, // G
    { step: 48, midis: [52, 55, 59], len: 8, vel: 0.55 }, // Em
    { step: 56, midis: [54, 58, 61], len: 8, vel: 0.6 },  // F#
  ];
  const l5Lead: TrackNote[] = [
    { step: 0, midi: 78, len: 2 }, { step: 2, midi: 83, len: 2 }, { step: 4, midi: 86, len: 3 }, { step: 7, midi: 85, len: 1 },
    { step: 8, midi: 83, len: 4 }, { step: 12, midi: 79, len: 2 }, { step: 14, midi: 78, len: 2 },
    { step: 16, midi: 81, len: 2 }, { step: 18, midi: 86, len: 2 }, { step: 20, midi: 90, len: 3 }, { step: 23, midi: 88, len: 1 },
    { step: 24, midi: 85, len: 4 }, { step: 28, midi: 81, len: 4 },
    { step: 32, midi: 83, len: 2 }, { step: 34, midi: 86, len: 2 }, { step: 36, midi: 90, len: 2 }, { step: 38, midi: 91, len: 2 },
    { step: 40, midi: 90, len: 2 }, { step: 42, midi: 86, len: 2 }, { step: 44, midi: 83, len: 4 },
    { step: 48, midi: 88, len: 3 }, { step: 51, midi: 86, len: 2 }, { step: 53, midi: 83, len: 3 },
    { step: 56, midi: 85, len: 3 }, { step: 59, midi: 82, len: 2 }, { step: 61, midi: 85, len: 3 },
  ];
  const l5Harmony: TrackNote[] = [];
  for (const c of l5Chords) {
    for (let i = 0; i < 8; i++) {
      l5Harmony.push({ step: c.step + i, midi: c.midis[i % 3] + (i >= 4 ? 24 : 12), len: 1, vel: 0.42 });
    }
  }
  const l5Roots = [35, 43, 38, 45, 35, 43, 40, 42];
  const l5Bass: TrackNote[] = [];
  l5Roots.forEach((r, bar) => {
    const s = bar * 8;
    l5Bass.push({ step: s, midi: r, len: 2 });
    l5Bass.push({ step: s + 2, midi: r + 12, len: 2 });
    l5Bass.push({ step: s + 4, midi: r, len: 2 });
    l5Bass.push({ step: s + 6, midi: r + 7, len: 2 });
  });
  const l5Drums: DrumHit[] = [];
  for (let bar = 0; bar < 8; bar++) {
    const s = bar * 8;
    l5Drums.push({ step: s, type: 'kick', vel: 0.85 });
    l5Drums.push({ step: s + 2, type: 'snare', vel: 0.65 });
    l5Drums.push({ step: s + 4, type: 'kick', vel: 0.8 });
    l5Drums.push({ step: s + 6, type: 'snare', vel: 0.7 });
    for (let h = 0; h < 8; h++) l5Drums.push({ step: s + h, type: h % 2 === 1 ? 'open_hat' : 'hat', vel: 0.28 });
    if (bar % 4 === 0) l5Drums.push({ step: s, type: 'chime', vel: 0.4 });
  }

  // ---- BOSS: Intense dramatic theme (Lord Kitsunebi, 164 BPM, C harmonic minor) ----
  const bRoots = [36, 36, 32, 31, 36, 39, 32, 31];
  const bChords = bRoots.map((r, i) => ({
    step: i * 8,
    midis: [r + 12, r + (i === 3 || i === 7 ? 16 : 15), r + 19],
    len: 3,
    vel: 0.68,
  }));
  const bLead: TrackNote[] = [
    { step: 0, midi: 72, len: 2 }, { step: 2, midi: 75, len: 1 }, { step: 3, midi: 74, len: 2 }, { step: 5, midi: 72, len: 2 }, { step: 7, midi: 71, len: 1 },
    { step: 8, midi: 72, len: 2 }, { step: 10, midi: 79, len: 3 }, { step: 13, midi: 78, len: 3 },
    { step: 16, midi: 80, len: 2 }, { step: 18, midi: 79, len: 1 }, { step: 19, midi: 75, len: 2 }, { step: 21, midi: 74, len: 3 },
    { step: 24, midi: 79, len: 2 }, { step: 26, midi: 74, len: 2 }, { step: 28, midi: 71, len: 2 }, { step: 30, midi: 74, len: 2 },
    { step: 32, midi: 84, len: 2 }, { step: 34, midi: 83, len: 1 }, { step: 35, midi: 80, len: 2 }, { step: 37, midi: 79, len: 2 }, { step: 39, midi: 75, len: 1 },
    { step: 40, midi: 82, len: 2 }, { step: 42, midi: 79, len: 2 }, { step: 44, midi: 87, len: 3 },
    { step: 48, midi: 80, len: 2 }, { step: 50, midi: 84, len: 2 }, { step: 52, midi: 80, len: 2 }, { step: 54, midi: 79, len: 2 },
    { step: 56, midi: 83, len: 2 }, { step: 58, midi: 86, len: 2 }, { step: 60, midi: 83, len: 2 }, { step: 62, midi: 79, len: 2 },
  ];
  const bBass: TrackNote[] = [];
  bRoots.forEach((r, bar) => {
    const s = bar * 8;
    for (let i = 0; i < 8; i++) {
      bBass.push({ step: s + i, midi: i % 4 === 3 ? r + 12 : r, len: 1, vel: 0.9 });
    }
  });
  const bDrums: DrumHit[] = [];
  for (let bar = 0; bar < 8; bar++) {
    const s = bar * 8;
    bDrums.push({ step: s, type: 'taiko', vel: 0.95 });
    bDrums.push({ step: s, type: 'kick', vel: 0.9 });
    bDrums.push({ step: s + 1, type: 'kick', vel: 0.55 });
    bDrums.push({ step: s + 2, type: 'snare', vel: 0.85 });
    bDrums.push({ step: s + 4, type: 'kick', vel: 0.9 });
    bDrums.push({ step: s + 5, type: 'taiko', vel: 0.65 });
    bDrums.push({ step: s + 6, type: 'snare', vel: 0.9 });
    bDrums.push({ step: s + 7, type: 'tom_hi', vel: 0.6 });
    for (let h = 0; h < 8; h++) bDrums.push({ step: s + h, type: 'hat', vel: h % 2 === 0 ? 0.32 : 0.22 });
  }

  return {
    menu: {
      bpm: 126,
      stepsPerBeat: 2,
      totalSteps: 48,
      leadWave: 'triangle',
      leadFilter: 4200,
      leadVol: 0.36,
      leadDecay: 0.28,
      bassWave: 'triangle',
      bassFilter: 580,
      bassVol: 0.38,
      chordWave: 'sine',
      chordFilter: 1900,
      chordVol: 0.13,
      arpWave: 'sine',
      arpVol: 0.18,
      lead: menuLead,
      harmony: menuHarmony,
      bass: menuBass,
      chords: menuChords,
      drums: menuDrums,
    },
    level1: {
      bpm: 134,
      stepsPerBeat: 2,
      totalSteps: 64,
      swing: 0.06,
      leadWave: 'triangle',
      leadFilter: 4400,
      leadVol: 0.35,
      leadDecay: 0.22,
      bassWave: 'triangle',
      bassFilter: 720,
      bassVol: 0.4,
      chordWave: 'triangle',
      chordFilter: 2300,
      chordVol: 0.11,
      arpWave: 'sine',
      arpVol: 0.19,
      lead: l1Lead,
      harmony: l1Harmony,
      bass: l1Bass,
      chords: l1Chords,
      drums: l1Drums,
    },
    level2: {
      bpm: 118,
      stepsPerBeat: 2,
      totalSteps: 64,
      swing: 0.1,
      leadWave: 'sawtooth',
      leadFilter: 2600,
      leadVol: 0.24,
      leadDecay: 0.24,
      bassWave: 'triangle',
      bassFilter: 780,
      bassVol: 0.44,
      chordWave: 'square',
      chordFilter: 1550,
      chordVol: 0.075,
      arpWave: 'triangle',
      arpVol: 0.19,
      lead: l2Lead,
      harmony: l2Harmony,
      bass: l2Bass,
      chords: l2Chords,
      drums: l2Drums,
    },
    level3: {
      bpm: 104,
      stepsPerBeat: 2,
      totalSteps: 64,
      leadWave: 'sine',
      leadFilter: 3400,
      leadVol: 0.34,
      leadDecay: 0.44,
      bassWave: 'sine',
      bassFilter: 520,
      bassVol: 0.36,
      chordWave: 'triangle',
      chordFilter: 1200,
      chordVol: 0.14,
      arpWave: 'triangle',
      arpVol: 0.19,
      lead: l3Lead,
      harmony: l3Harmony,
      bass: l3Bass,
      chords: l3Chords,
      drums: l3Drums,
    },
    level4: {
      bpm: 152,
      stepsPerBeat: 2,
      totalSteps: 64,
      leadWave: 'sawtooth',
      leadFilter: 3400,
      leadVol: 0.24,
      leadDecay: 0.22,
      bassWave: 'sawtooth',
      bassFilter: 780,
      bassVol: 0.28,
      chordWave: 'sawtooth',
      chordFilter: 1650,
      chordVol: 0.095,
      lead: l4Lead,
      bass: l4Bass,
      chords: l4Chords,
      drums: l4Drums,
    },
    level5: {
      bpm: 140,
      stepsPerBeat: 2,
      totalSteps: 64,
      leadWave: 'square',
      leadFilter: 3400,
      leadVol: 0.22,
      leadDecay: 0.28,
      bassWave: 'sawtooth',
      bassFilter: 800,
      bassVol: 0.28,
      chordWave: 'triangle',
      chordFilter: 2100,
      chordVol: 0.13,
      arpWave: 'triangle',
      arpVol: 0.19,
      lead: l5Lead,
      harmony: l5Harmony,
      bass: l5Bass,
      chords: l5Chords,
      drums: l5Drums,
    },
    boss: {
      bpm: 164,
      stepsPerBeat: 2,
      totalSteps: 64,
      leadWave: 'sawtooth',
      leadFilter: 3600,
      leadVol: 0.28,
      leadDecay: 0.22,
      bassWave: 'sawtooth',
      bassFilter: 740,
      bassVol: 0.32,
      chordWave: 'sawtooth',
      chordFilter: 1800,
      chordVol: 0.11,
      lead: bLead,
      bass: bBass,
      chords: bChords,
      drums: bDrums,
    },
  };
}

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private musicVolume = 0.55;
  private sfxVolume = 0.8;
  private muted = false;

  private tracks: Record<TrackName, TrackData> = buildTracks();
  private currentTrack: TrackName | null = null;
  private currentStep = 0;
  private nextStepTime = 0;
  private schedulerId: number | null = null;

  private unlockHandler = (): void => {
    this.unlock();
  };

  constructor() {
    if (typeof window !== 'undefined') {
      window.addEventListener('pointerdown', this.unlockHandler, { once: true, passive: true });
      window.addEventListener('keydown', this.unlockHandler, { once: true, passive: true });
    }
  }

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -12;
      comp.knee.value = 20;
      comp.ratio.value = 3.5;
      comp.attack.value = 0.004;
      comp.release.value = 0.14;

      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.musicGain.connect(comp);
      this.sfxGain.connect(comp);
      comp.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.noiseBuffer = this.createNoiseBuffer(this.ctx);
      this.applyVolumes();
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {
        /* ignore browser autoplay rejection until next gesture */
      });
    }

    if (this.currentTrack && this.schedulerId === null) {
      this.startScheduler();
    }
  }

  public playTrack(track: TrackName): void {
    if (this.currentTrack === track && this.schedulerId !== null) return;
    this.currentTrack = track;
    this.currentStep = 0;
    if (this.ctx) {
      this.nextStepTime = this.ctx.currentTime + 0.06;
      this.startScheduler();
    }
  }

  public stopMusic(): void {
    this.currentTrack = null;
    if (this.schedulerId !== null) {
      window.clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
  }

  public setMusicVolume(v: number): void {
    this.musicVolume = Math.max(0, Math.min(1, v));
    this.applyVolumes();
  }

  public setSfxVolume(v: number): void {
    this.sfxVolume = Math.max(0, Math.min(1, v));
    this.applyVolumes();
  }

  public setMuted(m: boolean): void {
    this.muted = m;
    this.applyVolumes();
  }

  public playSfx(sfx: SfxName, pitchScale = 1): void {
    if (this.muted) return;
    if (!this.ctx || !this.sfxGain) {
      this.unlock();
    }
    const ctx = this.ctx;
    const out = this.sfxGain;
    if (!ctx || !out || ctx.state === 'suspended') return;

    const t = ctx.currentTime;
    const p = Math.max(0.4, Math.min(2.4, pitchScale || 1));

    switch (sfx) {
      case 'jump': {
        this.tone(ctx, out, 'triangle', 260 * p, 620 * p, t, 0.14, 0.28);
        this.tone(ctx, out, 'sine', 420 * p, 780 * p, t + 0.02, 0.1, 0.14);
        break;
      }
      case 'double_jump': {
        this.tone(ctx, out, 'triangle', 420 * p, 980 * p, t, 0.16, 0.28);
        this.tone(ctx, out, 'sine', 660 * p, 1280 * p, t + 0.03, 0.14, 0.16);
        this.noiseBurst(ctx, out, t, 0.08, 2600, 0.08, 'bandpass');
        break;
      }
      case 'glide': {
        this.noiseBurst(ctx, out, t, 0.14, 1500 * p, 0.07, 'bandpass');
        this.tone(ctx, out, 'sine', 520 * p, 620 * p, t, 0.11, 0.05);
        break;
      }
      case 'spin': {
        this.noiseBurst(ctx, out, t, 0.22, 1800 * p, 0.22, 'bandpass');
        this.tone(ctx, out, 'sawtooth', 320 * p, 920 * p, t, 0.12, 0.12, 2200);
        this.tone(ctx, out, 'triangle', 840 * p, 420 * p, t + 0.08, 0.14, 0.16);
        break;
      }
      case 'roll': {
        this.noiseBurst(ctx, out, t, 0.18, 900 * p, 0.18, 'lowpass');
        this.tone(ctx, out, 'sawtooth', 240 * p, 120 * p, t, 0.16, 0.14, 900);
        break;
      }
      case 'stomp': {
        this.tone(ctx, out, 'sine', 220 * p, 65, t, 0.14, 0.4);
        this.tone(ctx, out, 'square', 420 * p, 180 * p, t, 0.07, 0.12, 1200);
        this.noiseBurst(ctx, out, t, 0.07, 1100, 0.18, 'lowpass');
        break;
      }
      case 'crate_break': {
        this.noiseBurst(ctx, out, t, 0.15, 1600 * p, 0.28, 'bandpass');
        this.tone(ctx, out, 'square', 220 * p, 85 * p, t, 0.09, 0.18, 1100);
        this.tone(ctx, out, 'triangle', 380 * p, 150 * p, t + 0.025, 0.08, 0.15);
        break;
      }
      case 'crate_bounce': {
        this.tone(ctx, out, 'triangle', 260 * p, 580 * p, t, 0.13, 0.3);
        this.tone(ctx, out, 'sine', 520 * p, 740 * p, t + 0.03, 0.09, 0.14);
        break;
      }
      case 'tnt_tick': {
        this.tone(ctx, out, 'square', 980 * p, 880 * p, t, 0.055, 0.16, 2600);
        break;
      }
      case 'explosion': {
        this.noiseBurst(ctx, out, t, 0.55, 650, 0.48, 'lowpass');
        this.noiseBurst(ctx, out, t, 0.25, 1800, 0.22, 'bandpass');
        this.tone(ctx, out, 'sawtooth', 140 * p, 32, t, 0.42, 0.35, 380);
        this.tone(ctx, out, 'sine', 110 * p, 28, t, 0.48, 0.4);
        break;
      }
      case 'gem': {
        const f = 980 * p;
        this.tone(ctx, out, 'sine', f, f * 1.02, t, 0.12, 0.22);
        this.tone(ctx, out, 'triangle', f * 1.5, f * 1.52, t + 0.05, 0.16, 0.18);
        break;
      }
      case 'kira_letter': {
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((n, i) => {
          this.tone(ctx, out, 'triangle', n * p, n * p, t + i * 0.055, 0.28, 0.24);
          this.tone(ctx, out, 'sine', n * 2 * p, n * 2 * p, t + i * 0.055, 0.18, 0.09);
        });
        break;
      }
      case 'star_crystal': {
        const notes = [587.33, 739.99, 880, 1174.66, 1479.98];
        notes.forEach((n, i) => {
          this.tone(ctx, out, 'triangle', n * p, n * p, t + i * 0.06, 0.42, 0.22);
          this.tone(ctx, out, 'sine', n * 1.5 * p, n * 1.5 * p, t + i * 0.06 + 0.02, 0.25, 0.09);
        });
        break;
      }
      case 'barrel_blast': {
        this.noiseBurst(ctx, out, t, 0.32, 950, 0.38, 'lowpass');
        this.tone(ctx, out, 'sawtooth', 190 * p, 52, t, 0.26, 0.32, 900);
        this.tone(ctx, out, 'triangle', 480 * p, 1220 * p, t + 0.03, 0.22, 0.22);
        break;
      }
      case 'phase_shift': {
        this.tone(ctx, out, 'sine', 360 * p, 1120 * p, t, 0.15, 0.22);
        this.tone(ctx, out, 'triangle', 980 * p, 440 * p, t + 0.02, 0.16, 0.16);
        this.noiseBurst(ctx, out, t, 0.12, 3200, 0.09, 'highpass');
        break;
      }
      case 'checkpoint': {
        const notes = [523.25, 659.25, 783.99, 987.77];
        notes.forEach((n, i) => {
          this.tone(ctx, out, 'sine', n * p, n * p, t + i * 0.07, 0.36, 0.22);
        });
        break;
      }
      case 'shield': {
        this.tone(ctx, out, 'sine', 440 * p, 880 * p, t, 0.22, 0.2);
        this.tone(ctx, out, 'triangle', 660 * p, 1320 * p, t + 0.05, 0.28, 0.16);
        break;
      }
      case 'hurt': {
        this.tone(ctx, out, 'sawtooth', 260 * p, 95 * p, t, 0.22, 0.26, 1200);
        this.tone(ctx, out, 'square', 180 * p, 70 * p, t + 0.06, 0.18, 0.18, 800);
        this.noiseBurst(ctx, out, t, 0.12, 900, 0.16, 'lowpass');
        break;
      }
      case 'victory': {
        const melody = [
          { f: 523.25, dt: 0, d: 0.14 },
          { f: 659.25, dt: 0.12, d: 0.14 },
          { f: 783.99, dt: 0.24, d: 0.14 },
          { f: 1046.5, dt: 0.38, d: 0.5 },
          { f: 783.99, dt: 0.38, d: 0.5 },
          { f: 659.25, dt: 0.38, d: 0.5 },
        ];
        melody.forEach((m) => {
          this.tone(ctx, out, 'triangle', m.f * p, m.f * p, t + m.dt, m.d, 0.2);
        });
        break;
      }
      case 'boss_hit': {
        this.noiseBurst(ctx, out, t, 0.24, 1000, 0.32, 'bandpass');
        this.tone(ctx, out, 'sawtooth', 180 * p, 48, t, 0.32, 0.35, 900);
        this.tone(ctx, out, 'square', 520 * p, 220 * p, t + 0.02, 0.14, 0.16, 1500);
        break;
      }
      case 'ground_pound': {
        this.noiseBurst(ctx, out, t, 0.24, 520, 0.4, 'lowpass');
        this.tone(ctx, out, 'sine', 160 * p, 34, t, 0.28, 0.45);
        this.tone(ctx, out, 'triangle', 320 * p, 90, t, 0.14, 0.2);
        break;
      }
      case 'wall_jump': {
        // Crisp rising percussive pop for snappy 2.5D wall-jump chains
        this.tone(ctx, out, 'triangle', 340 * p, 840 * p, t, 0.1, 0.28);
        this.tone(ctx, out, 'sine', 560 * p, 1180 * p, t + 0.018, 0.09, 0.18);
        this.noiseBurst(ctx, out, t, 0.055, 2200 * p, 0.14, 'bandpass');
        break;
      }
      case 'ui_select': {
        this.tone(ctx, out, 'triangle', 740 * p, 980 * p, t, 0.065, 0.16);
        break;
      }
    }
  }

  public dispose(): void {
    this.stopMusic();
    if (typeof window !== 'undefined') {
      window.removeEventListener('pointerdown', this.unlockHandler);
      window.removeEventListener('keydown', this.unlockHandler);
    }
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }

  private applyVolumes(): void {
    if (!this.masterGain || !this.musicGain || !this.sfxGain || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 1, now, 0.02);
    this.musicGain.gain.setTargetAtTime(this.musicVolume * 0.56, now, 0.03);
    this.sfxGain.gain.setTargetAtTime(this.sfxVolume * 0.88, now, 0.02);
  }

  private startScheduler(): void {
    if (this.schedulerId !== null) {
      window.clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
    if (!this.ctx || !this.currentTrack) return;
    this.nextStepTime = Math.max(this.nextStepTime, this.ctx.currentTime + 0.04);

    this.schedulerId = window.setInterval(() => {
      if (!this.ctx || !this.currentTrack || !this.musicGain) return;
      if (this.ctx.state !== 'running') return;
      const track = this.tracks[this.currentTrack];
      const stepDur = 60 / track.bpm / track.stepsPerBeat;
      const scheduleAhead = 0.14;

      if (this.nextStepTime < this.ctx.currentTime - 0.1) {
        this.nextStepTime = this.ctx.currentTime + 0.02;
      }

      while (this.nextStepTime < this.ctx.currentTime + scheduleAhead) {
        const swingOffset =
          track.swing && this.currentStep % 2 === 1 ? stepDur * track.swing : 0;
        this.scheduleStep(track, this.currentStep, this.nextStepTime + swingOffset, stepDur);
        this.nextStepTime += stepDur;
        this.currentStep = (this.currentStep + 1) % track.totalSteps;
      }
    }, 25);
  }

  private scheduleStep(track: TrackData, step: number, time: number, stepDur: number): void {
    const ctx = this.ctx!;
    const out = this.musicGain!;

    // Lead melody
    for (const n of track.lead) {
      if (n.step === step) {
        const dur = Math.max(0.08, n.len * stepDur * 0.92);
        this.musicVoice(
          ctx,
          out,
          track.leadWave,
          midiToFreq(n.midi),
          time,
          dur,
          track.leadVol * (n.vel ?? 1),
          track.leadFilter ?? 2600,
          track.leadDecay ?? dur
        );
      }
    }

    // Harmony / marimba / koto / arp
    if (track.harmony && track.arpWave && track.arpVol) {
      for (const n of track.harmony) {
        if (n.step === step) {
          const dur = Math.max(0.07, n.len * stepDur * 0.85);
          this.musicVoice(
            ctx,
            out,
            track.arpWave,
            midiToFreq(n.midi),
            time,
            dur,
            track.arpVol * (n.vel ?? 1),
            2800,
            dur
          );
        }
      }
    }

    // Bass
    for (const n of track.bass) {
      if (n.step === step) {
        const dur = Math.max(0.08, n.len * stepDur * 0.88);
        this.musicVoice(
          ctx,
          out,
          track.bassWave,
          midiToFreq(n.midi),
          time,
          dur,
          track.bassVol * (n.vel ?? 1),
          track.bassFilter ?? 600,
          dur
        );
      }
    }

    // Chords (warm pad / stab)
    for (const c of track.chords) {
      if (c.step === step) {
        const dur = Math.max(0.12, c.len * stepDur * 0.95);
        const perNoteVol = (track.chordVol * (c.vel ?? 1)) / Math.max(1, c.midis.length * 0.65);
        for (const midi of c.midis) {
          this.musicVoice(
            ctx,
            out,
            track.chordWave,
            midiToFreq(midi),
            time,
            dur,
            perNoteVol,
            track.chordFilter ?? 1500,
            dur
          );
        }
      }
    }

    // Drums
    for (const d of track.drums) {
      if (d.step === step) {
        this.playDrum(ctx, out, d.type, time, d.vel ?? 0.6);
      }
    }
  }

  private musicVoice(
    ctx: AudioContext,
    out: AudioNode,
    wave: OscWave,
    freq: number,
    time: number,
    dur: number,
    vol: number,
    filterHz: number,
    decay: number
  ): void {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = wave;
    osc.frequency.setValueAtTime(freq, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterHz, time);
    filter.Q.value = 0.8;

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.01);
    const releaseStart = time + Math.min(dur, decay);
    gain.gain.exponentialRampToValueAtTime(0.0001, Math.max(time + 0.04, releaseStart + 0.04));

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(out);

    osc.start(time);
    osc.stop(Math.max(time + 0.05, releaseStart + 0.06));
  }

  private playDrum(ctx: AudioContext, out: AudioNode, type: DrumHit['type'], time: number, vel: number): void {
    switch (type) {
      case 'kick': {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(165, time);
        osc.frequency.exponentialRampToValueAtTime(42, time + 0.1);
        g.gain.setValueAtTime(0.54 * vel, time);
        g.gain.exponentialRampToValueAtTime(0.001, time + 0.16);
        osc.connect(g);
        g.connect(out);
        osc.start(time);
        osc.stop(time + 0.17);
        // Subtle beater click for crisp punch
        this.noiseBurst(ctx, out, time, 0.018, 2800, 0.09 * vel, 'bandpass');
        break;
      }
      case 'taiko': {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(118, time);
        osc.frequency.exponentialRampToValueAtTime(48, time + 0.24);
        g.gain.setValueAtTime(0.56 * vel, time);
        g.gain.exponentialRampToValueAtTime(0.001, time + 0.29);
        osc.connect(g);
        g.connect(out);
        osc.start(time);
        osc.stop(time + 0.31);
        this.noiseBurst(ctx, out, time, 0.09, 720, 0.15 * vel, 'lowpass');
        break;
      }
      case 'snare': {
        this.noiseBurst(ctx, out, time, 0.125, 2200, 0.32 * vel, 'bandpass');
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(210, time);
        osc.frequency.exponentialRampToValueAtTime(98, time + 0.075);
        g.gain.setValueAtTime(0.24 * vel, time);
        g.gain.exponentialRampToValueAtTime(0.001, time + 0.09);
        osc.connect(g);
        g.connect(out);
        osc.start(time);
        osc.stop(time + 0.1);
        break;
      }
      case 'hat': {
        this.noiseBurst(ctx, out, time, 0.04, 8200, 0.14 * vel, 'highpass');
        break;
      }
      case 'open_hat': {
        this.noiseBurst(ctx, out, time, 0.13, 7200, 0.13 * vel, 'highpass');
        break;
      }
      case 'shaker': {
        this.noiseBurst(ctx, out, time, 0.05, 5800, 0.14 * vel, 'bandpass');
        break;
      }
      case 'rim': {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(860, time);
        osc.frequency.exponentialRampToValueAtTime(420, time + 0.03);
        g.gain.setValueAtTime(0.12 * vel, time);
        g.gain.exponentialRampToValueAtTime(0.001, time + 0.04);
        osc.connect(g);
        g.connect(out);
        osc.start(time);
        osc.stop(time + 0.05);
        break;
      }
      case 'tom_lo': {
        this.tone(ctx, out, 'sine', 160, 92, time, 0.15, 0.28 * vel);
        break;
      }
      case 'tom_hi': {
        this.tone(ctx, out, 'sine', 240, 145, time, 0.12, 0.24 * vel);
        break;
      }
      case 'chime': {
        this.tone(ctx, out, 'sine', 1760, 1760, time, 0.5, 0.14 * vel);
        this.tone(ctx, out, 'sine', 2637, 2637, time + 0.02, 0.35, 0.08 * vel);
        break;
      }
    }
  }

  private tone(
    ctx: AudioContext,
    out: AudioNode,
    wave: OscWave,
    startFreq: number,
    endFreq: number,
    time: number,
    dur: number,
    vol: number,
    filterHz?: number
  ): void {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(Math.max(20, startFreq), time);
    if (Math.abs(endFreq - startFreq) > 0.5) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), time + dur);
    }

    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, time + Math.max(0.03, dur));

    if (filterHz) {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(filterHz, time);
      osc.connect(f);
      f.connect(g);
    } else {
      osc.connect(g);
    }
    g.connect(out);
    osc.start(time);
    osc.stop(time + Math.max(0.04, dur) + 0.02);
  }

  private noiseBurst(
    ctx: AudioContext,
    out: AudioNode,
    time: number,
    dur: number,
    freq: number,
    vol: number,
    type: BiquadFilterType
  ): void {
    if (!this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(freq, time);
    filter.Q.value = type === 'bandpass' ? 1.4 : 0.7;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, time + Math.max(0.02, dur));

    src.connect(filter);
    filter.connect(g);
    g.connect(out);

    src.start(time);
    src.stop(time + Math.max(0.03, dur) + 0.02);
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = ctx.sampleRate * 1.0;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }
}
