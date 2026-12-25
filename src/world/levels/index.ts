import type { BiomeId, LevelDefinition } from '../../types';
import { WORLD1_LEVELS } from './world1';
import { WORLD2_LEVELS } from './world2';
import { WORLD3_LEVELS } from './world3';
import { WORLD4_LEVELS } from './world4';
import { WORLD5_LEVELS } from './world5';

export interface WorldMeta {
  id: 1 | 2 | 3 | 4 | 5;
  name: string;
  shortName: string;
  biome: BiomeId;
  accent: string;
  bossName: string;
}

export const WORLD_META: WorldMeta[] = [
  {
    id: 1,
    name: 'Bosque Ámbar',
    shortName: 'M1 Bosque',
    biome: 'amber_forest',
    accent: '#f4a261',
    bossName: 'Kitsune de Corteza',
  },
  {
    id: 2,
    name: 'Ruinas de la Cascada',
    shortName: 'M2 Cascada',
    biome: 'cascade_ruins',
    accent: '#2ec4b6',
    bossName: 'Gólem de la Cascada',
  },
  {
    id: 3,
    name: 'Santuario Crepuscular',
    shortName: 'M3 Crepúsculo',
    biome: 'twilight_shrine',
    accent: '#d668ff',
    bossName: 'Sombra Kitsune',
  },
  {
    id: 4,
    name: 'Forja Volcánica',
    shortName: 'M4 Forja',
    biome: 'volcanic_foundry',
    accent: '#ff6b35',
    bossName: 'Titán de Obsidiana',
  },
  {
    id: 5,
    name: 'Ciudadela Estelar',
    shortName: 'M5 Ciudadela',
    biome: 'starlight_citadel',
    accent: '#ffd166',
    bossName: 'Lord Kitsunebi',
  },
];

export const LEVELS: LevelDefinition[] = [
  ...WORLD1_LEVELS,
  ...WORLD2_LEVELS,
  ...WORLD3_LEVELS,
  ...WORLD4_LEVELS,
  ...WORLD5_LEVELS,
];

export function getLevelById(id: number): LevelDefinition {
  return LEVELS.find((l) => l.id === id) ?? LEVELS[0];
}

export function getLevelsByWorld(world: 1 | 2 | 3 | 4 | 5): LevelDefinition[] {
  return LEVELS.filter((l) => l.world === world);
}

export {
  WORLD1_LEVELS,
  WORLD2_LEVELS,
  WORLD3_LEVELS,
  WORLD4_LEVELS,
  WORLD5_LEVELS,
};
