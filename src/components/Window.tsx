import { useEffect, useRef, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { useWM } from '../wm/context';
import type { WindowState } from '../wm/windowManager';
import { Icon, type IconName } from './icons';

interface WindowProps {
  win: WindowState;
  icon: IconName;
  focused: boolean;
  zIndex: number;
  children: ReactNode;
}

type Edge = 'e' | 's' | 'se';

const KEY_STEP = 16;

/** Track a pointer drag from `event` and call `onDelta` with the distance moved. */
function trackPointer(event: ReactPointerEvent<HTMLElement>, onDelta: (dx: number, dy: number) => void) {
  const target = event.currentTarget;
  const startX = event.clientX;
  const startY = event.clientY;
  const pointerId = event.pointerId;
  target.setPointerCapture?.(pointerId);
  let frame = 0;
  let last: PointerEvent | null = null;

  const onMove = (e: PointerEvent) => {
    last = e;
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (last) onDelta(last.clientX - startX, last.clientY - startY);
    });
  };
  const onEnd = () => {
    if (frame) cancelAnimationFrame(frame);
    if (last) onDelta(last.clientX - startX, last.clientY - startY);
    target.releasePointerCapture?.(pointerId);
    target.removeEventListener('pointermove', onMove);
    target.removeEventListener('pointerup', onEnd);
    target.removeEventListener('pointercancel', onEnd);
    document.body.classList.remove('is-dragging');
  };
  target.addEventListener('pointermove', onMove);
  target.addEventListener('pointerup', onEnd);
  target.addEventListener('pointercancel', onEnd);
  document.body.classList.add('is-dragging');
}

export function Window({ win, icon, focused, zIndex, children }: WindowProps) {
  const { dispatch, getBounds, compact } = useWM();
  const ref = useRef<HTMLElement>(null);
  const maximized = win.maximized || compact;
  const titleId = `${win.id}-title`;
  const { id, rect } = win;

  // When the window manager focuses this window (opened, restored, cycled to),
  // move keyboard focus into it unless focus is already somewhere inside.
  useEffect(() => {
    const el = ref.current;
    if (!focused || win.minimized || !el || el.contains(document.activeElement)) return;
    const preferred = el.querySelector<HTMLElement>('[data-autofocus]');
    (preferred ?? el).focus({ preventScroll: true });
  }, [focused, win.minimized]);

  const focusSelf = () => dispatch({ type: 'focus', id });

  const startMove = (event: ReactPointerEvent<HTMLElement>) => {
    if (event.button !== 0 || maximized) return;
    if ((event.target as HTMLElement).closest('button')) return;
    event.preventDefault();
    const origin = { x: rect.x, y: rect.y };
    trackPointer(event, (dx, dy) =>
      dispatch({ type: 'move', id, x: origin.x + dx, y: origin.y + dy, bounds: getBounds() }),
    );
  };

  const startResize = (edge: Edge) => (event: ReactPointerEvent<HTMLElement>) => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    const origin = { width: rect.width, height: rect.height };
    trackPointer(event, (dx, dy) =>
      dispatch({
        type: 'resize',
        id,
        width: edge === 's' ? origin.width : origin.width + dx,
        height: edge === 'e' ? origin.height : origin.height + dy,
        bounds: getBounds(),
      }),
    );
  };

  // Keyboard alternative to dragging: arrows move, Shift+arrows resize.
  const onTitleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.target !== event.currentTarget) return;
    const delta: Record<string, [number, number]> = {
      ArrowLeft: [-KEY_STEP, 0],
      ArrowRight: [KEY_STEP, 0],
      ArrowUp: [0, -KEY_STEP],
      ArrowDown: [0, KEY_STEP],
    };
    if (event.key === 'Enter') {
      event.preventDefault();
      dispatch({ type: 'toggleMaximize', id });
      return;
    }
    const step = delta[event.key];
    if (!step || maximized) return;
    event.preventDefault();
    const [dx, dy] = step;
    if (event.shiftKey) {
      dispatch({ type: 'resize', id, width: rect.width + dx, height: rect.height + dy, bounds: getBounds() });
    } else {
      dispatch({ type: 'move', id, x: rect.x + dx, y: rect.y + dy, bounds: getBounds() });
    }
  };

  const style = maximized
    ? { zIndex }
    : { zIndex, width: rect.width, height: rect.height, transform: `translate(${rect.x}px, ${rect.y}px)` };

  return (
    <section
      ref={ref}
      className="window"
      role="dialog"
      aria-modal="false"
      aria-labelledby={titleId}
      data-focused={focused || undefined}
      data-maximized={maximized || undefined}
      hidden={win.minimized}
      tabIndex={-1}
      style={style}
      onPointerDownCapture={focusSelf}
      onFocusCapture={focusSelf}
    >
      <header
        className="title-bar"
        tabIndex={0}
        aria-describedby="wm-move-hint"
        aria-labelledby={titleId}
        onPointerDown={startMove}
        onDoubleClick={(e) => {
          if (!compact && !(e.target as HTMLElement).closest('button')) dispatch({ type: 'toggleMaximize', id });
        }}
        onKeyDown={onTitleKeyDown}
      >
        <Icon name={icon} size={16} className="title-icon" />
        <h2 id={titleId} className="title-text">
          {win.title}
        </h2>
        <div className="title-controls">
          <button
            type="button"
            className="title-button"
            aria-label={`Minimise ${win.title}`}
            onClick={() => dispatch({ type: 'minimize', id })}
          >
            <span className="glyph glyph-min" aria-hidden="true" />
          </button>
          {!compact && (
            <button
              type="button"
              className="title-button"
              aria-label={`${win.maximized ? 'Restore' : 'Maximise'} ${win.title}`}
              onClick={() => dispatch({ type: 'toggleMaximize', id })}
            >
              <span className={`glyph ${win.maximized ? 'glyph-restore' : 'glyph-max'}`} aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            className="title-button title-close"
            aria-label={`Close ${win.title}`}
            onClick={() => dispatch({ type: 'close', id })}
          >
            <span className="glyph glyph-close" aria-hidden="true" />
          </button>
        </div>
      </header>
      <div className="window-body">{children}</div>
      {!maximized && (
        <>
          <div className="resize-handle resize-e" aria-hidden="true" onPointerDown={startResize('e')} />
          <div className="resize-handle resize-s" aria-hidden="true" onPointerDown={startResize('s')} />
          <div className="resize-handle resize-se" aria-hidden="true" onPointerDown={startResize('se')} />
        </>
      )}
    </section>
  );
}
