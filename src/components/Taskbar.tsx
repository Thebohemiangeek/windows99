import { useEffect, useState, type RefObject } from 'react';
import { appsById } from '../apps/registry';
import { useWM } from '../wm/context';
import { taskbarOrder } from '../wm/windowManager';
import { Icon } from './icons';

const timeFormat = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' });
const dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'full' });

function Clock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    // Tick on the minute boundary, then every minute.
    let interval: number | undefined;
    const timeout = window.setTimeout(() => {
      setNow(new Date());
      interval = window.setInterval(() => setNow(new Date()), 60_000);
    }, 60_000 - (Date.now() % 60_000));
    return () => {
      window.clearTimeout(timeout);
      window.clearInterval(interval);
    };
  }, []);
  return (
    <time className="tray-clock" dateTime={now.toISOString()} title={dateFormat.format(now)}>
      {timeFormat.format(now)}
    </time>
  );
}

interface TaskbarProps {
  startOpen: boolean;
  onToggleStart: () => void;
  startButtonRef: RefObject<HTMLButtonElement | null>;
}

export function Taskbar({ startOpen, onToggleStart, startButtonRef }: TaskbarProps) {
  const { state, dispatch } = useWM();
  const windows = taskbarOrder(state);

  return (
    <footer className="taskbar">
      <button
        ref={startButtonRef}
        type="button"
        className="start-button"
        aria-haspopup="menu"
        aria-expanded={startOpen}
        aria-controls={startOpen ? 'start-menu' : undefined}
        aria-keyshortcuts="Alt+S"
        data-pressed={startOpen || undefined}
        onClick={onToggleStart}
      >
        <Icon name="logo" size={20} />
        Start
      </button>
      <nav className="task-list" aria-label="Open windows">
        <ul>
          {windows.map((win) => {
            const active = state.focusedId === win.id && !win.minimized;
            return (
              <li key={win.id}>
                <button
                  type="button"
                  className="task-button"
                  aria-pressed={active}
                  title={win.title}
                  onClick={() => dispatch({ type: 'taskbarClick', id: win.id })}
                >
                  <Icon name={appsById[win.appId]?.icon ?? 'welcome'} size={16} />
                  <span className="task-label">{win.title}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="tray">
        <Clock />
      </div>
    </footer>
  );
}
