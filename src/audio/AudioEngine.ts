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

interface ChordEvent {
  step: number;
  midis: number[];
  len: number;
  vel?: number;
}

interface TrackData {
  bpm: number;
  stepsPerBeat: number; // 2 = eighth notes, 4 = sixteenth notes
  totalSteps: number;
  swing?: number; // 0..0.3
  leadWave: OscWave;
  leadFilter?: number;
  leadVol: number;
  leadDecay?: number;
  leadSend?: number;
  bassWave: OscWave;
  bassFilter?: number;
  bassVol: number;
  chordWave: OscWave;
  chordFilter?: number;
  chordVol: number;
  chordSend?: number;
  arpWave?: OscWave;
  arpVol?: number;
  arpSend?: number;
  lead: TrackNote[];
  harmony?: TrackNote[];
  bass: TrackNote[];
  chords: ChordEvent[];
  drums: DrumHit[];
}

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function shiftNotes(notes: TrackNote[], stepOffset: number, midiOffset = 0, velScale = 1): TrackNote[] {
  return notes.map((n) => ({
    step: n.step + stepOffset,
    midi: n.midi + midiOffset,
    len: n.len,
    vel: (n.vel ?? 1) * velScale,
  }));
}

function shiftChords(chords: ChordEvent[], stepOffset: number, midiOffset = 0): ChordEvent[] {
  return chords.map((c) => ({
    step: c.step + stepOffset,
    midis: c.midis.map((m) => m + midiOffset),
    len: c.len,
    vel: c.vel,
  }));
}

function shiftDrums(drums: DrumHit[], stepOffset: number): DrumHit[] {
  return drums.map((d) => ({
    step: d.step + stepOffset,
    type: d.type,
    vel: d.vel,
  }));
}

function buildTracks(): Record<TrackName, TrackData> {
  // ---- MENU: Cheerful adventure marimba/bell waltz-pop (3/4 feel, 126 BPM) ----
  // 16 bars (A + B sections) * 6 eighth-note steps = 96 steps
  const menuChordsA: ChordEvent[] = [
    { step: 0, midis: [65, 69, 72], len: 6, vel: 0.7 },   // F
    { step: 6, midis: [67, 71, 74], len: 6, vel: 0.7 },   // G
    { step: 12, midis: [64, 67, 71], len: 6, vel: 0.7 },  // Em
    { step: 18, midis: [69, 72, 76], len: 6, vel: 0.7 },  // Am
    { step: 24, midis: [62, 65, 69], len: 6, vel: 0.7 },  // Dm
    { step: 30, midis: [67, 71, 74], len: 6, vel: 0.7 },  // G
    { step: 36, midis: [60, 64, 67], len: 6, vel: 0.75 }, // C
    { step: 42, midis: [60, 64, 70], len: 6, vel: 0.65 }, // C7
  ];
  const menuChordsB: ChordEvent[] = [
    { step: 48, midis: [65, 69, 72, 76], len: 6, vel: 0.72 }, // Fmaj7
    { step: 54, midis: [67, 71, 74], len: 6, vel: 0.72 },     // G
    { step: 60, midis: [64, 67, 71, 74], len: 6, vel: 0.72 }, // Em7
    { step: 66, midis: [69, 72, 76], len: 6, vel: 0.72 },     // Am
    { step: 72, midis: [62, 65, 69, 72], len: 6, vel: 0.74 }, // Dm7
    { step: 78, midis: [65, 69, 72], len: 6, vel: 0.72 },     // F
    { step: 84, midis: [67, 71, 74], len: 6, vel: 0.78 },     // G
    { step: 90, midis: [67, 72, 76], len: 6, vel: 0.72 },     // C/G
  ];
  const menuChords = [...menuChordsA, ...menuChordsB];
  const menuLeadA: TrackNote[] = [
    { step: 0, midi: 72, len: 2 }, { step: 2, midi: 77, len: 2 }, { step: 4, midi: 81, len: 2 },
    { step: 6, midi: 79, len: 3 }, { step: 9, midi: 74, len: 3 },
    { step: 12, midi: 76, len: 2 }, { step: 14, midi: 79, len: 2 }, { step: 16, midi: 83, len: 2 },
    { step: 18, midi: 81, len: 4 }, { step: 22, midi: 76, len: 2 },
    { step: 24, midi: 74, len: 2 }, { step: 26, midi: 77, len: 2 }, { step: 28, midi: 81, len: 2 },
    { step: 30, midi: 83, len: 2 }, { step: 32, midi: 79, len: 2 }, { step: 34, midi: 74, len: 2 },
    { step: 36, midi: 76, len: 3 }, { step: 39, midi: 79, len: 3 },
    { step: 42, midi: 84, len: 3 }, { step: 45, midi: 79, len: 2 },
  ];
  const menuLeadB: TrackNote[] = [
    { step: 48, midi: 84, len: 2 }, { step: 50, midi: 81, len: 1 }, { step: 51, midi: 77, len: 3 },
    { step: 54, midi: 83, len: 2 }, { step: 56, midi: 79, len: 2 }, { step: 58, midi: 74, len: 2 },
    { step: 60, midi: 83, len: 2 }, { step: 62, midi: 84, len: 1 }, { step: 63, midi: 83, len: 3 },
    { step: 66, midi: 81, len: 3 }, { step: 69, midi: 76, len: 3 },
    { step: 72, midi: 86, len: 2 }, { step: 74, midi: 84, len: 2 }, { step: 76, midi: 81, len: 2 },
    { step: 78, midi: 81, len: 2 }, { step: 80, midi: 77, len: 2 }, { step: 82, midi: 72, len: 2 },
    { step: 84, midi: 79, len: 3 }, { step: 87, midi: 83, len: 3 },
    { step: 90, midi: 84, len: 4 }, { step: 94, midi: 79, len: 2 },
  ];
  const menuHarmony: TrackNote[] = [];
  for (const c of menuChords) {
    menuHarmony.push({ step: c.step, midi: c.midis[0] + 12, len: 1, vel: 0.55 });
    menuHarmony.push({ step: c.step + 2, midi: c.midis[1] + 12, len: 1, vel: 0.45 });
    menuHarmony.push({ step: c.step + 4, midi: c.midis[2] + 12, len: 1, vel: 0.48 });
    if (c.step >= 48) {
      menuHarmony.push({ step: c.step + 3, midi: c.midis[0] + 24, len: 1, vel: 0.32 });
    }
  }
  const menuBassA: TrackNote[] = [
    { step: 0, midi: 41, len: 2 }, { step: 6, midi: 43, len: 2 },
    { step: 12, midi: 40, len: 2 }, { step: 18, midi: 45, len: 2 },
    { step: 24, midi: 38, len: 2 }, { step: 30, midi: 43, len: 2 },
    { step: 36, midi: 48, len: 2 }, { step: 42, midi: 48, len: 2 }, { step: 46, midi: 43, len: 1 },
  ];
  const menuBassB: TrackNote[] = [
    { step: 48, midi: 41, len: 2 }, { step: 52, midi: 48, len: 1 },
    { step: 54, midi: 43, len: 2 }, { step: 58, midi: 50, len: 1 },
    { step: 60, midi: 40, len: 2 }, { step: 64, midi: 47, len: 1 },
    { step: 66, midi: 45, len: 2 }, { step: 70, midi: 52, len: 1 },
    { step: 72, midi: 38, len: 2 }, { step: 78, midi: 41, len: 2 },
    { step: 84, midi: 43, len: 2 }, { step: 90, midi: 48, len: 3 }, { step: 94, midi: 43, len: 1 },
  ];
  const menuDrums: DrumHit[] = [];
  for (let b = 0; b < 16; b++) {
    const s = b * 6;
    menuDrums.push({ step: s, type: 'kick', vel: b >= 8 ? 0.56 : 0.48 });
    menuDrums.push({ step: s + 2, type: 'shaker', vel: 0.4 });
    menuDrums.push({ step: s + 4, type: 'shaker', vel: 0.36 });
    if (b >= 8) menuDrums.push({ step: s + 3, type: 'rim', vel: 0.25 });
    if (b % 2 === 1) menuDrums.push({ step: s + 4, type: 'chime', vel: b >= 8 ? 0.32 : 0.24 });
    if (b === 15) {
      menuDrums.push({ step: s + 3, type: 'tom_hi', vel: 0.34 });
      menuDrums.push({ step: s + 5, type: 'tom_lo', vel: 0.36 });
    }
  }

  // ---- LEVEL 1: Bright sunlit marimba & flute (Bosque Ámbar, 134 BPM, G major) ----
  // 16 bars (A + B catchy soaring variation) * 8 eighth-notes = 128 steps
  const l1ChordsA: ChordEvent[] = [
    { step: 0, midis: [67, 71, 74], len: 8, vel: 0.55 },  // G
    { step: 8, midis: [62, 66, 69], len: 8, vel: 0.55 },  // D
    { step: 16, midis: [64, 67, 71], len: 8, vel: 0.55 }, // Em
    { step: 24, midis: [60, 64, 67], len: 8, vel: 0.55 }, // C
    { step: 32, midis: [67, 71, 74], len: 8, vel: 0.55 }, // G
    { step: 40, midis: [60, 64, 67], len: 8, vel: 0.55 }, // C
    { step: 48, midis: [62, 66, 69], len: 8, vel: 0.55 }, // D
    { step: 56, midis: [62, 66, 72], len: 8, vel: 0.6 },  // D7
  ];
  const l1ChordsB: ChordEvent[] = [
    { step: 64, midis: [60, 64, 67, 71], len: 8, vel: 0.58 }, // Cmaj7
    { step: 72, midis: [62, 66, 69], len: 8, vel: 0.58 },     // D
    { step: 80, midis: [67, 71, 74], len: 8, vel: 0.58 },     // G
    { step: 88, midis: [64, 67, 71], len: 8, vel: 0.58 },     // Em
    { step: 96, midis: [60, 64, 67], len: 8, vel: 0.6 },      // C
    { step: 104, midis: [67, 71, 74], len: 8, vel: 0.58 },    // G
    { step: 112, midis: [69, 72, 76], len: 8, vel: 0.6 },     // Am
    { step: 120, midis: [62, 66, 69, 72], len: 8, vel: 0.64 },// D7
  ];
  const l1Chords = [...l1ChordsA, ...l1ChordsB];
  const l1LeadA: TrackNote[] = [
    { step: 0, midi: 79, len: 2 }, { step: 2, midi: 74, len: 1 }, { step: 3, midi: 79, len: 2 }, { step: 5, midi: 83, len: 2 }, { step: 7, midi: 81, len: 1 },
    { step: 8, midi: 78, len: 2 }, { step: 10, midi: 74, len: 2 }, { step: 12, midi: 78, len: 2 }, { step: 14, midi: 81, len: 2 },
    { step: 16, midi: 79, len: 2 }, { step: 18, midi: 76, len: 1 }, { step: 19, midi: 79, len: 2 }, { step: 21, midi: 83, len: 2 }, { step: 23, midi: 86, len: 1 },
    { step: 24, midi: 84, len: 3 }, { step: 27, midi: 79, len: 2 }, { step: 29, midi: 76, len: 2 },
    { step: 32, midi: 79, len: 2 }, { step: 34, midi: 83, len: 2 }, { step: 36, midi: 86, len: 2 }, { step: 38, midi: 83, len: 2 },
    { step: 40, midi: 84, len: 2 }, { step: 42, midi: 81, len: 1 }, { step: 43, midi: 79, len: 2 }, { step: 45, midi: 76, len: 2 },
    { step: 48, midi: 78, len: 2 }, { step: 50, midi: 81, len: 2 }, { step: 52, midi: 86, len: 2 }, { step: 54, midi: 84, len: 2 },
    { step: 56, midi: 81, len: 3 }, { step: 59, midi: 78, len: 2 }, { step: 61, midi: 74, len: 2 },
  ];
  const l1LeadB: TrackNote[] = [
    { step: 64, midi: 84, len: 2 }, { step: 66, midi: 83, len: 1 }, { step: 67, midi: 79, len: 2 }, { step: 69, midi: 84, len: 3 },
    { step: 72, midi: 86, len: 2 }, { step: 74, midi: 81, len: 2 }, { step: 76, midi: 86, len: 2 }, { step: 78, midi: 88, len: 2 },
    { step: 80, midi: 91, len: 3 }, { step: 83, midi: 86, len: 2 }, { step: 85, midi: 83, len: 2 }, { step: 87, midi: 81, len: 1 },
    { step: 88, midi: 79, len: 2 }, { step: 90, midi: 83, len: 2 }, { step: 92, midi: 88, len: 4 },
    { step: 96, midi: 84, len: 2 }, { step: 98, midi: 86, len: 1 }, { step: 99, midi: 88, len: 2 }, { step: 101, midi: 84, len: 2 },
    { step: 104, midi: 83, len: 2 }, { step: 106, midi: 79, len: 2 }, { step: 108, midi: 86, len: 3 },
    { step: 112, midi: 88, len: 2 }, { step: 114, midi: 84, len: 2 }, { step: 116, midi: 81, len: 2 }, { step: 118, midi: 79, len: 2 },
    { step: 120, midi: 81, len: 2 }, { step: 122, midi: 83, len: 1 }, { step: 123, midi: 81, len: 2 }, { step: 125, midi: 78, len: 2 },
  ];
  const l1Harmony: TrackNote[] = [];
  for (const c of l1Chords) {
    for (let i = 0; i < 4; i++) {
      l1Harmony.push({ step: c.step + i * 2 + 1, midi: c.midis[i % 3], len: 1, vel: 0.45 });
    }
    if (c.step >= 64) {
      // Extra playful marimba high sparkle on B-section
      l1Harmony.push({ step: c.step + 2, midi: c.midis[2] + 12, len: 1, vel: 0.36 });
      l1Harmony.push({ step: c.step + 6, midi: c.midis[0] + 12, len: 1, vel: 0.36 });
    }
  }
  const l1BassRoots = [43, 38, 40, 48, 43, 48, 38, 38, 48, 38, 43, 40, 48, 43, 45, 38];
  const l1Bass: TrackNote[] = [];
  l1BassRoots.forEach((r, bar) => {
    const s = bar * 8;
    l1Bass.push({ step: s, midi: r, len: 2 });
    l1Bass.push({ step: s + 3, midi: r + 7, len: 1 });
    l1Bass.push({ step: s + 4, midi: r, len: 2 });
    l1Bass.push({ step: s + 6, midi: r + (bar >= 8 ? 12 : 7), len: 2 });
  });
  const l1Drums: DrumHit[] = [];
  for (let bar = 0; bar < 16; bar++) {
    const s = bar * 8;
    l1Drums.push({ step: s, type: 'kick', vel: 0.82 });
    l1Drums.push({ step: s + 2, type: 'snare', vel: 0.56 });
    l1Drums.push({ step: s + 4, type: 'kick', vel: 0.74 });
    l1Drums.push({ step: s + 5, type: 'kick', vel: 0.42 });
    l1Drums.push({ step: s + 6, type: 'snare', vel: 0.62 });
    for (let h = 0; h < 8; h++) {
      l1Drums.push({ step: s + h, type: h % 2 === 1 ? 'open_hat' : 'hat', vel: h % 2 === 1 ? 0.31 : 0.25 });
    }
    if (bar === 7 || bar === 15) {
      l1Drums.push({ step: s + 5, type: 'tom_hi', vel: 0.52 });
      l1Drums.push({ step: s + 6, type: 'tom_lo', vel: 0.56 });
      l1Drums.push({ step: s + 7, type: 'chime', vel: 0.32 });
    }
  }

  // ---- LEVEL 2: Bouncy tropical DKC drums & brassy pluck (Ruinas de la Cascada, 118 BPM) ----
  const l2ChordsA: ChordEvent[] = [
    { step: 0, midis: [62, 65, 69], len: 8, vel: 0.5 },   // Dm
    { step: 8, midis: [67, 70, 74], len: 8, vel: 0.5 },   // Gm
    { step: 16, midis: [62, 65, 69], len: 8, vel: 0.5 },  // Dm
    { step: 24, midis: [60, 64, 67], len: 8, vel: 0.5 },  // C
    { step: 32, midis: [65, 69, 72], len: 8, vel: 0.5 },  // F
    { step: 40, midis: [67, 70, 74], len: 8, vel: 0.5 },  // Gm
    { step: 48, midis: [69, 73, 76], len: 8, vel: 0.55 }, // A
    { step: 56, midis: [62, 65, 69], len: 8, vel: 0.55 }, // Dm
  ];
  const l2ChordsB: ChordEvent[] = [
    { step: 64, midis: [58, 62, 65], len: 8, vel: 0.54 }, // Bb
    { step: 72, midis: [60, 64, 67], len: 8, vel: 0.54 }, // C
    { step: 80, midis: [62, 65, 69], len: 8, vel: 0.56 }, // Dm
    { step: 88, midis: [65, 69, 72], len: 8, vel: 0.56 }, // F
    { step: 96, midis: [67, 70, 74], len: 8, vel: 0.58 }, // Gm
    { step: 104, midis: [65, 69, 72], len: 8, vel: 0.56 },// F
    { step: 112, midis: [69, 73, 76], len: 8, vel: 0.6 }, // A
    { step: 120, midis: [69, 73, 79], len: 8, vel: 0.62 },// A7
  ];
  const l2Chords = [...l2ChordsA, ...l2ChordsB];
  const l2LeadA: TrackNote[] = [
    { step: 0, midi: 69, len: 2 }, { step: 2, midi: 74, len: 2 }, { step: 5, midi: 77, len: 2 }, { step: 7, midi: 76, len: 1 },
    { step: 8, midi: 74, len: 3 }, { step: 11, midi: 70, len: 2 }, { step: 13, midi: 74, len: 2 },
    { step: 16, midi: 77, len: 2 }, { step: 18, midi: 76, len: 1 }, { step: 19, midi: 74, len: 2 }, { step: 21, midi: 72, len: 2 },
    { step: 24, midi: 72, len: 2 }, { step: 26, midi: 76, len: 2 }, { step: 28, midi: 79, len: 3 },
    { step: 32, midi: 77, len: 2 }, { step: 34, midi: 81, len: 2 }, { step: 36, midi: 77, len: 2 }, { step: 38, midi: 74, len: 2 },
    { step: 40, midi: 79, len: 3 }, { step: 43, midi: 74, len: 2 }, { step: 45, midi: 70, len: 2 },
    { step: 48, midi: 73, len: 2 }, { step: 50, midi: 76, len: 2 }, { step: 52, midi: 81, len: 2 }, { step: 54, midi: 79, len: 2 },
    { step: 56, midi: 74, len: 4 }, { step: 61, midi: 72, len: 2 },
  ];
  const l2LeadB: TrackNote[] = [
    { step: 64, midi: 82, len: 2 }, { step: 66, midi: 77, len: 2 }, { step: 68, midi: 74, len: 2 }, { step: 70, midi: 77, len: 2 },
    { step: 72, midi: 79, len: 2 }, { step: 74, midi: 76, len: 1 }, { step: 75, midi: 72, len: 2 }, { step: 77, midi: 76, len: 3 },
    { step: 80, midi: 81, len: 3 }, { step: 83, midi: 77, len: 2 }, { step: 85, midi: 74, len: 2 }, { step: 87, midi: 76, len: 1 },
    { step: 88, midi: 77, len: 2 }, { step: 90, midi: 81, len: 2 }, { step: 92, midi: 84, len: 4 },
    { step: 96, midi: 82, len: 2 }, { step: 98, midi: 79, len: 2 }, { step: 100, midi: 74, len: 2 }, { step: 102, midi: 79, len: 2 },
    { step: 104, midi: 81, len: 3 }, { step: 107, midi: 77, len: 2 }, { step: 109, midi: 74, len: 2 },
    { step: 112, midi: 81, len: 2 }, { step: 114, midi: 85, len: 2 }, { step: 116, midi: 81, len: 2 }, { step: 118, midi: 76, len: 2 },
    { step: 120, midi: 79, len: 3 }, { step: 123, midi: 76, len: 2 }, { step: 125, midi: 73, len: 2 },
  ];
  const l2Harmony: TrackNote[] = [];
  for (let s = 0; s < 128; s += 2) {
    const bar = Math.floor(s / 8);
    const ch = l2Chords[bar].midis;
    l2Harmony.push({ step: s + 1, midi: ch[(s / 2) % 3] + (bar >= 8 ? 12 : 0), len: 1, vel: bar >= 8 ? 0.48 : 0.42 });
  }
  const l2Roots = [38, 43, 38, 36, 41, 43, 45, 38, 34, 36, 38, 41, 43, 41, 45, 45];
  const l2Bass: TrackNote[] = [];
  l2Roots.forEach((r, bar) => {
    const s = bar * 8;
    l2Bass.push({ step: s, midi: r, len: 2 });
    l2Bass.push({ step: s + 3, midi: r + 7, len: 2 });
    l2Bass.push({ step: s + 6, midi: r + 10, len: 1 });
    l2Bass.push({ step: s + 7, midi: r + 7, len: 1 });
  });
  const l2Drums: DrumHit[] = [];
  for (let bar = 0; bar < 16; bar++) {
    const s = bar * 8;
    l2Drums.push({ step: s, type: 'kick', vel: 0.85 });
    l2Drums.push({ step: s + 1, type: 'tom_lo', vel: 0.5 });
    l2Drums.push({ step: s + 2, type: 'rim', vel: 0.5 });
    l2Drums.push({ step: s + 3, type: 'tom_hi', vel: 0.62 });
    l2Drums.push({ step: s + 4, type: 'kick', vel: 0.78 });
    l2Drums.push({ step: s + 5, type: 'tom_hi', vel: 0.55 });
    l2Drums.push({ step: s + 6, type: 'rim', vel: 0.55 });
    l2Drums.push({ step: s + 7, type: 'tom_lo', vel: 0.62 });
    for (let h = 0; h < 8; h++) l2Drums.push({ step: s + h, type: 'shaker', vel: h % 2 === 0 ? 0.36 : 0.22 });
    if (bar === 7 || bar === 15) {
      l2Drums.push({ step: s + 6, type: 'chime', vel: 0.3 });
    }
  }

  // ---- LEVEL 3: Mystical pentatonic koto/synth pads (Santuario Crepuscular, 104 BPM) ----
  const l3ChordsA: ChordEvent[] = [
    { step: 0, midis: [57, 64, 67], len: 16, vel: 0.55 }, // Am7
    { step: 16, midis: [53, 60, 64], len: 16, vel: 0.55 }, // Fmaj7
    { step: 32, midis: [55, 62, 67], len: 16, vel: 0.55 }, // G
    { step: 48, midis: [52, 59, 64], len: 16, vel: 0.55 }, // Em
  ];
  const l3ChordsB: ChordEvent[] = [
    { step: 64, midis: [62, 65, 69, 72], len: 16, vel: 0.58 }, // Dm7
    { step: 80, midis: [57, 60, 64, 67], len: 16, vel: 0.58 }, // Am7
    { step: 96, midis: [53, 57, 60, 64], len: 16, vel: 0.6 },  // Fmaj7
    { step: 112, midis: [52, 56, 59, 64], len: 16, vel: 0.6 }, // E
  ];
  const l3Chords = [...l3ChordsA, ...l3ChordsB];
  const l3LeadA: TrackNote[] = [
    { step: 0, midi: 76, len: 3 }, { step: 3, midi: 79, len: 2 }, { step: 5, midi: 81, len: 3 },
    { step: 8, midi: 84, len: 4 }, { step: 12, midi: 81, len: 2 }, { step: 14, midi: 79, len: 2 },
    { step: 16, midi: 76, len: 3 }, { step: 19, midi: 72, len: 2 }, { step: 21, midi: 74, len: 3 },
    { step: 24, midi: 76, len: 6 }, { step: 30, midi: 79, len: 2 },
    { step: 32, midi: 81, len: 3 }, { step: 35, midi: 83, len: 2 }, { step: 37, midi: 86, len: 3 },
    { step: 40, midi: 84, len: 3 }, { step: 43, midi: 81, len: 2 }, { step: 45, midi: 79, len: 3 },
    { step: 48, midi: 76, len: 4 }, { step: 52, midi: 74, len: 2 }, { step: 54, midi: 71, len: 2 },
    { step: 56, midi: 72, len: 6 }, { step: 62, midi: 76, len: 2 },
  ];
  const l3LeadB: TrackNote[] = [
    { step: 64, midi: 81, len: 4 }, { step: 68, midi: 84, len: 2 }, { step: 70, midi: 86, len: 2 },
    { step: 72, midi: 89, len: 4 }, { step: 76, midi: 86, len: 2 }, { step: 78, midi: 84, len: 2 },
    { step: 80, midi: 88, len: 4 }, { step: 84, midi: 84, len: 2 }, { step: 86, midi: 81, len: 2 },
    { step: 88, midi: 79, len: 4 }, { step: 92, midi: 81, len: 4 },
    { step: 96, midi: 84, len: 3 }, { step: 99, midi: 81, len: 2 }, { step: 101, midi: 79, len: 3 },
    { step: 104, midi: 76, len: 4 }, { step: 108, midi: 79, len: 4 },
    { step: 112, midi: 80, len: 3 }, { step: 115, midi: 83, len: 2 }, { step: 117, midi: 88, len: 3 },
    { step: 120, midi: 83, len: 4 }, { step: 124, midi: 80, len: 4 },
  ];
  const l3ArpPattern = [69, 72, 76, 79, 81, 79, 76, 72];
  const l3Harmony: TrackNote[] = [];
  for (let s = 0; s < 128; s += 2) {
    const seg = Math.floor(s / 16);
    const shifts = [0, -4, -2, -5, -7, 0, -4, -5];
    l3Harmony.push({ step: s, midi: l3ArpPattern[(s / 2) % l3ArpPattern.length] + shifts[seg], len: 1, vel: seg >= 4 ? 0.52 : 0.45 });
  }
  const l3Bass: TrackNote[] = [
    { step: 0, midi: 45, len: 8 }, { step: 8, midi: 45, len: 8 },
    { step: 16, midi: 41, len: 8 }, { step: 24, midi: 41, len: 8 },
    { step: 32, midi: 43, len: 8 }, { step: 40, midi: 43, len: 8 },
    { step: 48, midi: 40, len: 8 }, { step: 56, midi: 40, len: 8 },
    { step: 64, midi: 38, len: 8 }, { step: 72, midi: 45, len: 8 },
    { step: 80, midi: 45, len: 8 }, { step: 88, midi: 43, len: 8 },
    { step: 96, midi: 41, len: 8 }, { step: 104, midi: 41, len: 8 },
    { step: 112, midi: 40, len: 8 }, { step: 120, midi: 40, len: 8 },
  ];
  const l3Drums: DrumHit[] = [];
  for (let bar = 0; bar < 16; bar++) {
    const s = bar * 8;
    l3Drums.push({ step: s, type: 'taiko', vel: bar >= 8 ? 0.78 : 0.7 });
    l3Drums.push({ step: s + 4, type: 'taiko', vel: 0.48 });
    l3Drums.push({ step: s + 6, type: 'rim', vel: 0.36 });
    if (bar >= 8) l3Drums.push({ step: s + 2, type: 'shaker', vel: 0.25 });
    if (bar % 2 === 0) l3Drums.push({ step: s, type: 'chime', vel: bar >= 8 ? 0.42 : 0.34 });
  }

  // ---- LEVEL 4: Driving energetic synth-rock (Forja Volcánica, 152 BPM, E minor) ----
  const l4Roots = [40, 40, 36, 38, 40, 40, 43, 42, 36, 36, 38, 38, 40, 40, 43, 42];
  const l4Chords: ChordEvent[] = l4Roots.map((r, i) => ({
    step: i * 8,
    midis: [r + 12, r + 19, r + 24],
    len: 4,
    vel: 0.6,
  }));
  const l4LeadA: TrackNote[] = [
    { step: 0, midi: 76, len: 2 }, { step: 2, midi: 76, len: 1 }, { step: 3, midi: 79, len: 2 }, { step: 5, midi: 78, len: 2 }, { step: 7, midi: 74, len: 1 },
    { step: 8, midi: 76, len: 3 }, { step: 11, midi: 71, len: 2 }, { step: 13, midi: 74, len: 3 },
    { step: 16, midi: 72, len: 2 }, { step: 18, midi: 76, len: 2 }, { step: 20, midi: 79, len: 2 }, { step: 22, midi: 76, len: 2 },
    { step: 24, midi: 74, len: 2 }, { step: 26, midi: 78, len: 2 }, { step: 28, midi: 81, len: 3 },
    { step: 32, midi: 83, len: 2 }, { step: 34, midi: 81, len: 1 }, { step: 35, midi: 79, len: 2 }, { step: 37, midi: 76, len: 2 }, { step: 39, midi: 79, len: 1 },
    { step: 40, midi: 83, len: 3 }, { step: 43, midi: 86, len: 2 }, { step: 45, midi: 83, len: 3 },
    { step: 48, midi: 84, len: 2 }, { step: 50, midi: 83, len: 2 }, { step: 52, midi: 79, len: 2 }, { step: 54, midi: 76, len: 2 },
    { step: 56, midi: 78, len: 2 }, { step: 58, midi: 78, len: 1 }, { step: 59, midi: 82, len: 2 }, { step: 61, midi: 83, len: 3 },
  ];
  const l4LeadB: TrackNote[] = [
    ...shiftNotes(l4LeadA.slice(0, 14), 64, 5, 1.05),
    { step: 96, midi: 88, len: 2 }, { step: 98, midi: 86, len: 1 }, { step: 99, midi: 83, len: 2 }, { step: 101, midi: 79, len: 2 }, { step: 103, midi: 83, len: 1 },
    { step: 104, midi: 88, len: 3 }, { step: 107, midi: 91, len: 2 }, { step: 109, midi: 88, len: 3 },
    { step: 112, midi: 86, len: 2 }, { step: 114, midi: 83, len: 2 }, { step: 116, midi: 79, len: 2 }, { step: 118, midi: 83, len: 2 },
    { step: 120, midi: 82, len: 2 }, { step: 122, midi: 82, len: 1 }, { step: 123, midi: 86, len: 2 }, { step: 125, midi: 83, len: 3 },
  ];
  const l4Harmony: TrackNote[] = [];
  l4Roots.forEach((r, bar) => {
    const s = bar * 8;
    for (let i = 0; i < 8; i++) {
      l4Harmony.push({ step: s + i, midi: r + 24 + [0, 7, 12, 7][i % 4], len: 1, vel: bar >= 8 ? 0.38 : 0.24 });
    }
  });
  const l4Bass: TrackNote[] = [];
  l4Roots.forEach((r, bar) => {
    const s = bar * 8;
    for (let i = 0; i < 8; i++) {
      l4Bass.push({ step: s + i, midi: i % 2 === 0 ? r : r + 12, len: 1, vel: i % 2 === 0 ? 0.95 : 0.72 });
    }
  });
  const l4Drums: DrumHit[] = [];
  for (let bar = 0; bar < 16; bar++) {
    const s = bar * 8;
    l4Drums.push({ step: s, type: 'kick', vel: 0.95 });
    l4Drums.push({ step: s + 2, type: 'snare', vel: 0.8 });
    l4Drums.push({ step: s + 3, type: 'kick', vel: 0.72 });
    l4Drums.push({ step: s + 4, type: 'kick', vel: 0.9 });
    l4Drums.push({ step: s + 6, type: 'snare', vel: 0.86 });
    l4Drums.push({ step: s + 7, type: 'kick', vel: 0.58 });
    for (let h = 0; h < 8; h++) l4Drums.push({ step: s + h, type: h % 2 === 0 ? 'hat' : 'open_hat', vel: 0.35 });
    if (bar === 7 || bar === 15) {
      l4Drums.push({ step: s + 4, type: 'tom_hi', vel: 0.68 });
      l4Drums.push({ step: s + 5, type: 'tom_hi', vel: 0.64 });
      l4Drums.push({ step: s + 6, type: 'tom_lo', vel: 0.74 });
      l4Drums.push({ step: s + 7, type: 'taiko', vel: 0.78 });
    }
  }

  // ---- LEVEL 5: Soaring heroic starlight arpeggios (Ciudadela Estelar, 140 BPM) ----
  const l5ChordsA: ChordEvent[] = [
    { step: 0, midis: [59, 62, 66], len: 8, vel: 0.5 },   // Bm
    { step: 8, midis: [55, 59, 62], len: 8, vel: 0.5 },   // G
    { step: 16, midis: [62, 66, 69], len: 8, vel: 0.55 }, // D
    { step: 24, midis: [57, 61, 64], len: 8, vel: 0.5 },  // A
    { step: 32, midis: [59, 62, 66], len: 8, vel: 0.55 }, // Bm
    { step: 40, midis: [55, 59, 62], len: 8, vel: 0.55 }, // G
    { step: 48, midis: [52, 55, 59], len: 8, vel: 0.55 }, // Em
    { step: 56, midis: [54, 58, 61], len: 8, vel: 0.6 },  // F#
  ];
  const l5Chords = [...l5ChordsA, ...shiftChords(l5ChordsA, 64, 0)];
  const l5LeadA: TrackNote[] = [
    { step: 0, midi: 78, len: 2 }, { step: 2, midi: 83, len: 2 }, { step: 4, midi: 86, len: 3 }, { step: 7, midi: 85, len: 1 },
    { step: 8, midi: 83, len: 4 }, { step: 12, midi: 79, len: 2 }, { step: 14, midi: 78, len: 2 },
    { step: 16, midi: 81, len: 2 }, { step: 18, midi: 86, len: 2 }, { step: 20, midi: 90, len: 3 }, { step: 23, midi: 88, len: 1 },
    { step: 24, midi: 85, len: 4 }, { step: 28, midi: 81, len: 4 },
    { step: 32, midi: 83, len: 2 }, { step: 34, midi: 86, len: 2 }, { step: 36, midi: 90, len: 2 }, { step: 38, midi: 91, len: 2 },
    { step: 40, midi: 90, len: 2 }, { step: 42, midi: 86, len: 2 }, { step: 44, midi: 83, len: 4 },
    { step: 48, midi: 88, len: 3 }, { step: 51, midi: 86, len: 2 }, { step: 53, midi: 83, len: 3 },
    { step: 56, midi: 85, len: 3 }, { step: 59, midi: 82, len: 2 }, { step: 61, midi: 85, len: 3 },
  ];
  const l5LeadB: TrackNote[] = [
    { step: 64, midi: 90, len: 2 }, { step: 66, midi: 86, len: 2 }, { step: 68, midi: 83, len: 2 }, { step: 70, midi: 86, len: 2 },
    { step: 72, midi: 91, len: 3 }, { step: 75, midi: 88, len: 2 }, { step: 77, midi: 86, len: 3 },
    { step: 80, midi: 93, len: 2 }, { step: 82, midi: 90, len: 2 }, { step: 84, midi: 86, len: 2 }, { step: 86, midi: 90, len: 2 },
    { step: 88, midi: 93, len: 4 }, { step: 92, midi: 88, len: 4 },
    { step: 96, midi: 95, len: 2 }, { step: 98, midi: 93, len: 2 }, { step: 100, midi: 90, len: 2 }, { step: 102, midi: 86, len: 2 },
    { step: 104, midi: 91, len: 3 }, { step: 107, midi: 86, len: 2 }, { step: 109, midi: 83, len: 3 },
    { step: 112, midi: 88, len: 2 }, { step: 114, midi: 91, len: 2 }, { step: 116, midi: 95, len: 4 },
    { step: 120, midi: 94, len: 3 }, { step: 123, midi: 90, len: 2 }, { step: 125, midi: 85, len: 3 },
  ];
  const l5Harmony: TrackNote[] = [];
  for (const c of l5Chords) {
    for (let i = 0; i < 8; i++) {
      l5Harmony.push({ step: c.step + i, midi: c.midis[i % 3] + (i >= 4 ? 24 : 12), len: 1, vel: c.step >= 64 ? 0.46 : 0.4 });
    }
  }
  const l5Roots = [35, 43, 38, 45, 35, 43, 40, 42];
  const l5Bass: TrackNote[] = [];
  [...l5Roots, ...l5Roots].forEach((r, bar) => {
    const s = bar * 8;
    l5Bass.push({ step: s, midi: r, len: 2 });
    l5Bass.push({ step: s + 2, midi: r + 12, len: 2 });
    l5Bass.push({ step: s + 4, midi: r, len: 2 });
    l5Bass.push({ step: s + 6, midi: r + 7, len: 2 });
  });
  const l5DrumsA: DrumHit[] = [];
  for (let bar = 0; bar < 8; bar++) {
    const s = bar * 8;
    l5DrumsA.push({ step: s, type: 'kick', vel: 0.85 });
    l5DrumsA.push({ step: s + 2, type: 'snare', vel: 0.65 });
    l5DrumsA.push({ step: s + 4, type: 'kick', vel: 0.8 });
    l5DrumsA.push({ step: s + 6, type: 'snare', vel: 0.7 });
    for (let h = 0; h < 8; h++) l5DrumsA.push({ step: s + h, type: h % 2 === 1 ? 'open_hat' : 'hat', vel: 0.28 });
    if (bar % 4 === 0) l5DrumsA.push({ step: s, type: 'chime', vel: 0.4 });
  }
  const l5Drums = [...l5DrumsA, ...shiftDrums(l5DrumsA, 64), { step: 125, type: 'tom_hi' as const, vel: 0.55 }, { step: 126, type: 'tom_lo' as const, vel: 0.62 }, { step: 127, type: 'chime' as const, vel: 0.45 }];

  // ---- BOSS: Intense dramatic theme (Lord Kitsunebi, 164 BPM, C harmonic minor) ----
  const bRoots = [36, 36, 32, 31, 36, 39, 32, 31, 36, 34, 32, 31, 36, 39, 41, 31];
  const bChords: ChordEvent[] = bRoots.map((r, i) => ({
    step: i * 8,
    midis: [r + 12, r + (i % 4 === 3 || i === 15 ? 16 : 15), r + 19],
    len: 3,
    vel: 0.68,
  }));
  const bLeadA: TrackNote[] = [
    { step: 0, midi: 72, len: 2 }, { step: 2, midi: 75, len: 1 }, { step: 3, midi: 74, len: 2 }, { step: 5, midi: 72, len: 2 }, { step: 7, midi: 71, len: 1 },
    { step: 8, midi: 72, len: 2 }, { step: 10, midi: 79, len: 3 }, { step: 13, midi: 78, len: 3 },
    { step: 16, midi: 80, len: 2 }, { step: 18, midi: 79, len: 1 }, { step: 19, midi: 75, len: 2 }, { step: 21, midi: 74, len: 3 },
    { step: 24, midi: 79, len: 2 }, { step: 26, midi: 74, len: 2 }, { step: 28, midi: 71, len: 2 }, { step: 30, midi: 74, len: 2 },
    { step: 32, midi: 84, len: 2 }, { step: 34, midi: 83, len: 1 }, { step: 35, midi: 80, len: 2 }, { step: 37, midi: 79, len: 2 }, { step: 39, midi: 75, len: 1 },
    { step: 40, midi: 82, len: 2 }, { step: 42, midi: 79, len: 2 }, { step: 44, midi: 87, len: 3 },
    { step: 48, midi: 80, len: 2 }, { step: 50, midi: 84, len: 2 }, { step: 52, midi: 80, len: 2 }, { step: 54, midi: 79, len: 2 },
    { step: 56, midi: 83, len: 2 }, { step: 58, midi: 86, len: 2 }, { step: 60, midi: 83, len: 2 }, { step: 62, midi: 79, len: 2 },
  ];
  const bLeadB: TrackNote[] = [
    { step: 64, midi: 84, len: 2 }, { step: 66, midi: 87, len: 1 }, { step: 67, midi: 86, len: 2 }, { step: 69, midi: 84, len: 2 }, { step: 71, midi: 83, len: 1 },
    { step: 72, midi: 82, len: 2 }, { step: 74, midi: 86, len: 2 }, { step: 76, midi: 82, len: 2 }, { step: 78, midi: 79, len: 2 },
    { step: 80, midi: 80, len: 2 }, { step: 82, midi: 84, len: 2 }, { step: 84, midi: 87, len: 2 }, { step: 86, midi: 84, len: 2 },
    { step: 88, midi: 83, len: 2 }, { step: 90, midi: 79, len: 2 }, { step: 92, midi: 74, len: 2 }, { step: 94, midi: 79, len: 2 },
    { step: 96, midi: 84, len: 2 }, { step: 98, midi: 83, len: 1 }, { step: 99, midi: 84, len: 2 }, { step: 101, midi: 87, len: 3 },
    { step: 104, midi: 87, len: 2 }, { step: 106, midi: 86, len: 2 }, { step: 108, midi: 82, len: 2 }, { step: 110, midi: 79, len: 2 },
    { step: 112, midi: 89, len: 2 }, { step: 114, midi: 84, len: 2 }, { step: 116, midi: 80, len: 2 }, { step: 118, midi: 84, len: 2 },
    { step: 120, midi: 86, len: 2 }, { step: 122, midi: 83, len: 2 }, { step: 124, midi: 79, len: 2 }, { step: 126, midi: 74, len: 2 },
  ];
  const bHarmony: TrackNote[] = [];
  bRoots.forEach((r, bar) => {
    const s = bar * 8;
    const triad = [r + 24, r + 27, r + 31, r + 36];
    for (let i = 0; i < 8; i++) {
      bHarmony.push({ step: s + i, midi: triad[i % 4], len: 1, vel: bar >= 8 ? 0.34 : 0.22 });
    }
  });
  const bBass: TrackNote[] = [];
  bRoots.forEach((r, bar) => {
    const s = bar * 8;
    for (let i = 0; i < 8; i++) {
      bBass.push({ step: s + i, midi: i % 4 === 3 ? r + 12 : r, len: 1, vel: 0.9 });
    }
  });
  const bDrums: DrumHit[] = [];
  for (let bar = 0; bar < 16; bar++) {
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
    if (bar === 7 || bar === 15) {
      bDrums.push({ step: s + 6, type: 'tom_lo', vel: 0.78 });
      bDrums.push({ step: s + 7, type: 'chime', vel: 0.36 });
    }
  }

  return {
    menu: {
      bpm: 126,
      stepsPerBeat: 2,
      totalSteps: 96,
      leadWave: 'triangle',
      leadFilter: 4400,
      leadVol: 0.34,
      leadDecay: 0.3,
      leadSend: 0.38,
      bassWave: 'triangle',
      bassFilter: 580,
      bassVol: 0.38,
      chordWave: 'sine',
      chordFilter: 2100,
      chordVol: 0.13,
      chordSend: 0.52,
      arpWave: 'sine',
      arpVol: 0.17,
      arpSend: 0.45,
      lead: [...menuLeadA, ...menuLeadB],
      harmony: menuHarmony,
      bass: [...menuBassA, ...menuBassB],
      chords: menuChords,
      drums: menuDrums,
    },
    level1: {
      bpm: 134,
      stepsPerBeat: 2,
      totalSteps: 128,
      swing: 0.06,
      leadWave: 'triangle',
      leadFilter: 4500,
      leadVol: 0.34,
      leadDecay: 0.24,
      leadSend: 0.34,
      bassWave: 'triangle',
      bassFilter: 720,
      bassVol: 0.4,
      chordWave: 'triangle',
      chordFilter: 2300,
      chordVol: 0.11,
      chordSend: 0.46,
      arpWave: 'sine',
      arpVol: 0.18,
      arpSend: 0.4,
      lead: [...l1LeadA, ...l1LeadB],
      harmony: l1Harmony,
      bass: l1Bass,
      chords: l1Chords,
      drums: l1Drums,
    },
    level2: {
      bpm: 118,
      stepsPerBeat: 2,
      totalSteps: 128,
      swing: 0.1,
      leadWave: 'sawtooth',
      leadFilter: 2650,
      leadVol: 0.23,
      leadDecay: 0.25,
      leadSend: 0.32,
      bassWave: 'triangle',
      bassFilter: 780,
      bassVol: 0.44,
      chordWave: 'square',
      chordFilter: 1550,
      chordVol: 0.072,
      chordSend: 0.42,
      arpWave: 'triangle',
      arpVol: 0.18,
      arpSend: 0.38,
      lead: [...l2LeadA, ...l2LeadB],
      harmony: l2Harmony,
      bass: l2Bass,
      chords: l2Chords,
      drums: l2Drums,
    },
    level3: {
      bpm: 104,
      stepsPerBeat: 2,
      totalSteps: 128,
      leadWave: 'sine',
      leadFilter: 3500,
      leadVol: 0.33,
      leadDecay: 0.46,
      leadSend: 0.52,
      bassWave: 'sine',
      bassFilter: 520,
      bassVol: 0.36,
      chordWave: 'triangle',
      chordFilter: 1300,
      chordVol: 0.14,
      chordSend: 0.62,
      arpWave: 'triangle',
      arpVol: 0.18,
      arpSend: 0.54,
      lead: [...l3LeadA, ...l3LeadB],
      harmony: l3Harmony,
      bass: l3Bass,
      chords: l3Chords,
      drums: l3Drums,
    },
    level4: {
      bpm: 152,
      stepsPerBeat: 2,
      totalSteps: 128,
      leadWave: 'sawtooth',
      leadFilter: 3500,
      leadVol: 0.23,
      leadDecay: 0.23,
      leadSend: 0.28,
      bassWave: 'sawtooth',
      bassFilter: 780,
      bassVol: 0.28,
      chordWave: 'sawtooth',
      chordFilter: 1700,
      chordVol: 0.09,
      chordSend: 0.38,
      arpWave: 'square',
      arpVol: 0.09,
      arpSend: 0.42,
      lead: [...l4LeadA, ...l4LeadB],
      harmony: l4Harmony,
      bass: l4Bass,
      chords: l4Chords,
      drums: l4Drums,
    },
    level5: {
      bpm: 140,
      stepsPerBeat: 2,
      totalSteps: 128,
      leadWave: 'square',
      leadFilter: 3500,
      leadVol: 0.21,
      leadDecay: 0.29,
      leadSend: 0.42,
      bassWave: 'sawtooth',
      bassFilter: 800,
      bassVol: 0.28,
      chordWave: 'triangle',
      chordFilter: 2200,
      chordVol: 0.125,
      chordSend: 0.56,
      arpWave: 'triangle',
      arpVol: 0.18,
      arpSend: 0.52,
      lead: [...l5LeadA, ...l5LeadB],
      harmony: l5Harmony,
      bass: l5Bass,
      chords: l5Chords,
      drums: l5Drums,
    },
    boss: {
      bpm: 164,
      stepsPerBeat: 2,
      totalSteps: 128,
      leadWave: 'sawtooth',
      leadFilter: 3700,
      leadVol: 0.27,
      leadDecay: 0.22,
      leadSend: 0.32,
      bassWave: 'sawtooth',
      bassFilter: 740,
      bassVol: 0.32,
      chordWave: 'sawtooth',
      chordFilter: 1850,
      chordVol: 0.105,
      chordSend: 0.4,
      arpWave: 'sawtooth',
      arpVol: 0.085,
      arpSend: 0.44,
      lead: [...bLeadA, ...bLeadB],
      harmony: bHarmony,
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
  private fxSendGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private musicVolume = 0.55;
  private sfxVolume = 0.8;
  private muted = false;

  private currentIntensity = 1.0;
  private targetIntensity = 1.0;

  private tracks: Record<TrackName, TrackData> = buildTracks();
  private currentTrack: TrackName | null = null;
  private currentStep = 0;
  private nextStepTime = 0;
  private schedulerId: number | null = null;
  private hasUserGesture = false;

  private unlockHandler = (): void => {
    this.hasUserGesture = true;
    this.unlock();
    if (this.ctx && this.ctx.state === 'running' && typeof window !== 'undefined') {
      window.removeEventListener('pointerdown', this.unlockHandler, { capture: true });
      window.removeEventListener('keydown', this.unlockHandler, { capture: true });
    }
  };

  constructor() {
    if (typeof window !== 'undefined') {
      window.addEventListener('pointerdown', this.unlockHandler, { capture: true, passive: true });
      window.addEventListener('keydown', this.unlockHandler, { capture: true, passive: true });
    }
  }

  public unlock(): void {
    const userActivated =
      this.hasUserGesture ||
      (typeof navigator !== 'undefined' &&
        Boolean((navigator as Navigator & { userActivation?: { hasBeenActive?: boolean } }).userActivation?.hasBeenActive));
    if (!userActivated) return;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -12;
      comp.knee.value = 18;
      comp.ratio.value = 3.5;
      comp.attack.value = 0.004;
      comp.release.value = 0.14;

      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.fxSendGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      // Build warm stereo slapback feedback delay + subtle room reverb bus
      this.setupStudioSendBus(this.ctx, this.fxSendGain, this.musicGain);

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

  private setupStudioSendBus(ctx: AudioContext, sendIn: GainNode, musicOut: GainNode): void {
    // Tone-shape the send bus so echoes stay lush, warm, and never muddy the low end
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 260;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2600;

    sendIn.connect(hp);
    hp.connect(lp);

    // Stereo slapback cross-feedback delay (classic lush synth width)
    const delayL = ctx.createDelay(0.6);
    const delayR = ctx.createDelay(0.6);
    delayL.delayTime.value = 0.185;
    delayR.delayTime.value = 0.275;

    const fbLR = ctx.createGain();
    const fbRL = ctx.createGain();
    fbLR.gain.value = 0.28;
    fbRL.gain.value = 0.22;

    const merger = ctx.createChannelMerger(2);
    const delayWet = ctx.createGain();
    delayWet.gain.value = 0.28;

    lp.connect(delayL);
    lp.connect(delayR);
    delayL.connect(fbLR);
    fbLR.connect(delayR);
    delayR.connect(fbRL);
    fbRL.connect(delayL);

    delayL.connect(merger, 0, 0);
    delayR.connect(merger, 0, 1);
    merger.connect(delayWet);
    delayWet.connect(musicOut);

    // Subtle warm room reverb impulse via ConvolverNode (fallback safe)
    try {
      const convolver = ctx.createConvolver();
      convolver.buffer = this.createRoomImpulse(ctx, 0.95, 2.8);
      const revWet = ctx.createGain();
      revWet.gain.value = 0.24;
      lp.connect(convolver);
      convolver.connect(revWet);
      revWet.connect(musicOut);
    } catch {
      /* fallback cleanly to stereo delay bus only */
    }
  }

  private createRoomImpulse(ctx: AudioContext, durationSec: number, decay: number): AudioBuffer {
    const length = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let lpState = 0;
      for (let i = 0; i < length; i++) {
        const t = i / length;
        const env = Math.pow(1 - t, decay);
        const white = Math.random() * 2 - 1;
        // One-pole lowpass for warm velvety studio decay
        lpState = lpState * 0.62 + white * 0.38;
        data[i] = lpState * env * 0.55;
      }
    }
    return buffer;
  }

  public playTrack(track: TrackName): void {
    if (this.currentTrack === track && this.schedulerId !== null) return;
    this.currentTrack = track;
    this.currentStep = 0;
    this.targetIntensity = 1.0;
    this.currentIntensity = 1.0;
    if (this.ctx) {
      this.nextStepTime = this.ctx.currentTime + 0.06;
      this.startScheduler();
    }
  }

  public setIntensity(scale: number): void {
    this.targetIntensity = Math.max(1.0, Math.min(1.15, Number.isFinite(scale) ? scale : 1.0));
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
      if (this.hasUserGesture) this.unlock();
      else return;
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
      case 'air_dash': {
        // Blazing Foxfire whoosh + peach-fire crackle + bright harmonic glint
        this.noiseBurst(ctx, out, t, 0.24, 2100 * p, 0.26, 'bandpass');
        this.noiseBurst(ctx, out, t + 0.03, 0.16, 4200 * p, 0.12, 'highpass');
        this.tone(ctx, out, 'sawtooth', 280 * p, 1180 * p, t, 0.16, 0.16, 2600);
        this.tone(ctx, out, 'triangle', 560 * p, 1480 * p, t + 0.015, 0.18, 0.22);
        this.tone(ctx, out, 'sine', 1020 * p, 1980 * p, t + 0.04, 0.14, 0.12);
        break;
      }
      case 'skid': {
        // Crisp braking scuff on ground
        this.noiseBurst(ctx, out, t, 0.12, 1450 * p, 0.19, 'bandpass');
        this.tone(ctx, out, 'triangle', 460 * p, 210 * p, t, 0.09, 0.12);
        break;
      }
      case 'fever': {
        // Jubilant golden Kitsune Fever activation cascade
        this.tone(ctx, out, 'sine', 130, 48, t, 0.25, 0.32);
        const arp = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
        arp.forEach((n, i) => {
          this.tone(ctx, out, 'triangle', n * p, n * 1.01 * p, t + i * 0.042, 0.34, 0.2);
          this.tone(ctx, out, 'sine', n * 1.5 * p, n * 1.5 * p, t + i * 0.042 + 0.02, 0.24, 0.08);
        });
        this.noiseBurst(ctx, out, t + 0.06, 0.32, 5200, 0.12, 'highpass');
        break;
      }
      case 'boss_roar': {
        // Ominous resonant boss entrance roar + taiko slam
        this.noiseBurst(ctx, out, t, 0.68, 520, 0.38, 'lowpass');
        this.noiseBurst(ctx, out, t + 0.05, 0.52, 1250, 0.22, 'bandpass');
        this.tone(ctx, out, 'sawtooth', 142 * p, 52 * p, t, 0.62, 0.34, 480);
        this.tone(ctx, out, 'sawtooth', 212 * p, 72 * p, t + 0.02, 0.56, 0.24, 720);
        this.tone(ctx, out, 'sine', 110, 36, t, 0.48, 0.42);
        break;
      }
      case 'boss_ko': {
        // Massive cinematic KO explosion + triumphant sparkle tail
        this.noiseBurst(ctx, out, t, 0.78, 620, 0.52, 'lowpass');
        this.noiseBurst(ctx, out, t + 0.08, 0.45, 2200, 0.26, 'bandpass');
        this.tone(ctx, out, 'sawtooth', 180 * p, 28, t, 0.72, 0.4, 420);
        this.tone(ctx, out, 'sine', 145 * p, 24, t, 0.8, 0.48);
        const fanfare = [523.25, 659.25, 783.99, 1046.5];
        fanfare.forEach((n, i) => {
          this.tone(ctx, out, 'triangle', n * p, n * p, t + 0.28 + i * 0.065, 0.48, 0.16);
        });
        break;
      }
      case 'rank_s': {
        // Radiant shimmering S-Rank fanfare
        const chord = [523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98];
        chord.forEach((n, i) => {
          this.tone(ctx, out, 'triangle', n * p, n * p, t + i * 0.052, 0.55, 0.19);
          this.tone(ctx, out, 'sine', n * 2 * p, n * 2 * p, t + i * 0.052 + 0.03, 0.36, 0.075);
        });
        this.noiseBurst(ctx, out, t + 0.1, 0.36, 6200, 0.09, 'highpass');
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
      window.removeEventListener('pointerdown', this.unlockHandler, { capture: true });
      window.removeEventListener('keydown', this.unlockHandler, { capture: true });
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

      // Smoothly glide tempo intensity toward target (1.0 .. 1.15)
      this.currentIntensity += (this.targetIntensity - this.currentIntensity) * 0.08;
      if (Math.abs(this.targetIntensity - this.currentIntensity) < 0.001) {
        this.currentIntensity = this.targetIntensity;
      }
      const effBpm = track.bpm * this.currentIntensity;
      const stepDur = 60 / effBpm / track.stepsPerBeat;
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
    const send = this.fxSendGain;
    // Slight brightness boost when Fever / Final Boss intensity rises
    const brightBoost = 1 + (this.currentIntensity - 1) * 1.8;

    // Lead melody (sent to warm stereo delay + reverb bus)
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
          (track.leadFilter ?? 2600) * brightBoost,
          track.leadDecay ?? dur,
          send,
          track.leadSend ?? 0.34
        );
      }
    }

    // Harmony / marimba / koto / arp (sent lushly to stereo delay + reverb bus)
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
            2900 * brightBoost,
            dur,
            send,
            track.arpSend ?? 0.44
          );
        }
      }
    }

    // Bass (kept tight & dry for studio punch)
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
          (track.bassFilter ?? 600) * (1 + (this.currentIntensity - 1) * 0.6),
          dur
        );
      }
    }

    // Chords (warm pad / stab routed heavily through stereo delay + reverb)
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
            (track.chordFilter ?? 1500) * brightBoost,
            dur,
            send,
            track.chordSend ?? 0.48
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
    decay: number,
    sendBus?: AudioNode | null,
    sendAmt = 0
  ): void {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = wave;
    osc.frequency.setValueAtTime(freq, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(12000, filterHz), time);
    filter.Q.value = 0.85;

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.01);
    const releaseStart = time + Math.min(dur, decay);
    gain.gain.exponentialRampToValueAtTime(0.0001, Math.max(time + 0.04, releaseStart + 0.045));

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(out);

    if (sendBus && sendAmt > 0) {
      const sg = ctx.createGain();
      sg.gain.value = sendAmt;
      gain.connect(sg);
      sg.connect(sendBus);
    }

    osc.start(time);
    osc.stop(Math.max(time + 0.05, releaseStart + 0.065));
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
        const target = this.fxSendGain ?? out;
        this.tone(ctx, out, 'sine', 1760, 1760, time, 0.5, 0.13 * vel);
        this.tone(ctx, target, 'sine', 2637, 2637, time + 0.02, 0.35, 0.09 * vel);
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
