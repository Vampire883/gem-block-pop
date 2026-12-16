import { BoardGrid } from '../types/game';

export const BOARD_COLUMNS = 10;
export const BOARD_ROWS = 6;
export const BOARD_GAP = 2.5;
export const BOARD_INSET = 8;

export function createEmptyBoard(): BoardGrid {
  return Array.from({ length: BOARD_ROWS }, () => Array(BOARD_COLUMNS).fill(null));
}

export function findCompletedLines(board: BoardGrid) {
  const rows: number[] = [];
  const columns: number[] = [];
  board.forEach((row, r) => {
    if (row.length === BOARD_COLUMNS && row.every((cell) => cell !== null)) rows.push(r);
  });
  for (let c = 0; c < BOARD_COLUMNS; c++) {
    if (board.length === BOARD_ROWS && board.every((row) => row[c] != null)) columns.push(c);
  }
  return { rows, columns };
}

export function getBoardLayout(width: number, height: number) {
  const cell = Math.max(1, Math.min(
    (Math.min(width, 520) - BOARD_INSET * 2 - BOARD_GAP * (BOARD_COLUMNS - 1)) / BOARD_COLUMNS,
    (height - BOARD_INSET * 2 - BOARD_GAP * (BOARD_ROWS - 1)) / BOARD_ROWS,
  ));
  return {
    cell,
    width: BOARD_INSET * 2 + cell * BOARD_COLUMNS + BOARD_GAP * (BOARD_COLUMNS - 1),
    height: BOARD_INSET * 2 + cell * BOARD_ROWS + BOARD_GAP * (BOARD_ROWS - 1),
  };
}
