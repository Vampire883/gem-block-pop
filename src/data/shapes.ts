import { BlockColorId, BoardGrid, GemTargetType, PieceInstance } from '../types/game';

export interface ShapeBlueprint {
  id: string;
  tier: 'easy' | 'medium' | 'hard';
  matrix: number[][];
}

export const BLOCK_COLORS: BlockColorId[] = [
  'ruby',
  'sapphire',
  'emerald',
  'amber',
  'amethyst',
  'cyan',
];

export const SHAPE_CATALOG: ShapeBlueprint[] = [
  // Easy shapes
  { id: 'dot', tier: 'easy', matrix: [[1]] },
  { id: 'h2', tier: 'easy', matrix: [[1, 1]] },
  { id: 'v2', tier: 'easy', matrix: [[1], [1]] },
  { id: 'h3', tier: 'easy', matrix: [[1, 1, 1]] },
  { id: 'v3', tier: 'easy', matrix: [[1], [1], [1]] },
  {
    id: 'sq2',
    tier: 'easy',
    matrix: [
      [1, 1],
      [1, 1],
    ],
  },
  {
    id: 'corner_tl',
    tier: 'easy',
    matrix: [
      [1, 1],
      [1, 0],
    ],
  },
  {
    id: 'corner_tr',
    tier: 'easy',
    matrix: [
      [1, 1],
      [0, 1],
    ],
  },
  {
    id: 'corner_bl',
    tier: 'easy',
    matrix: [
      [1, 0],
      [1, 1],
    ],
  },
  {
    id: 'corner_br',
    tier: 'easy',
    matrix: [
      [0, 1],
      [1, 1],
    ],
  },

  // Medium shapes
  { id: 'h4', tier: 'medium', matrix: [[1, 1, 1, 1]] },
  { id: 'v4', tier: 'medium', matrix: [[1], [1], [1], [1]] },
  {
    id: 't_up',
    tier: 'medium',
    matrix: [
      [0, 1, 0],
      [1, 1, 1],
    ],
  },
  {
    id: 't_down',
    tier: 'medium',
    matrix: [
      [1, 1, 1],
      [0, 1, 0],
    ],
  },
  {
    id: 'l_right',
    tier: 'medium',
    matrix: [
      [1, 0],
      [1, 0],
      [1, 1],
    ],
  },
  {
    id: 'l_left',
    tier: 'medium',
    matrix: [
      [0, 1],
      [0, 1],
      [1, 1],
    ],
  },
  {
    id: 'z_h',
    tier: 'medium',
    matrix: [
      [1, 1, 0],
      [0, 1, 1],
    ],
  },
  {
    id: 's_h',
    tier: 'medium',
    matrix: [
      [0, 1, 1],
      [1, 1, 0],
    ],
  },

  // Hard high-reward shapes
  { id: 'h5', tier: 'hard', matrix: [[1, 1, 1, 1, 1]] },
  { id: 'v5', tier: 'hard', matrix: [[1], [1], [1], [1], [1]] },
  {
    id: 'sq3',
    tier: 'hard',
    matrix: [
      [1, 1, 1],
      [1, 1, 1],
      [1, 1, 1],
    ],
  },
  {
    id: 'big_l_1',
    tier: 'hard',
    matrix: [
      [1, 0, 0],
      [1, 0, 0],
      [1, 1, 1],
    ],
  },
  {
    id: 'big_l_2',
    tier: 'hard',
    matrix: [
      [0, 0, 1],
      [0, 0, 1],
      [1, 1, 1],
    ],
  },
  {
    id: 'big_l_3',
    tier: 'hard',
    matrix: [
      [1, 1, 1],
      [1, 0, 0],
      [1, 0, 0],
    ],
  },
];

let uidCounter = 1;

export function rotateMatrixClockwise(matrix: number[][]): number[][] {
  const rows = matrix.length;
  const cols = matrix[0].length;
  const rotated: number[][] = Array.from({ length: cols }, () => Array(rows).fill(0));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      rotated[c][rows - 1 - r] = matrix[r][c];
    }
  }
  return rotated;
}

export function canPlaceMatrixAnywhere(board: BoardGrid, matrix: number[][]): boolean {
  const rows = board.length;
  const columns = board[0]?.length || 0;
  const pRows = matrix.length;
  const pCols = matrix[0].length;

  for (let r = 0; r <= rows - pRows; r++) {
    for (let c = 0; c <= columns - pCols; c++) {
      let fits = true;
      for (let pr = 0; pr < pRows && fits; pr++) {
        for (let pc = 0; pc < pCols; pc++) {
          if (matrix[pr][pc] === 1 && board[r + pr][c + pc] !== null) {
            fits = false;
            break;
          }
        }
      }
      if (fits) return true;
    }
  }
  return false;
}

export function canPlaceAt(
  board: BoardGrid,
  matrix: number[][],
  startR: number,
  startC: number
): boolean {
  const rows = board.length;
  const columns = board[0]?.length || 0;
  const pRows = matrix.length;
  const pCols = matrix[0].length;

  if (startR < 0 || startC < 0 || startR + pRows > rows || startC + pCols > columns) {
    return false;
  }

  for (let pr = 0; pr < pRows; pr++) {
    for (let pc = 0; pc < pCols; pc++) {
      if (matrix[pr][pc] === 1 && board[startR + pr][startC + pc] !== null) {
        return false;
      }
    }
  }
  return true;
}

function randomItem<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * Generates a balanced set of 3 pieces.
 * Ensures at least 1 piece in every fresh tray can legally fit on the current board
 * when space exists, keeping the game fun and fair for kids & seniors!
 */
export function generateTrayPieces(
  board: BoardGrid,
  score: number,
  neededGems?: GemTargetType[]
): PieceInstance[] {
  const easyPool = SHAPE_CATALOG.filter((s) => s.tier === 'easy');
  const medPool = SHAPE_CATALOG.filter((s) => s.tier === 'medium');
  const hardPool = SHAPE_CATALOG.filter((s) => s.tier === 'hard');

  const pickBlueprint = (): ShapeBlueprint => {
    const roll = Math.random();
    if (score < 350) {
      return roll < 0.62 ? randomItem(easyPool) : roll < 0.92 ? randomItem(medPool) : randomItem(hardPool);
    }
    if (score < 1500) {
      return roll < 0.44 ? randomItem(easyPool) : roll < 0.82 ? randomItem(medPool) : randomItem(hardPool);
    }
    return roll < 0.35 ? randomItem(easyPool) : roll < 0.74 ? randomItem(medPool) : randomItem(hardPool);
  };

  const tray: PieceInstance[] = [];
  for (let i = 0; i < 3; i++) {
    let bp = pickBlueprint();

    // Ensure the first piece fits on the board if any shape can fit (fairness guard)
    if (i === 0 && !canPlaceMatrixAnywhere(board, bp.matrix)) {
      const fitting = SHAPE_CATALOG.filter((s) => canPlaceMatrixAnywhere(board, s.matrix));
      if (fitting.length > 0) {
        bp = randomItem(fitting);
      }
    }

    const color = randomItem(BLOCK_COLORS);
    const piece: PieceInstance = {
      uid: `p_${Date.now()}_${uidCounter++}`,
      shapeId: bp.id,
      matrix: bp.matrix.map((row) => [...row]),
      color,
    };

    // In Adventure mode with gem goals, occasionally spawn a collectible gem on a cell!
    if (neededGems && neededGems.length > 0 && Math.random() < 0.55) {
      const filledCoords: { r: number; c: number }[] = [];
      bp.matrix.forEach((row, r) =>
        row.forEach((val, c) => {
          if (val === 1) filledCoords.push({ r, c });
        })
      );
      if (filledCoords.length > 0) {
        const chosen = randomItem(filledCoords);
        piece.gems = [{ r: chosen.r, c: chosen.c, type: randomItem(neededGems) }];
      }
    }

    tray.push(piece);
  }

  return tray;
}
