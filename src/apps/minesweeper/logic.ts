/** Pure Minesweeper rules. The UI never mutates a game; every move returns a new one. */

export type CellState = 'hidden' | 'revealed' | 'flagged';
export type GameStatus = 'ready' | 'playing' | 'won' | 'lost';

export interface Cell {
  mine: boolean;
  adjacent: number;
  state: CellState;
}

export interface Game {
  rows: number;
  cols: number;
  mines: number;
  cells: Cell[];
  status: GameStatus;
  exploded: number | null;
}

export type Rng = () => number;

export function newGame(rows = 9, cols = 9, mines = 10): Game {
  if (mines >= rows * cols) throw new Error('Too many mines for the board');
  return {
    rows,
    cols,
    mines,
    cells: Array.from({ length: rows * cols }, () => ({ mine: false, adjacent: 0, state: 'hidden' })),
    status: 'ready',
    exploded: null,
  };
}

export function neighbours(index: number, rows: number, cols: number): number[] {
  const r = Math.floor(index / cols);
  const c = index % cols;
  const result: number[] = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) result.push(nr * cols + nc);
    }
  }
  return result;
}

/** Lay mines so the first click (and, when possible, its neighbours) is always safe. */
export function placeMines(game: Game, safeIndex: number, rng: Rng = Math.random): Game {
  const { rows, cols, mines } = game;
  const safeZone = new Set([safeIndex, ...neighbours(safeIndex, rows, cols)]);
  let candidates = game.cells.map((_, i) => i).filter((i) => !safeZone.has(i));
  if (candidates.length < mines) candidates = game.cells.map((_, i) => i).filter((i) => i !== safeIndex);

  // Partial Fisher-Yates: the first `mines` entries become a uniform random sample.
  for (let i = 0; i < mines; i++) {
    const j = i + Math.floor(rng() * (candidates.length - i));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }
  const mineSet = new Set(candidates.slice(0, mines));

  const cells = game.cells.map((cell, i) => ({ ...cell, mine: mineSet.has(i) }));
  for (let i = 0; i < cells.length; i++) {
    cells[i].adjacent = neighbours(i, rows, cols).filter((n) => cells[n].mine).length;
  }
  return { ...game, cells, status: 'playing' };
}

function isWon(cells: Cell[]): boolean {
  return cells.every((cell) => cell.mine || cell.state === 'revealed');
}

function finish(game: Game, cells: Cell[]): Game {
  if (isWon(cells)) {
    // Flag every mine on a win, like the original.
    return {
      ...game,
      cells: cells.map((c) => (c.mine ? { ...c, state: 'flagged' } : c)),
      status: 'won',
    };
  }
  return { ...game, cells };
}

export function reveal(game: Game, index: number, rng: Rng = Math.random): Game {
  if (game.status === 'won' || game.status === 'lost') return game;
  let current = game.status === 'ready' ? placeMines(game, index, rng) : game;
  const target = current.cells[index];
  if (!target || target.state !== 'hidden') return game.status === 'ready' ? current : game;

  if (target.mine) {
    const cells = current.cells.map((c) => (c.mine && c.state !== 'flagged' ? { ...c, state: 'revealed' as const } : c));
    return { ...current, cells, status: 'lost', exploded: index };
  }

  const cells = current.cells.map((c) => ({ ...c }));
  const stack = [index];
  while (stack.length) {
    const i = stack.pop()!;
    const cell = cells[i];
    if (cell.state !== 'hidden' || cell.mine) continue;
    cell.state = 'revealed';
    if (cell.adjacent === 0) stack.push(...neighbours(i, current.rows, current.cols));
  }
  current = finish(current, cells);
  return current;
}

export function toggleFlag(game: Game, index: number): Game {
  if (game.status === 'won' || game.status === 'lost') return game;
  const cell = game.cells[index];
  if (!cell || cell.state === 'revealed') return game;
  const cells = game.cells.slice();
  cells[index] = { ...cell, state: cell.state === 'flagged' ? 'hidden' : 'flagged' };
  return { ...game, cells };
}

/**
 * "Chording": on a revealed number whose flags are all placed, reveal every
 * other neighbour in one go.
 */
export function chord(game: Game, index: number): Game {
  if (game.status !== 'playing') return game;
  const cell = game.cells[index];
  if (!cell || cell.state !== 'revealed' || cell.adjacent === 0) return game;
  const around = neighbours(index, game.rows, game.cols);
  const flags = around.filter((n) => game.cells[n].state === 'flagged').length;
  if (flags !== cell.adjacent) return game;
  return around.reduce((g, n) => (g.cells[n].state === 'hidden' ? reveal(g, n) : g), game);
}

export function flagsLeft(game: Game): number {
  return game.mines - game.cells.filter((c) => c.state === 'flagged').length;
}
