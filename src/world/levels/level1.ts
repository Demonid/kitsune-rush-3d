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

function gemLine(prefix: string, start: Vec3, end: Vec3, count: number): CollectibleDef[] {
  return gemArc(prefix, start, end, count, 0);
}

function crateStack(prefix: string, x: number, baseY: number, z: number, kinds: CrateDef['kind'][]): CrateDef[] {
  return kinds.map((kind, i) => ({
    id: `${prefix}_${i}`,
    pos: { x, y: baseY + 0.55 + i * 1.08, z },
    kind,
    rewardGems: kind === 'wood' ? 3 : kind === 'bounce' ? 5 : 2,
  }));
}

export const level1: LevelDefinition = {
  id: 1,
  slug: 'bosque-ambar',
  name: 'Bosque Ámbar',
  subtitle: 'Sendero de hojas doradas y cajas de madera',
  biome: 'amber_forest',
  difficulty: 2,
  difficultyLabel: 'Media',
  spawn: { x: 0, y: 1.2, z: 0 },
  goalPos: { x: 0, y: 10.0, z: -178 },
  killY: -12,
  hasPhaseShift: false,
  platforms: [
    // Starting meadow (top y = 0)
    { id: 'l1_start', pos: { x: 0, y: -1, z: -2 }, size: { x: 10, y: 2, z: 14 }, kind: 'solid', visualStyle: 'grass_amber' },
    // Gentle hop stepping stones (gap 3m, 3m)
    { id: 'l1_p1', pos: { x: 0, y: -0.5, z: -16 }, size: { x: 7, y: 2, z: 8 }, kind: 'solid', visualStyle: 'grass_amber' },
    { id: 'l1_p2', pos: { x: 0, y: 0, z: -29 }, size: { x: 8, y: 2, z: 10 }, kind: 'solid', visualStyle: 'grass_amber' },
    // Side bonus perch on left (reachable with single jump)
    { id: 'l1_bonus_l', pos: { x: -8.5, y: 1.2, z: -29 }, size: { x: 5, y: 1.6, z: 5 }, kind: 'solid', visualStyle: 'wood' },
    // Wooden bridge walkway
    { id: 'l1_bridge', pos: { x: 0, y: 0.4, z: -43 }, size: { x: 6, y: 1.2, z: 12 }, kind: 'solid', visualStyle: 'wood' },
    // Checkpoint 1 clearing + bounce crate intro (top y = 1.5)
    { id: 'l1_cp1_pad', pos: { x: 0, y: 0.5, z: -57 }, size: { x: 11, y: 2, z: 12 }, kind: 'solid', visualStyle: 'grass_amber' },
    // High ledge reachable via bounce crate / double jump (top y = 5.0)
    { id: 'l1_high1', pos: { x: 0, y: 4.0, z: -70 }, size: { x: 8, y: 2, z: 10 }, kind: 'solid', visualStyle: 'grass_amber' },
    // TNT canyon stepping plaza (top y = 5.0)
    { id: 'l1_tnt_pad', pos: { x: 0, y: 4.0, z: -85 }, size: { x: 10, y: 2, z: 12 }, kind: 'solid', visualStyle: 'stone' },
    // Gentle moving log platform (gap 3.5m each side)
    {
      id: 'l1_mov1',
      pos: { x: -3.5, y: 4.2, z: -98 },
      size: { x: 6, y: 1.4, z: 6 },
      kind: 'moving',
      moveOffset: { x: 7, y: 0, z: 0 },
      moveSpeed: 1.25,
      visualStyle: 'wood',
    },
    // Barrel 1 launch deck (top y = 4.5)
    { id: 'l1_b1_deck', pos: { x: 0, y: 3.5, z: -110 }, size: { x: 9, y: 2, z: 10 }, kind: 'solid', visualStyle: 'grass_amber' },
    // Barrel 1 landing terrace across autumn ravine (top y = 6.5, z = -132)
    { id: 'l1_b1_land', pos: { x: 0, y: 5.5, z: -132 }, size: { x: 12, y: 2, z: 14 }, kind: 'solid', visualStyle: 'grass_amber' },
    // Bouncy mushroom island to reach Star Crystal 3 / higher deck
    { id: 'l1_bouncer', pos: { x: 7.5, y: 6.0, z: -132 }, size: { x: 4, y: 1.2, z: 4 }, kind: 'bouncy', visualStyle: 'grass_amber' },
    { id: 'l1_crystal_perch', pos: { x: 7.5, y: 10.5, z: -132 }, size: { x: 4.5, y: 1.2, z: 4.5 }, kind: 'solid', visualStyle: 'wood' },
    // Final crate garden + Barrel 2 launch deck (top y = 7.0)
    { id: 'l1_garden', pos: { x: 0, y: 6.0, z: -149 }, size: { x: 10, y: 2, z: 12 }, kind: 'solid', visualStyle: 'grass_amber' },
    // Goal Torii sanctuary ridge (top y = 10.0)
    { id: 'l1_goal', pos: { x: 0, y: 9.0, z: -175 }, size: { x: 14, y: 2, z: 16 }, kind: 'solid', visualStyle: 'grass_amber' },
  ],
  crates: [
    // Opening wood crates (top y=0)
    ...crateStack('l1_c_open', -2.5, 0, -5, ['wood', 'wood']),
    ...crateStack('l1_c_openr', 2.5, 0, -5, ['wood']),
    // Hop 1 crates (top y=0.5)
    { id: 'l1_c_p1a', pos: { x: -1.6, y: 1.05, z: -16 }, kind: 'wood', rewardGems: 3 },
    { id: 'l1_c_p1b', pos: { x: 0, y: 1.05, z: -16 }, kind: 'bounce', rewardGems: 5 },
    { id: 'l1_c_p1c', pos: { x: 1.6, y: 1.05, z: -16 }, kind: 'wood', rewardGems: 3 },
    // Bonus left perch reward
    { id: 'l1_c_bl1', pos: { x: -8.5, y: 2.55, z: -27.8 }, kind: 'wood', rewardGems: 4 },
    { id: 'l1_c_bl2', pos: { x: -8.5, y: 2.55, z: -30.2 }, kind: 'iron_bounce', rewardGems: 5 },
    // Bridge crates (top y=1.0)
    { id: 'l1_c_br1', pos: { x: 0, y: 1.55, z: -43 }, kind: 'wood', rewardGems: 3 },
    // Checkpoint 1 + bounce stack to high ledge (top y=1.5)
    { id: 'l1_c_cp1', pos: { x: -2.2, y: 2.05, z: -55 }, kind: 'checkpoint' },
    { id: 'l1_c_bstack0', pos: { x: 0, y: 2.05, z: -61 }, kind: 'bounce', rewardGems: 5 },
    { id: 'l1_c_bstack1', pos: { x: 2.6, y: 2.05, z: -58 }, kind: 'wood', rewardGems: 3 },
    { id: 'l1_c_bstack2', pos: { x: 2.6, y: 3.13, z: -58 }, kind: 'wood', rewardGems: 3 },
    // High ledge TNT introduction (top y=5.0)
    { id: 'l1_c_tnt_a', pos: { x: -2.2, y: 5.55, z: -85 }, kind: 'wood', rewardGems: 4 },
    { id: 'l1_c_tnt_core', pos: { x: 0, y: 5.55, z: -85 }, kind: 'tnt', rewardGems: 2 },
    { id: 'l1_c_tnt_b', pos: { x: 2.2, y: 5.55, z: -85 }, kind: 'wood', rewardGems: 4 },
    { id: 'l1_c_iron1', pos: { x: 0, y: 5.55, z: -89 }, kind: 'iron', rewardGems: 5 },
    // Landing terrace Checkpoint 2 + crate cluster (top y=6.5)
    { id: 'l1_c_cp2', pos: { x: 0, y: 7.05, z: -127 }, kind: 'checkpoint' },
    ...crateStack('l1_c_land_l', -3.5, 6.5, -133, ['wood', 'wood']),
    ...crateStack('l1_c_land_r', -3.5, 6.5, -135, ['wood', 'bounce']),
    // Final garden crates (top y=7.0)
    { id: 'l1_c_g1', pos: { x: -2.2, y: 7.55, z: -148 }, kind: 'wood', rewardGems: 3 },
    { id: 'l1_c_g2', pos: { x: 0, y: 7.55, z: -148 }, kind: 'tnt', rewardGems: 2 },
    { id: 'l1_c_g3', pos: { x: 2.2, y: 7.55, z: -148 }, kind: 'wood', rewardGems: 3 },
    // Goal reward crate
    { id: 'l1_c_goal', pos: { x: 0, y: 10.55, z: -170 }, kind: 'wood', rewardGems: 6 },
  ],
  enemies: [
    { id: 'l1_e1', pos: { x: 0, y: 1.5, z: -29 }, kind: 'slime', patrolOffset: { x: 3.0, y: 0, z: 0 }, speed: 1.8 },
    { id: 'l1_e2', pos: { x: 0, y: 5.5, z: -70 }, kind: 'slime', patrolOffset: { x: 2.8, y: 0, z: 0 }, speed: 2.0 },
    { id: 'l1_e3', pos: { x: 0, y: 5.5, z: -81 }, kind: 'spiky_beetle', patrolOffset: { x: 3.2, y: 0, z: 0 }, speed: 2.1 },
    { id: 'l1_e4', pos: { x: 2.0, y: 7.0, z: -135 }, kind: 'slime', patrolOffset: { x: 0, y: 0, z: 3.5 }, speed: 2.0 },
    { id: 'l1_e5', pos: { x: 0, y: 7.5, z: -151 }, kind: 'spiky_beetle', patrolOffset: { x: 3.0, y: 0, z: 0 }, speed: 2.3 },
  ],
  barrels: [
    {
      id: 'l1_barrel1',
      pos: { x: 0, y: 6.2, z: -113.5 },
      targetDir: { x: 0, y: 0.60, z: -0.80 },
      launchPower: 25.0,
      autoFire: false,
      rotateSpeed: 0,
    },
    {
      id: 'l1_barrel2',
      pos: { x: 0, y: 8.8, z: -154.0 },
      targetDir: { x: 0, y: 0.64, z: -0.77 },
      launchPower: 26.2,
      autoFire: true,
      rotateSpeed: 0,
    },
  ],
  collectibles: [
    // Opening gems
    ...gemLine('l1_g_open', { x: 0, y: 1.1, z: -3 }, { x: 0, y: 1.1, z: -9 }, 4),
    // Arc over hop 1
    ...gemArc('l1_g_a1', { x: 0, y: 1.2, z: -10 }, { x: 0, y: 1.8, z: -15 }, 4, 1.8),
    ...gemArc('l1_g_a2', { x: 0, y: 1.8, z: -20 }, { x: 0, y: 2.2, z: -25 }, 4, 1.8),
    // Bridge trail
    ...gemLine('l1_g_br', { x: 0, y: 2.1, z: -38 }, { x: 0, y: 2.1, z: -48 }, 5),
    // Bounce arc to high ledge
    ...gemArc('l1_g_b1', { x: 0, y: 3.4, z: -61 }, { x: 0, y: 6.5, z: -67 }, 5, 2.2),
    // TNT plaza ring
    ...gemLine('l1_g_tnt', { x: -3.2, y: 6.2, z: -82 }, { x: 3.2, y: 6.2, z: -82 }, 4),
    // Barrel 1 sky trail
    ...gemArc('l1_g_bar1', { x: 0, y: 7.4, z: -115 }, { x: 0, y: 8.6, z: -130 }, 6, 4.6),
    // Moving platform coins
    ...gemLine('l1_g_mov', { x: -2, y: 6.2, z: -98 }, { x: 2, y: 6.2, z: -98 }, 3),
    // Garden trail
    ...gemLine('l1_g_gar', { x: 0, y: 8.2, z: -144 }, { x: 0, y: 8.2, z: -152 }, 4),
    // Barrel 2 sky trail
    ...gemArc('l1_g_bar2', { x: 0, y: 10.2, z: -156 }, { x: 0, y: 12.2, z: -171 }, 6, 4.8),
    // 4 K-I-R-A golden letters
    { id: 'l1_kira_0', pos: { x: 0, y: 2.8, z: -29 }, kind: 'kira_letter', letterIndex: 0 },
    { id: 'l1_kira_1', pos: { x: 0, y: 7.2, z: -70 }, kind: 'kira_letter', letterIndex: 1 },
    { id: 'l1_kira_2', pos: { x: 0, y: 12.0, z: -122 }, kind: 'kira_letter', letterIndex: 2 },
    { id: 'l1_kira_3', pos: { x: 0, y: 14.8, z: -163 }, kind: 'kira_letter', letterIndex: 3 },
    // 3 Star Crystals
    { id: 'l1_star_0', pos: { x: -8.5, y: 4.5, z: -29 }, kind: 'star_crystal', crystalIndex: 0 },
    { id: 'l1_star_1', pos: { x: 0, y: 7.5, z: -98 }, kind: 'star_crystal', crystalIndex: 1 },
    { id: 'l1_star_2', pos: { x: 7.5, y: 13.0, z: -132 }, kind: 'star_crystal', crystalIndex: 2 },
    // Helpful shield mask & heart
    { id: 'l1_shield1', pos: { x: 3.5, y: 3.0, z: -55 }, kind: 'shield_mask' },
    { id: 'l1_heart1', pos: { x: 3.8, y: 8.2, z: -130 }, kind: 'heart' },
  ],
  hazards: [],
  checkpoints: [
    { id: 'l1_chk1', pos: { x: 0, y: 1.5, z: -55 }, order: 1 },
    { id: 'l1_chk2', pos: { x: 0, y: 6.5, z: -129 }, order: 2 },
  ],
  cameraZones: [
    {
      minZ: -200,
      maxZ: 20,
      minX: -30,
      maxX: 30,
      offset: { x: 0, y: 6.6, z: 12.0 },
      lookAhead: { x: 0, y: 1.6, z: -3.2 },
      mode: 'behind',
    },
  ],
  tutorialHints: [
    {
      pos: { x: 0, y: 1, z: -2 },
      radius: 7,
      textXbox: 'Stick Izq: Mover • (A): Saltar / Doble salto / Planear',
      textKb: 'WASD: Mover • [Espacio]: Saltar / Doble salto / Planear',
    },
    {
      pos: { x: 0, y: 1, z: -16 },
      radius: 6,
      textXbox: '(X): Giro Kitsune • (B/RB): Rodar para romper cajas',
      textKb: '[J/Z]: Giro Kitsune • [Shift]: Rodar para romper cajas',
    },
    {
      pos: { x: 0, y: 5.5, z: -82 },
      radius: 6,
      textXbox: '¡TNT explota tras 3s! Salta y aléjate o golpéala con (X)',
      textKb: '¡TNT explota tras 3s! Salta y aléjate o golpéala con [J]',
    },
    {
      pos: { x: 0, y: 5.0, z: -110 },
      radius: 6,
      textXbox: 'Entra al Barril Cañón y pulsa (A) para salir volando',
      textKb: 'Entra al Barril Cañón y pulsa [Espacio] para salir volando',
    },
  ],
};
