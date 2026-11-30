/**
 * Pure window-manager state machine.
 *
 * Everything that decides *where* a window is, *which* window is on top and
 * *which* window has focus lives here, free of React and the DOM, so it can be
 * unit tested exhaustively. Components only dispatch actions and render state.
 */

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Size {
  width: number;
  height: number;
}

export interface WindowState {
  id: string;
  appId: string;
  title: string;
  rect: Rect;
  minSize: Size;
  minimized: boolean;
  maximized: boolean;
}

export interface WMState {
  windows: Record<string, WindowState>;
  /** Stacking order, bottom first. The last entry is drawn on top. */
  zOrder: string[];
  focusedId: string | null;
  nextId: number;
}

export interface OpenOptions {
  appId: string;
  title: string;
  size: Size;
  minSize?: Size;
  /** Re-focus an existing window of the same app instead of opening another. */
  singleton?: boolean;
  bounds: Size;
}

export type WMAction =
  | ({ type: 'open' } & OpenOptions)
  | { type: 'close'; id: string }
  | { type: 'focus'; id: string }
  | { type: 'minimize'; id: string }
  | { type: 'toggleMaximize'; id: string }
  | { type: 'taskbarClick'; id: string }
  | { type: 'move'; id: string; x: number; y: number; bounds: Size }
  | { type: 'resize'; id: string; width: number; height: number; bounds: Size }
  | { type: 'cycleFocus'; direction: 1 | -1 }
  | { type: 'setTitle'; id: string; title: string };

/** How much of a window must stay on screen so it can always be grabbed back. */
export const GRAB_MARGIN = 96;
export const TITLE_BAR_HEIGHT = 28;
const CASCADE_STEP = 28;
const CASCADE_ORIGIN = { x: 112, y: 24 };
const DEFAULT_MIN_SIZE: Size = { width: 220, height: 140 };

export const initialState: WMState = {
  windows: {},
  zOrder: [],
  focusedId: null,
  nextId: 1,
};

/** Keep a window reachable: some of the title bar must remain inside `bounds`. */
export function clampPosition(rect: Rect, bounds: Size): Rect {
  const minX = Math.min(0, -(rect.width - GRAB_MARGIN));
  const maxX = Math.max(0, bounds.width - GRAB_MARGIN);
  const maxY = Math.max(0, bounds.height - TITLE_BAR_HEIGHT);
  return {
    ...rect,
    x: Math.round(Math.min(Math.max(rect.x, minX), maxX)),
    y: Math.round(Math.min(Math.max(rect.y, 0), maxY)),
  };
}

/** Respect the window's minimum size and never grow past the available area. */
export function clampSize(rect: Rect, minSize: Size, bounds: Size): Rect {
  const maxWidth = Math.max(minSize.width, bounds.width);
  const maxHeight = Math.max(minSize.height, bounds.height);
  return {
    ...rect,
    width: Math.round(Math.min(Math.max(rect.width, minSize.width), maxWidth)),
    height: Math.round(Math.min(Math.max(rect.height, minSize.height), maxHeight)),
  };
}

/** Topmost window that is not minimised, ignoring `excludeId`. */
export function topVisibleWindow(state: WMState, excludeId?: string): string | null {
  for (let i = state.zOrder.length - 1; i >= 0; i--) {
    const id = state.zOrder[i];
    if (id !== excludeId && !state.windows[id]?.minimized) return id;
  }
  return null;
}

export function cascadePosition(index: number, size: Size, bounds: Size): { x: number; y: number } {
  const slot = index % 8;
  let x = CASCADE_ORIGIN.x + slot * CASCADE_STEP;
  let y = CASCADE_ORIGIN.y + slot * CASCADE_STEP;
  if (x + size.width > bounds.width) x = Math.max(0, bounds.width - size.width);
  if (y + size.height > bounds.height) y = Math.max(0, bounds.height - size.height);
  return { x, y };
}

function bringToFront(zOrder: string[], id: string): string[] {
  return [...zOrder.filter((z) => z !== id), id];
}

function updateWindow(state: WMState, id: string, patch: Partial<WindowState>): WMState {
  const win = state.windows[id];
  if (!win) return state;
  return { ...state, windows: { ...state.windows, [id]: { ...win, ...patch } } };
}

export function windowManager(state: WMState, action: WMAction): WMState {
  switch (action.type) {
    case 'open': {
      if (action.singleton) {
        const existing = Object.values(state.windows).find((w) => w.appId === action.appId);
        if (existing) return windowManager(state, { type: 'focus', id: existing.id });
      }
      const id = `${action.appId}-${state.nextId}`;
      const minSize = action.minSize ?? DEFAULT_MIN_SIZE;
      const sized = clampSize({ x: 0, y: 0, ...action.size }, minSize, action.bounds);
      const position = cascadePosition(state.zOrder.length, sized, action.bounds);
      const win: WindowState = {
        id,
        appId: action.appId,
        title: action.title,
        rect: { ...sized, ...position },
        minSize,
        minimized: false,
        maximized: false,
      };
      return {
        windows: { ...state.windows, [id]: win },
        zOrder: [...state.zOrder, id],
        focusedId: id,
        nextId: state.nextId + 1,
      };
    }

    case 'close': {
      if (!state.windows[action.id]) return state;
      const windows = { ...state.windows };
      delete windows[action.id];
      const next: WMState = {
        ...state,
        windows,
        zOrder: state.zOrder.filter((id) => id !== action.id),
      };
      next.focusedId = state.focusedId === action.id ? topVisibleWindow(next) : state.focusedId;
      return next;
    }

    case 'focus': {
      const win = state.windows[action.id];
      if (!win) return state;
      const alreadyFocused =
        state.focusedId === action.id && !win.minimized && state.zOrder.at(-1) === action.id;
      if (alreadyFocused) return state;
      return {
        ...updateWindow(state, action.id, { minimized: false }),
        zOrder: bringToFront(state.zOrder, action.id),
        focusedId: action.id,
      };
    }

    case 'minimize': {
      if (!state.windows[action.id]) return state;
      const next = updateWindow(state, action.id, { minimized: true });
      return {
        ...next,
        focusedId:
          state.focusedId === action.id ? topVisibleWindow(next, action.id) : state.focusedId,
      };
    }

    case 'toggleMaximize': {
      const win = state.windows[action.id];
      if (!win) return state;
      return {
        ...updateWindow(state, action.id, { maximized: !win.maximized, minimized: false }),
        zOrder: bringToFront(state.zOrder, action.id),
        focusedId: action.id,
      };
    }

    case 'taskbarClick': {
      // Classic behaviour: clicking the active window's button minimises it.
      const win = state.windows[action.id];
      if (!win) return state;
      if (state.focusedId === action.id && !win.minimized) {
        return windowManager(state, { type: 'minimize', id: action.id });
      }
      return windowManager(state, { type: 'focus', id: action.id });
    }

    case 'move': {
      const win = state.windows[action.id];
      if (!win || win.maximized) return state;
      const rect = clampPosition({ ...win.rect, x: action.x, y: action.y }, action.bounds);
      if (rect.x === win.rect.x && rect.y === win.rect.y) return state;
      return updateWindow(state, action.id, { rect });
    }

    case 'resize': {
      const win = state.windows[action.id];
      if (!win || win.maximized) return state;
      const rect = clampSize(
        { ...win.rect, width: action.width, height: action.height },
        win.minSize,
        action.bounds,
      );
      if (rect.width === win.rect.width && rect.height === win.rect.height) return state;
      return updateWindow(state, action.id, { rect });
    }

    case 'cycleFocus': {
      // Alt+Tab style cycling through windows in taskbar order, restoring minimised ones.
      const ids = taskbarOrder(state).map((w) => w.id);
      if (ids.length === 0) return state;
      const current = state.focusedId ? ids.indexOf(state.focusedId) : -1;
      const start = current === -1 ? (action.direction === 1 ? -1 : 0) : current;
      const target = ids[(start + action.direction + ids.length) % ids.length];
      return windowManager(state, { type: 'focus', id: target });
    }

    case 'setTitle': {
      const win = state.windows[action.id];
      if (!win || win.title === action.title) return state;
      return updateWindow(state, action.id, { title: action.title });
    }

    default:
      return state;
  }
}

/** Windows in the order the taskbar shows them (opening order, not stacking order). */
export function taskbarOrder(state: WMState): WindowState[] {
  return Object.values(state.windows).sort(
    (a, b) => Number(a.id.split('-').at(-1)) - Number(b.id.split('-').at(-1)),
  );
}
