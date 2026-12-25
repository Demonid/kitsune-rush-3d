import type { CollectibleDef, CrateDef, LevelDefinition, Vec3 } from '../../types';

function gemArc(
  prefix: string,
  start: Vec3,
  end: Vec3,
  count: number,
  arcHeight: number
): CollectibleDef[] {
  const out: CollectibleDef[] = [];
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    out.push({
      id: `${prefix}_${i}`,
      pos: {
        x: start.x + (end.x - start.x) * t,
        y: start.y + (end.y - start.y) * t + Math.sin(t * Math.PI) * arcHeight,
        z: start.z + (end.z - start.z) * t,
      },
      kind: 'gem',
    });
  }
  return out;
}

function crateStack(prefix: string, x: number, baseY: number, z: number, kinds: CrateDef['kind'][]): CrateDef[] {
  return kinds.map((kind, i) => ({
    id: `${prefix}_${i}`,
    pos: { x, y: baseY + 0.55 + i * 1.08, z },
    kind,
    rewardGems: kind === 'wood' ? 3 : kind === 'bounce' ? 5 : 2,
  }));
}

export const level5: LevelDefinition = {
  id: 5,
  slug: 'ciudadela-estelar',
  name: 'Ciudadela Estelar',
  subtitle: 'Ascenso celestial hacia el duelo contra Lord Kitsunebi',
  biome: 'starlight_citadel',
  difficulty: 5,
  difficultyLabel: 'Experta',
  spawn: { x: 0, y: 1.2, z: 0 },
  goalPos: { x: 0, y: 12.0, z: -191 },
  killY: -12,
  hasPhaseShift: true,
  hasBoss: true,
  bossConfig: {
    arenaCenter: { x: 0, y: 12.0, z: -176 },
    arenaRadius: 15,
    maxHp: 9,
  },
  platforms: [
    // Celestial marble spawn terrace (top y=0)
    { id: 'l5_start', pos: { x: 0, y: -1, z: -2 }, size: { x: 10, y: 2, z: 12 }, kind: 'solid', visualStyle: 'celestial' },
    // Sky-high Phase-Shift precision run!
    { id: 'l5_p1_m', pos: { x: 0, y: 0.0, z: -13 }, size: { x: 5.5, y: 1.2, z: 5.5 }, kind: 'phase_magenta' },
    { id: 'l5_p2_c', pos: { x: 0, y: 1.2, z: -22 }, size: { x: 5.5, y: 1.2, z: 5.5 }, kind: 'phase_cyan' },
    { id: 'l5_p3_m', pos: { x: 0, y: 2.4, z: -31 }, size: { x: 5.5, y: 1.2, z: 5.5 }, kind: 'phase_magenta' },
    { id: 'l5_p4_c', pos: { x: 0, y: 3.6, z: -40 }, size: { x: 5.5, y: 1.2, z: 5.5 }, kind: 'phase_cyan' },
    // Side bonus perch for Star Crystal 1
    { id: 'l5_side_m', pos: { x: -8.0, y: 4.5, z: -40 }, size: { x: 4.5, y: 1.2, z: 4.5 }, kind: 'phase_magenta' },
    // Mid celestial conveyor + moving deck (top y=4.6)
    {
      id: 'l5_conv1',
      pos: { x: 0, y: 4.0, z: -53 },
      size: { x: 5.5, y: 1.2, z: 12 },
      kind: 'conveyor',
      conveyorVel: { x: 0, y: 0, z: -5.2 },
    },
    // Checkpoint 1 Sanctuary (top y=5.5)
    { id: 'l5_cp1_pad', pos: { x: 0, y: 4.5, z: -67 }, size: { x: 11, y: 2, z: 12 }, kind: 'solid', visualStyle: 'celestial' },
    // Crumbling star bridges + bouncy launch
    { id: 'l5_cr1', pos: { x: 0, y: 5.2, z: -78 }, size: { x: 5.2, y: 1.2, z: 5.2 }, kind: 'crumbling', visualStyle: 'celestial' },
    { id: 'l5_mov1', pos: { x: -3.5, y: 5.8, z: -88 }, size: { x: 5.2, y: 1.2, z: 5.2 }, kind: 'moving', moveOffset: { x: 7, y: 0, z: 0 }, moveSpeed: 1.6, visualStyle: 'celestial' },
    { id: 'l5_mush', pos: { x: 0, y: 6.2, z: -98 }, size: { x: 4.4, y: 1.2, z: 4.4 }, kind: 'bouncy', visualStyle: 'celestial' },
    // Barrel Finale launch terrace (top y=8.5)
    { id: 'l5_b_pad', pos: { x: 0, y: 7.5, z: -109 }, size: { x: 9, y: 2, z: 10 }, kind: 'solid', visualStyle: 'celestial' },
    // Barrels fly from -113 -> -127 -> -141 -> -155 (pre-boss landing!)
    // Pre-boss Checkpoint 2 terrace (top y=12.0, connected smoothly to Boss Arena!)
    { id: 'l5_cp2_pad', pos: { x: 0, y: 11.0, z: -155 }, size: { x: 12, y: 2, z: 12 }, kind: 'solid', visualStyle: 'celestial' },
    // Grand Final Boss Arena: Lord Kitsunebi (top y=12.0, center z=-176, radius=15, Goal Torii at z=-191!)
    { id: 'l5_boss_arena', pos: { x: 0, y: 11.0, z: -178 }, size: { x: 32, y: 2, z: 34 }, kind: 'solid', visualStyle: 'celestial' },
  ],
  crates: [
    // Opening crates (y=0)
    ...crateStack('l5_c_open', -3.0, 0, -4, ['wood', 'bounce']),
    ...crateStack('l5_c_openr', 3.0, 0, -4, ['wood']),
    // Checkpoint 1 (y=5.5)
    { id: 'l5_c_cp1', pos: { x: 0, y: 6.05, z: -64 }, kind: 'checkpoint' },
    { id: 'l5_c_cp1a', pos: { x: -3.2, y: 6.05, z: -68 }, kind: 'wood', rewardGems: 4 },
    { id: 'l5_c_cp1b', pos: { x: -3.2, y: 7.13, z: -68 }, kind: 'tnt', rewardGems: 2 },
    { id: 'l5_c_cp1n', pos: { x: 3.2, y: 6.05, z: -68 }, kind: 'nitro', rewardGems: 2 },
    { id: 'l5_c_cp1ir', pos: { x: 3.2, y: 6.05, z: -65.5 }, kind: 'iron', rewardGems: 5 },
    // Barrel deck crates (y=8.5)
    { id: 'l5_c_bl1', pos: { x: -2.8, y: 9.05, z: -108 }, kind: 'wood', rewardGems: 4 },
    { id: 'l5_c_bl2', pos: { x: 2.8, y: 9.05, z: -108 }, kind: 'nitro', rewardGems: 2 },
    // Pre-boss Checkpoint 2 terrace (y=12.0) — generous hearts/shields & ! detonator!
    { id: 'l5_c_cp2', pos: { x: 0, y: 12.55, z: -153 }, kind: 'checkpoint' },
    { id: 'l5_c_det', pos: { x: -3.5, y: 12.55, z: -154 }, kind: 'detonator' },
    ...crateStack('l5_c_pb1', 3.5, 12.0, -154, ['wood', 'bounce']),
    ...crateStack('l5_c_pb2', -3.5, 12.0, -157, ['wood', 'wood']),
    { id: 'l5_c_pb_n1', pos: { x: 3.5, y: 12.55, z: -157 }, kind: 'nitro', rewardGems: 2 },
    // Corner victory crates inside arena perimeter
    { id: 'l5_c_ar1', pos: { x: -12, y: 12.55, z: -176 }, kind: 'wood', rewardGems: 5 },
    { id: 'l5_c_ar2', pos: { x: 12, y: 12.55, z: -176 }, kind: 'wood', rewardGems: 5 },
  ],
  enemies: [
    { id: 'l5_e1', pos: { x: 0, y: 3.0, z: -22 }, kind: 'wisp', patrolOffset: { x: 2.6, y: 0.8, z: 0 }, speed: 2.6 },
    { id: 'l5_e2', pos: { x: 0, y: 6.7, z: -69 }, kind: 'magma_spinner', patrolOffset: { x: 3.5, y: 0, z: 0 }, speed: 2.8 },
    { id: 'l5_e3', pos: { x: 0, y: 8.2, z: -88 }, kind: 'wisp', patrolOffset: { x: 0, y: 1.2, z: 2.6 }, speed: 2.5 },
    { id: 'l5_e4', pos: { x: 0, y: 9.7, z: -110 }, kind: 'spiky_beetle', patrolOffset: { x: 3.0, y: 0, z: 0 }, speed: 3.0 },
  ],
  barrels: [
    {
      id: 'l5_bar1',
      pos: { x: 0, y: 10.6, z: -113 },
      targetDir: { x: 0, y: 0.60, z: -0.80 },
      launchPower: 24.8,
      autoFire: true,
    },
    {
      id: 'l5_bar2',
      pos: { x: 0, y: 12.6, z: -127 },
      targetDir: { x: 0, y: 0.56, z: -0.83 },
      launchPower: 24.2,
      autoFire: false,
    },
    {
      id: 'l5_bar3',
      pos: { x: 0, y: 14.2, z: -141 },
      targetDir: { x: 0, y: 0.46, z: -0.89 },
      launchPower: 23.2,
      autoFire: true,
    },
  ],
  collectibles: [
    ...gemArc('l5_g_ph', { x: 0, y: 1.5, z: -9 }, { x: 0, y: 5.2, z: -40 }, 8, 2.2),
    ...gemArc('l5_g_cv', { x: 0, y: 5.8, z: -47 }, { x: 0, y: 6.2, z: -59 }, 5, 1.0),
    ...gemArc('l5_g_cr', { x: 0, y: 6.8, z: -74 }, { x: 0, y: 8.4, z: -98 }, 7, 2.4),
    ...gemArc('l5_g_b1', { x: 0, y: 11.4, z: -115 }, { x: 0, y: 13.4, z: -125 }, 5, 2.4),
    ...gemArc('l5_g_b2', { x: 0, y: 13.4, z: -129 }, { x: 0, y: 14.8, z: -139 }, 5, 2.4),
    ...gemArc('l5_g_b3', { x: 0, y: 14.8, z: -143 }, { x: 0, y: 13.8, z: -153 }, 5, 2.2),
    // 4 K-I-R-A letters
    { id: 'l5_kira_0', pos: { x: 0, y: 3.8, z: -31 }, kind: 'kira_letter', letterIndex: 0 },
    { id: 'l5_kira_1', pos: { x: 0, y: 7.4, z: -53 }, kind: 'kira_letter', letterIndex: 1 },
    { id: 'l5_kira_2', pos: { x: 0, y: 9.2, z: -98 }, kind: 'kira_letter', letterIndex: 2 },
    { id: 'l5_kira_3', pos: { x: 0, y: 16.5, z: -134 }, kind: 'kira_letter', letterIndex: 3 },
    // 3 Star Crystals
    { id: 'l5_star_0', pos: { x: -8.0, y: 7.2, z: -40 }, kind: 'star_crystal', crystalIndex: 0 },
    { id: 'l5_star_1', pos: { x: 0, y: 8.8, z: -88 }, kind: 'star_crystal', crystalIndex: 1 },
    { id: 'l5_star_2', pos: { x: 0, y: 17.5, z: -148 }, kind: 'star_crystal', crystalIndex: 2 },
    // Pre-boss recovery & shield!
    { id: 'l5_shield1', pos: { x: -3.0, y: 7.0, z: -64 }, kind: 'shield_mask' },
    { id: 'l5_shield2', pos: { x: -2.0, y: 13.5, z: -159 }, kind: 'shield_mask' },
    { id: 'l5_heart1', pos: { x: 2.0, y: 13.5, z: -159 }, kind: 'heart' },
  ],
  hazards: [
    { id: 'l5_h_fb1', pos: { x: 0, y: 6.2, z: -67 }, kind: 'fire_bar', radius: 4.0, speed: 2.4 },
  ],
  checkpoints: [
    { id: 'l5_chk1', pos: { x: 0, y: 5.5, z: -66 }, order: 1 },
    { id: 'l5_chk2', pos: { x: 0, y: 12.0, z: -155 }, order: 2 },
  ],
  cameraZones: [
    {
      minZ: -160,
      maxZ: 20,
      minX: -30,
      maxX: 30,
      offset: { x: 0, y: 7.0, z: 12.6 },
      lookAhead: { x: 0, y: 1.6, z: -3.2 },
      mode: 'behind',
    },
    // Dramatic elevated hero framing for the Boss Arena!
    {
      minZ: -220,
      maxZ: -160,
      minX: -35,
      maxX: 35,
      offset: { x: 0, y: 10.5, z: 16.5 },
      lookAhead: { x: 0, y: 2.2, z: -5.5 },
      mode: 'angled',
    },
  ],
  tutorialHints: [
    {
      pos: { x: 0, y: 12.5, z: -158 },
      radius: 7,
      textXbox: '¡Lord Kitsunebi! Salta sus ondas y golpéalo cuando se maree',
      textKb: '¡Lord Kitsunebi! Salta sus ondas y golpéalo cuando se maree',
    },
  ],
};
