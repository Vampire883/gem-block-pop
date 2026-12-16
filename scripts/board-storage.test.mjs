import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import ts from 'typescript';

function load(path, imports = {}, storage = new Map()) {
  const source = readFileSync(new URL(path, import.meta.url), 'utf8');
  const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const exports = {};
  new Function('require', 'exports', 'localStorage', code)((key) => {
    if (imports[key]) return imports[key];
    throw new Error(`Unexpected import: ${key}`);
  }, exports, { getItem: (key) => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value), removeItem: (key) => storage.delete(key) });
  return exports;
}
const config = load('../src/config/appConfig.ts');
const board = load('../src/data/board.ts');
const shapes = load('../src/data/shapes.ts');
const levels = load('../src/data/levels.ts', { './board': board, './shapes': shapes });

test('rectangular board contains exactly 60 independent cells with ten columns and six rows', () => {
  const grid = board.createEmptyBoard();
  assert.equal(grid.length, 6);
  assert.ok(grid.every((row) => row.length === 10));
  assert.equal(grid.flat().length, 60);
  grid[0][0] = { color: 'ruby' };
  assert.equal(grid[1][0], null);
});

test('pieces fit in the rightmost columns and cannot escape the sixth row or tenth column', () => {
  const grid = board.createEmptyBoard();
  assert.equal(shapes.canPlaceAt(grid, [[1, 1]], 5, 8), true);
  assert.equal(shapes.canPlaceAt(grid, [[1, 1]], 5, 9), false);
  assert.equal(shapes.canPlaceAt(grid, [[1], [1]], 5, 0), false);
  for (const row of grid) row.fill({ color: 'ruby' });
  grid[5][9] = null;
  assert.equal(shapes.canPlaceMatrixAnywhere(grid, [[1]]), true);
  assert.equal(shapes.canPlaceMatrixAnywhere(grid, [[1, 1]]), false);
});

test('row and column completion works on all 60 cells, including the final column', () => {
  const grid = board.createEmptyBoard();
  grid[5].fill({ color: 'ruby' });
  for (const row of grid) row[9] = { color: 'emerald' };
  assert.deepEqual(board.findCompletedLines(grid), { rows: [5], columns: [9] });
});

test('all fifty remapped adventure patterns retain unique, in-bounds cells and playable trays', () => {
  assert.equal(levels.ADVENTURE_LEVELS.length, 50);
  for (const level of levels.ADVENTURE_LEVELS) {
    const grid = board.createEmptyBoard();
    const seen = new Set();
    for (const cell of level.presetCells) {
      assert.ok(cell.r >= 0 && cell.r < 6 && cell.c >= 0 && cell.c < 10, `Level ${level.id}`);
      const key = `${cell.r},${cell.c}`;
      assert.equal(seen.has(key), false, `Duplicate in level ${level.id}`);
      seen.add(key);
      grid[cell.r][cell.c] = cell;
    }
    for (let i = 0; i < 10; i++) {
      assert.ok(shapes.generateTrayPieces(grid, 0).some((piece) => shapes.canPlaceMatrixAnywhere(grid, piece.matrix)));
    }
  }
});

test('square cells fit short and narrow phone layouts without relying on dvh support', () => {
  for (const [width, height] of [[290, 170], [340, 300], [220, 90], [520, 600]]) {
    const layout = board.getBoardLayout(width, height);
    assert.ok(layout.width <= width + 0.01);
    assert.ok(layout.height <= height + 0.01);
    assert.ok(layout.cell > 0);
  }
});

test('unpaid legacy VIP flag is revoked while score, coins, and unlocked themes remain intact', () => {
  const data = new Map([['gem_block_pop_profile_v1', JSON.stringify({ removeAds: true, coins: 999, highScore: 1234, unlockedThemes: ['royal-gem', 'candy-pop'] })]]);
  const storage = load('../src/services/storage.ts', { '../config/appConfig': config, '../data/board': board }, data);
  const profile = storage.loadProfile();
  assert.equal(profile.removeAds, false);
  assert.equal(profile.coins, 999);
  assert.equal(profile.highScore, 1234);
  assert.deepEqual(profile.unlockedThemes, ['royal-gem', 'candy-pop']);
  storage.saveProfile({ ...profile, removeAds: true });
  assert.equal(JSON.parse(data.get('gem_block_pop_profile_v1')).removeAds, false);
});

test('old 10x10 sessions and empty trays are rejected; a valid 10x6 session resumes', () => {
  const data = new Map();
  const storage = load('../src/services/storage.ts', { '../config/appConfig': config, '../data/board': board }, data);
  const key = 'gem_block_pop_classic_session_v2';
  data.set(key, JSON.stringify({ board: Array.from({ length: 10 }, () => Array(10).fill(null)), tray: shapes.generateTrayPieces(board.createEmptyBoard(), 0) }));
  assert.equal(storage.loadSavedClassicSession(), null);
  const session = { board: board.createEmptyBoard(), tray: shapes.generateTrayPieces(board.createEmptyBoard(), 0), score: 100 };
  data.set(key, JSON.stringify(session));
  assert.equal(storage.loadSavedClassicSession().score, 100);
  data.set(key, JSON.stringify({ ...session, tray: [null, null, null] }));
  assert.equal(storage.loadSavedClassicSession(), null);
});
