import { BlockColorId, GemTargetType, LevelDefinition } from '../types/game';
import { BLOCK_COLORS } from './shapes';
import { BOARD_ROWS } from './board';

function getChapterName(id: number): string {
  if (id <= 12) return 'Crystal Meadows';
  if (id <= 25) return 'Glacial Peaks';
  if (id <= 38) return 'Royal Vault';
  return 'Grandmaster Trials';
}

function buildLevels(): LevelDefinition[] {
  const levels: LevelDefinition[] = [];

  for (let id = 1; id <= 50; id++) {
    const presetCells: LevelDefinition['presetCells'] = [];
    const pickColor = (seed: number): BlockColorId =>
      BLOCK_COLORS[(id * 3 + seed) % BLOCK_COLORS.length];
    const chapter = getChapterName(id);

    if (id === 1) {
      for (let c = 0; c < 10; c++) {
        if (c !== 4 && c !== 5) {
          presetCells.push({
            r: 4,
            c,
            color: 'ruby',
            gem: c === 2 || c === 7 ? 'ruby' : undefined,
          });
          presetCells.push({
            r: 5,
            c,
            color: 'sapphire',
            gem: c === 3 || c === 6 ? 'ruby' : undefined,
          });
        }
      }
      levels.push({
        id,
        chapter,
        title: 'First Sparkle',
        goal: { score: 250, gems: { ruby: 5 } },
        presetCells,
        rewardCoins: 45,
      });
      continue;
    }

    if (id % 3 === 2) {
      // Gem Collector Levels
      const rubyGoal = Math.min(16, 4 + Math.floor(id / 2.5));
      const emeraldGoal = id >= 5 ? Math.min(14, 3 + Math.floor(id / 3.5)) : 0;
      const ringCoords = [
        [3, 3], [3, 6], [6, 3], [6, 6],
        [2, 4], [2, 5], [7, 4], [7, 5],
        [4, 2], [5, 2], [4, 7], [5, 7],
        [1, 1], [1, 8], [8, 1], [8, 8],
      ];
      ringCoords.slice(0, Math.min(16, 4 + Math.floor(id / 3))).forEach(([r, c], idx) => {
        const gemType: GemTargetType =
          emeraldGoal > 0 && idx % 2 === 1 ? 'emerald' : 'ruby';
        presetCells.push({
          r,
          c,
          color: pickColor(idx),
          gem: gemType,
        });
      });

      levels.push({
        id,
        chapter,
        title: `Gem Hunt #${id}`,
        goal: {
          gems: emeraldGoal > 0 ? { ruby: rubyGoal, emerald: emeraldGoal } : { ruby: rubyGoal },
          score: 300 + id * 50,
        },
        presetCells,
        rewardCoins: 45 + id * 3,
      });
    } else if (id % 3 === 0) {
      // Ice Breaker Levels
      const iceStrength = id >= 12 ? 2 : 1;
      const pattern =
        id % 6 === 0
          ? [
              [3, 3], [3, 4], [3, 5], [3, 6],
              [6, 3], [6, 4], [6, 5], [6, 6],
              [4, 3], [5, 6], [4, 6], [5, 3],
            ]
          : [
              [4, 4], [4, 5], [5, 4], [5, 5],
              [3, 3], [3, 6], [6, 3], [6, 6],
              [2, 4], [7, 5],
            ];

      pattern.forEach(([r, c], idx) => {
        presetCells.push({
          r,
          c,
          color: 'cyan',
          ice: idx < Math.min(8, 2 + Math.floor(id / 6)) ? iceStrength : 1,
        });
      });

      levels.push({
        id,
        chapter,
        title: `Frost Smash #${id}`,
        goal: {
          clearIce: true,
          score: 350 + id * 55,
        },
        presetCells,
        rewardCoins: 55 + id * 4,
      });
    } else {
      // Royal Diamond + Hybrid Boss Levels
      const diamondGoal = Math.min(14, 3 + Math.floor(id / 4));
      const diag = [
        [2, 2], [2, 7], [7, 2], [7, 7],
        [4, 4], [5, 5], [4, 5], [5, 4],
        [3, 5], [6, 4], [5, 3], [4, 6],
      ];
      diag.slice(0, Math.min(12, 4 + Math.floor(id / 4))).forEach(([r, c], idx) => {
        presetCells.push({
          r,
          c,
          color: pickColor(idx + 2),
          gem: idx % 2 === 0 ? 'diamond' : undefined,
          ice: id >= 16 && idx % 3 === 0 ? (id >= 34 ? 2 : 1) : undefined,
        });
      });

      levels.push({
        id,
        chapter,
        title: `Royal Crown #${id}`,
        goal: {
          gems: { diamond: diamondGoal },
          clearIce: id >= 16 ? true : undefined,
          score: 400 + id * 65,
        },
        presetCells,
        rewardCoins: 60 + id * 4,
      });
    }
  }

  // Remap the original 10x10 patterns into six rows without dropping gems or ice.
  return levels.map((level) => {
    const occupied = new Set<string>();
    return {
      ...level,
      presetCells: level.presetCells.map((cell) => {
        let r = Math.round(cell.r * (BOARD_ROWS - 1) / 9);
        while (occupied.has(`${r},${cell.c}`)) r = (r + 1) % BOARD_ROWS;
        occupied.add(`${r},${cell.c}`);
        return { ...cell, r };
      }),
    };
  });
}

export const ADVENTURE_LEVELS: LevelDefinition[] = buildLevels();
