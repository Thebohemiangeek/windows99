import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { appsById } from './apps/registry';
import { SHOW_WELCOME_KEY } from './apps/Welcome';
import { DesktopIcons } from './components/DesktopIcons';
import { StartMenu } from './components/StartMenu';
import { Taskbar } from './components/Taskbar';
import { Window } from './components/Window';
import { COMPACT_QUERY, useMediaQuery } from './hooks/useMediaQuery';
import { readStorage } from './hooks/useLocalStorage';
import { WMContext, viewportBounds, type WMContextValue } from './wm/context';
import { initialState, taskbarOrder, windowManager, type WMState } from './wm/windowManager';


function bootState(): WMState {
  if (!readStorage(SHOW_WELCOME_KEY, true)) return initialState;
  const welcome = appsById.welcome;
  return windowManager(initialState, {
    type: 'open',
    appId: welcome.id,
    title: welcome.title,
    size: welcome.size,
    minSize: welcome.minSize,
    singleton: true,
    bounds: viewportBounds(),
  });
}

function ShutDownScreen({ onRestart }: { onRestart: () => void }) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => ref.current?.focus(), []);
  return (
    <div className="shutdown" role="alertdialog" aria-labelledby="shutdown-text">
      <p id="shutdown-text">It’s now safe to turn off your computer.</p>
      <button ref={ref} type="button" className="shutdown-restart" onClick={onRestart}>
        Restart Windows 99
      </button>
    </div>
  );
}

export default function App() {
  const [state, dispatch] = useReducer(windowManager, undefined, bootState);
  const [startOpen, setStartOpen] = useState(false);
  const [shutDown, setShutDown] = useState(false);
  const startButtonRef = useRef<HTMLButtonElement>(null);
  const compact = useMediaQuery(COMPACT_QUERY);

  const openApp = useCallback((appId: string) => {
    const app = appsById[appId];
    if (!app) return;
    setStartOpen(false);
    dispatch({
      type: 'open',
      appId: app.id,
      title: app.title,
      size: app.size,
      minSize: app.minSize,
      singleton: app.singleton,
      bounds: viewportBounds(),
    });
  }, []);

  const closeStart = useCallback((restoreFocus: boolean) => {
    setStartOpen(false);
    if (restoreFocus) startButtonRef.current?.focus();
  }, []);

  // Global shortcuts. Alt+F4 and Alt+Tab belong to the OS, so Windows 99 uses
  // nearby keys that browsers leave alone.
  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!e.altKey || e.ctrlKey || e.metaKey) return;
      const focused = stateRef.current.focusedId;
      const handled = (() => {
        switch (e.code) {
          case 'KeyS':
            setStartOpen((open) => !open);
            return true;
          case 'KeyW':
            if (focused) dispatch({ type: 'close', id: focused });
            return Boolean(focused);
          case 'KeyM':
            if (focused) dispatch({ type: 'minimize', id: focused });
            return Boolean(focused);
          case 'Enter':
            if (focused) dispatch({ type: 'toggleMaximize', id: focused });
            return Boolean(focused);
          case 'BracketRight':
            dispatch({ type: 'cycleFocus', direction: 1 });
            return true;
          case 'BracketLeft':
            dispatch({ type: 'cycleFocus', direction: -1 });
            return true;
          default:
            return false;
        }
      })();
      if (handled) e.preventDefault();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // If the last window closes while it had focus, park focus on the Start button
  // rather than letting it fall back to <body>.
  useEffect(() => {
    if (state.focusedId === null && (document.activeElement === document.body || !document.activeElement)) {
      startButtonRef.current?.focus({ preventScroll: true });
    }
  }, [state.focusedId]);

  const ctx = useMemo<WMContextValue>(
    () => ({ state, dispatch, openApp, getBounds: viewportBounds, compact }),
    [state, openApp, compact],
  );

  if (shutDown) {
    return (
      <ShutDownScreen
        onRestart={() => {
          setShutDown(false);
          for (const id of state.zOrder) dispatch({ type: 'close', id });
          openApp('welcome');
        }}
      />
    );
  }

  return (
    <WMContext.Provider value={ctx}>
      <main className="desktop" aria-label="Windows 99 desktop">
        <h1 className="visually-hidden">Windows 99</h1>
        <DesktopIcons />
        <p id="wm-move-hint" className="visually-hidden">
          Use the arrow keys to move this window, Shift and arrow keys to resize it, and Enter to maximise.
        </p>
        {/* Stable DOM order (so focus is never lost to re-parenting); stacking comes from z-index. */}
        {taskbarOrder(state).map((win) => {
          const app = appsById[win.appId];
          const AppComponent = app.component;
          return (
            <Window
              key={win.id}
              win={win}
              icon={app.icon}
              focused={state.focusedId === win.id}
              zIndex={10 + state.zOrder.indexOf(win.id)}
            >
              <AppComponent windowId={win.id} />
            </Window>
          );
        })}
      </main>
      {startOpen && (
        <StartMenu
          onOpenApp={openApp}
          onShutDown={() => {
            setStartOpen(false);
            setShutDown(true);
          }}
          onClose={closeStart}
          startButtonRef={startButtonRef}
        />
      )}
      <Taskbar startOpen={startOpen} onToggleStart={() => setStartOpen((o) => !o)} startButtonRef={startButtonRef} />
    </WMContext.Provider>
  );
}
