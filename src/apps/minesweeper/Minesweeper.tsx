import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { chord, flagsLeft, newGame, reveal, toggleFlag, type Cell, type Game } from './logic';

const ROWS = 9;
const COLS = 9;
const MINES = 10;
const LONG_PRESS_MS = 450;

function Lcd({ value, label }: { value: number; label: string }) {
  const clamped = Math.max(-99, Math.min(999, value));
  const text = clamped < 0 ? `-${String(-clamped).padStart(2, '0')}` : String(clamped).padStart(3, '0');
  return (
    <span className="lcd" role="img" aria-label={`${label}: ${clamped}`}>
      {text}
    </span>
  );
}

function Face({ status, pressing }: { status: Game['status']; pressing: boolean }) {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="10" fill="#ffff00" stroke="#000" />
      {status === 'won' ? (
        <path d="M5 9h6v2H5zM13 9h6v2h-6zM11 9.5h2" stroke="#000" fill="#000" />
      ) : status === 'lost' ? (
        <path d="M7 7l3 3M10 7l-3 3M14 7l3 3M17 7l-3 3" stroke="#000" strokeWidth="1.5" />
      ) : (
        <>
          <circle cx="8.5" cy="9" r="1.3" />
          <circle cx="15.5" cy="9" r="1.3" />
        </>
      )}
      {pressing && status === 'playing' ? (
        <circle cx="12" cy="16" r="2.2" fill="none" stroke="#000" strokeWidth="1.4" />
      ) : status === 'lost' ? (
        <path d="M7.5 17.5q4.5-4 9 0" fill="none" stroke="#000" strokeWidth="1.4" />
      ) : (
        <path d="M7.5 14.5q4.5 4 9 0" fill="none" stroke="#000" strokeWidth="1.4" />
      )}
    </svg>
  );
}

function describe(cell: Cell, row: number, col: number): string {
  const where = `Row ${row + 1}, column ${col + 1}`;
  if (cell.state === 'flagged') return `${where}, flagged`;
  if (cell.state === 'hidden') return `${where}, hidden`;
  if (cell.mine) return `${where}, mine`;
  if (cell.adjacent === 0) return `${where}, empty`;
  return `${where}, ${cell.adjacent} ${cell.adjacent === 1 ? 'mine' : 'mines'} nearby`;
}

export function Minesweeper() {
  const [game, setGame] = useState(() => newGame(ROWS, COLS, MINES));
  const [seconds, setSeconds] = useState(0);
  const [cursor, setCursor] = useState(0);
  const [flagMode, setFlagMode] = useState(false);
  const [pressing, setPressing] = useState(false);
  const gridRef = useRef<HTMLDivElement>(null);
  const longPress = useRef<{ timer: number; fired: boolean } | null>(null);

  useEffect(() => {
    if (game.status !== 'playing') return;
    const timer = window.setInterval(() => setSeconds((s) => Math.min(999, s + 1)), 1000);
    return () => window.clearInterval(timer);
  }, [game.status]);

  const restart = () => {
    setGame(newGame(ROWS, COLS, MINES));
    setSeconds(0);
  };

  const primary = (index: number) => {
    setGame((g) => {
      if (flagMode && g.cells[index].state !== 'revealed') return toggleFlag(g, index);
      return g.cells[index].state === 'revealed' ? chord(g, index) : reveal(g, index);
    });
  };
  const flag = (index: number) => setGame((g) => toggleFlag(g, index));

  const focusCell = (index: number) => {
    setCursor(index);
    gridRef.current?.querySelector<HTMLButtonElement>(`[data-index="${index}"]`)?.focus();
  };

  const onGridKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const row = Math.floor(cursor / COLS);
    const col = cursor % COLS;
    const moves: Record<string, number> = {
      ArrowUp: row > 0 ? cursor - COLS : cursor,
      ArrowDown: row < ROWS - 1 ? cursor + COLS : cursor,
      ArrowLeft: col > 0 ? cursor - 1 : cursor,
      ArrowRight: col < COLS - 1 ? cursor + 1 : cursor,
      Home: row * COLS,
      End: row * COLS + COLS - 1,
    };
    if (e.key in moves) {
      e.preventDefault();
      focusCell(moves[e.key]);
    } else if (e.key === 'f' || e.key === 'F') {
      e.preventDefault();
      flag(cursor);
    }
  };

  const announcement =
    game.status === 'won'
      ? `You cleared the minefield in ${seconds} seconds!`
      : game.status === 'lost'
        ? 'Boom! You hit a mine. Press the face button to try again.'
        : '';

  return (
    <div className="app-minesweeper">
      <div className="mines-header sunken">
        <Lcd value={flagsLeft(game)} label="Mines left" />
        <button type="button" className="face-button" aria-label="New game" onClick={restart}>
          <Face status={game.status} pressing={pressing} />
        </button>
        <Lcd value={seconds} label="Seconds" />
      </div>
      <div
        ref={gridRef}
        className="mines-grid sunken"
        role="grid"
        aria-label="Minefield, 9 by 9, 10 mines"
        aria-describedby="mines-help"
        style={{ gridTemplateColumns: `repeat(${COLS}, 1fr)` }}
        onKeyDown={onGridKeyDown}
        onPointerDown={() => setPressing(true)}
        onPointerUp={() => setPressing(false)}
        onPointerLeave={() => setPressing(false)}
      >
        {Array.from({ length: ROWS }, (_, row) => (
          <div role="row" key={row} className="mines-row">
            {Array.from({ length: COLS }, (_, col) => {
              const index = row * COLS + col;
              const cell = game.cells[index];
              return (
                <div role="gridcell" key={col} className="mines-gridcell">
                  <button
                    type="button"
                    data-index={index}
                    data-autofocus={index === cursor ? true : undefined}
                    tabIndex={index === cursor ? 0 : -1}
                    className="mine-cell"
                    data-state={cell.state}
                    data-n={cell.state === 'revealed' && !cell.mine ? cell.adjacent : undefined}
                    data-mine={cell.state === 'revealed' && cell.mine ? true : undefined}
                    data-exploded={game.exploded === index || undefined}
                    data-wrong={game.status === 'lost' && cell.state === 'flagged' && !cell.mine ? true : undefined}
                    aria-label={describe(cell, row, col)}
                    onFocus={() => setCursor(index)}
                    onClick={() => {
                      if (longPress.current?.fired) {
                        longPress.current = null;
                        return;
                      }
                      primary(index);
                    }}
                    onDoubleClick={() => setGame((g) => chord(g, index))}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      if (!longPress.current?.fired) flag(index);
                    }}
                    onPointerDown={(e) => {
                      longPress.current = null;
                      if (e.pointerType === 'mouse') return;
                      const state = { fired: false, timer: 0 };
                      state.timer = window.setTimeout(() => {
                        state.fired = true;
                        flag(index);
                        navigator.vibrate?.(15);
                      }, LONG_PRESS_MS);
                      longPress.current = state;
                    }}
                    onPointerUp={() => window.clearTimeout(longPress.current?.timer)}
                    onPointerCancel={() => window.clearTimeout(longPress.current?.timer)}
                  >
                    {cell.state === 'flagged' ? (
                      <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
                        <path d="M8 2v10" stroke="#000" strokeWidth="1.5" />
                        <path d="M8 2L3 5l5 3z" fill="#e00000" />
                        <path d="M4 13h8v2H4z" fill="#000" />
                      </svg>
                    ) : cell.state === 'revealed' && cell.mine ? (
                      <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
                        <path d="M8 1v14M1 8h14M3 3l10 10M13 3L3 13" stroke="#000" strokeWidth="1.3" />
                        <circle cx="8" cy="8" r="4.5" fill="#000" />
                        <rect x="6" y="6" width="2" height="2" fill="#fff" />
                      </svg>
                    ) : cell.state === 'revealed' && cell.adjacent > 0 ? (
                      cell.adjacent
                    ) : null}
                  </button>
                </div>
              );
            })}
          </div>
        ))}
      </div>
      <div className="mines-footer">
        <button type="button" className="btn btn-small" aria-pressed={flagMode} onClick={() => setFlagMode((f) => !f)}>
          Flag mode
        </button>
        <p id="mines-help" className="mines-help">
          Right-click, long-press or press F to flag.
        </p>
      </div>
      <p className="visually-hidden" role="status">
        {announcement}
      </p>
    </div>
  );
}
