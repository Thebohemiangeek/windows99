import { chord, flagsLeft, neighbours, newGame, placeMines, reveal, toggleFlag, type Game } from './logic';

/** Deterministic RNG so boards are reproducible. */
function seeded(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

/** Build a board from a picture: `*` is a mine, `.` is empty. */
function board(picture: string): Game {
  const rows = picture.trim().split('\n').map((r) => r.trim());
  const cols = rows[0].length;
  const flat = rows.join('');
  const mines = [...flat].filter((ch) => ch === '*').length;
  const game = newGame(rows.length, cols, mines);
  const cells = game.cells.map((c, i) => ({ ...c, mine: flat[i] === '*' }));
  cells.forEach((c, i) => {
    c.adjacent = neighbours(i, rows.length, cols).filter((n) => cells[n].mine).length;
  });
  return { ...game, cells, status: 'playing' };
}

describe('neighbours', () => {
  it('returns 3 for corners, 5 for edges and 8 inside', () => {
    expect(neighbours(0, 3, 3)).toHaveLength(3);
    expect(neighbours(1, 3, 3)).toHaveLength(5);
    expect(neighbours(4, 3, 3)).toHaveLength(8);
  });
});

describe('placeMines', () => {
  it('places the requested number of mines and keeps the first click area clear', () => {
    const game = placeMines(newGame(9, 9, 10), 40, seeded(1));
    expect(game.cells.filter((c) => c.mine)).toHaveLength(10);
    for (const i of [40, ...neighbours(40, 9, 9)]) expect(game.cells[i].mine).toBe(false);
    expect(game.status).toBe('playing');
  });

  it('still keeps the clicked cell safe on very dense boards', () => {
    const game = placeMines(newGame(3, 3, 8), 4, seeded(7));
    expect(game.cells[4].mine).toBe(false);
    expect(game.cells[4].adjacent).toBe(8);
  });
});

describe('reveal', () => {
  it('starts the game on the first click and never loses on it', () => {
    for (let seed = 1; seed < 30; seed++) {
      const game = reveal(newGame(9, 9, 10), 0, seeded(seed));
      expect(game.status === 'playing' || game.status === 'won').toBe(true);
    }
  });

  it('flood-fills empty regions', () => {
    const game = board(`
      ....
      ....
      ...*
    `);
    const next = reveal(game, 0);
    expect(next.cells.filter((c) => c.state === 'revealed')).toHaveLength(11);
    expect(next.status).toBe('won');
  });

  it('loses when a mine is revealed and shows every mine', () => {
    const game = board(`
      *..
      ...
      ..*
    `);
    const next = reveal(game, 0);
    expect(next.status).toBe('lost');
    expect(next.exploded).toBe(0);
    expect(next.cells[8].state).toBe('revealed');
  });

  it('ignores flagged cells and finished games', () => {
    const game = toggleFlag(board('*..'), 0);
    expect(reveal(game, 0)).toBe(game);
    const lost = reveal(board('*..'), 0);
    expect(reveal(lost, 2)).toBe(lost);
  });

  it('flags every mine automatically on a win', () => {
    const next = reveal(board('*.'), 1);
    expect(next.status).toBe('won');
    expect(next.cells[0].state).toBe('flagged');
  });
});

describe('flags and chording', () => {
  it('toggles flags and counts the remaining ones', () => {
    let game = board('*..');
    game = toggleFlag(game, 0);
    expect(game.cells[0].state).toBe('flagged');
    expect(flagsLeft(game)).toBe(0);
    game = toggleFlag(game, 0);
    expect(flagsLeft(game)).toBe(1);
  });

  it('cannot flag revealed cells', () => {
    const game = reveal(board('*...\n....'), 3);
    expect(toggleFlag(game, 3)).toBe(game);
  });

  it('chords: reveals the remaining neighbours once all flags are placed', () => {
    let game = board(`
      *..
      ...
      ..*
    `);
    game = reveal(game, 4); // centre shows "2"
    expect(chord(game, 4)).toBe(game); // no flags yet
    game = toggleFlag(game, 0);
    game = toggleFlag(game, 8);
    const next = chord(game, 4);
    expect(next.status).toBe('won');
  });

  it('chording with a wrong flag can still lose', () => {
    let game = board(`
      *..
      ...
      ...
    `);
    game = reveal(game, 4);
    game = toggleFlag(game, 2); // wrong cell
    expect(chord(game, 4).status).toBe('lost');
  });
});
