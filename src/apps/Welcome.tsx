import { useLocalStorage } from '../hooks/useLocalStorage';
import { useWM } from '../wm/context';

export const SHOW_WELCOME_KEY = 'w99:show-welcome';

const shortcuts: [string, string][] = [
  ['Alt + S', 'Open or close the Start menu'],
  ['Alt + W', 'Close the active window'],
  ['Alt + M', 'Minimise the active window'],
  ['Alt + Enter', 'Maximise or restore the active window'],
  ['Alt + ] / Alt + [', 'Switch to the next / previous window'],
  ['Arrow keys on a title bar', 'Move the window (Shift + arrows resizes)'],
  ['Escape', 'Close the Start menu'],
];

export function Welcome() {
  const { openApp } = useWM();
  const [showAtStartup, setShowAtStartup] = useLocalStorage(SHOW_WELCOME_KEY, true);

  return (
    <div className="app-welcome">
      <div className="welcome-scroll sunken" tabIndex={0} aria-label="Welcome text" data-autofocus>
        <h3 className="welcome-heading">
          Welcome to <b>Windows</b>
          <span className="welcome-99">99</span>
        </h3>
        <p>
          The version of Windows that never shipped: the 1995 desktop, rebuilt on today’s web platform. Drag
          windows by their title bars, resize them from the edges, play a round of Minesweeper, doodle in Paint, or
          leave yourself a note in Notepad. It will still be there next time.
        </p>
        <div className="welcome-actions">
          <button type="button" className="btn" onClick={() => openApp('projects')}>
            Browse my projects
          </button>
          <button type="button" className="btn" onClick={() => openApp('minesweeper')}>
            Play Minesweeper
          </button>
        </div>

        <h4>Keyboard shortcuts</h4>
        <table className="shortcuts">
          <caption className="visually-hidden">Keyboard shortcuts</caption>
          <tbody>
            {shortcuts.map(([keys, action]) => (
              <tr key={keys}>
                <th scope="row">
                  <kbd>{keys}</kbd>
                </th>
                <td>{action}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="hint">
          Alt + F4 and Alt + Tab belong to your real operating system, so Windows 99 politely uses its own keys.
        </p>

        <h4>About this build</h4>
        <p>
          Originally built in 2020 as a UI experiment with Gatsby, styled-components and react95. Rebuilt in 2026
          with React 19, TypeScript and Vite: a hand-written, unit-tested window manager and no UI kit. Made by{' '}
          <a href="https://www.citronred.com/" target="_blank" rel="noopener noreferrer">
            John Diaz<span className="visually-hidden"> (opens in a new tab)</span>
          </a>
          .{' '}
          <a href="https://github.com/Thebohemiangeek/windows99" target="_blank" rel="noopener noreferrer">
            Source on GitHub<span className="visually-hidden"> (opens in a new tab)</span>
          </a>
          .
        </p>
      </div>
      <label className="checkbox">
        <input type="checkbox" checked={showAtStartup} onChange={(e) => setShowAtStartup(e.target.checked)} />
        Show this window when Windows 99 starts
      </label>
    </div>
  );
}
