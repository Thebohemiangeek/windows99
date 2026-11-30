import {
  GRAB_MARGIN,
  TITLE_BAR_HEIGHT,
  clampPosition,
  clampSize,
  initialState,
  taskbarOrder,
  topVisibleWindow,
  windowManager,
  type WMAction,
  type WMState,
} from './windowManager';

const bounds = { width: 1280, height: 760 };

function open(state: WMState, appId: string, extra: Partial<Extract<WMAction, { type: 'open' }>> = {}) {
  return windowManager(state, {
    type: 'open',
    appId,
    title: appId,
    size: { width: 400, height: 300 },
    bounds,
    ...extra,
  });
}

function openMany(...appIds: string[]) {
  return appIds.reduce((s, appId) => open(s, appId), initialState);
}

describe('open', () => {
  it('creates a focused window on top of the stack', () => {
    const state = open(initialState, 'notepad');
    expect(state.zOrder).toEqual(['notepad-1']);
    expect(state.focusedId).toBe('notepad-1');
    expect(state.windows['notepad-1']).toMatchObject({
      appId: 'notepad',
      minimized: false,
      maximized: false,
      rect: { width: 400, height: 300 },
    });
  });

  it('cascades new windows so they never open exactly on top of each other', () => {
    const state = openMany('a', 'b');
    const a = state.windows['a-1'].rect;
    const b = state.windows['b-2'].rect;
    expect(b.x).toBeGreaterThan(a.x);
    expect(b.y).toBeGreaterThan(a.y);
  });

  it('re-focuses the existing window for singleton apps', () => {
    let state = open(initialState, 'projects', { singleton: true });
    state = open(state, 'notepad');
    state = windowManager(state, { type: 'minimize', id: 'projects-1' });
    state = open(state, 'projects', { singleton: true });
    expect(Object.keys(state.windows)).toHaveLength(2);
    expect(state.focusedId).toBe('projects-1');
    expect(state.windows['projects-1'].minimized).toBe(false);
    expect(state.zOrder.at(-1)).toBe('projects-1');
  });

  it('allows several instances of non-singleton apps', () => {
    const state = openMany('notepad', 'notepad');
    expect(Object.keys(state.windows)).toEqual(['notepad-1', 'notepad-2']);
  });

  it('shrinks windows that are larger than the screen and keeps them on screen', () => {
    const small = { width: 360, height: 500 };
    const state = windowManager(initialState, {
      type: 'open',
      appId: 'paint',
      title: 'Paint',
      size: { width: 900, height: 900 },
      minSize: { width: 200, height: 150 },
      bounds: small,
    });
    const rect = state.windows['paint-1'].rect;
    expect(rect.width).toBe(360);
    expect(rect.height).toBe(500);
    expect(rect.x).toBe(0);
    expect(rect.y).toBe(0);
  });
});

describe('focus and z-order', () => {
  it('brings a window to the front and focuses it', () => {
    let state = openMany('a', 'b', 'c');
    state = windowManager(state, { type: 'focus', id: 'a-1' });
    expect(state.zOrder).toEqual(['b-2', 'c-3', 'a-1']);
    expect(state.focusedId).toBe('a-1');
  });

  it('returns the same state object when focusing the already focused window', () => {
    const state = openMany('a', 'b');
    expect(windowManager(state, { type: 'focus', id: 'b-2' })).toBe(state);
  });

  it('ignores unknown ids', () => {
    const state = openMany('a');
    for (const type of ['focus', 'close', 'minimize', 'toggleMaximize', 'taskbarClick'] as const) {
      expect(windowManager(state, { type, id: 'nope' })).toBe(state);
    }
  });
});

describe('close', () => {
  it('removes the window and focuses the next visible one below it', () => {
    let state = openMany('a', 'b', 'c');
    state = windowManager(state, { type: 'minimize', id: 'b-2' });
    state = windowManager(state, { type: 'focus', id: 'c-3' });
    state = windowManager(state, { type: 'close', id: 'c-3' });
    expect(state.windows['c-3']).toBeUndefined();
    expect(state.zOrder).toEqual(['a-1', 'b-2']);
    expect(state.focusedId).toBe('a-1');
  });

  it('keeps focus where it was when closing a background window', () => {
    let state = openMany('a', 'b');
    state = windowManager(state, { type: 'close', id: 'a-1' });
    expect(state.focusedId).toBe('b-2');
  });

  it('leaves nothing focused when the last window closes', () => {
    let state = openMany('a');
    state = windowManager(state, { type: 'close', id: 'a-1' });
    expect(state.focusedId).toBeNull();
    expect(state.zOrder).toEqual([]);
  });
});

describe('minimize, maximize and the taskbar', () => {
  it('minimising passes focus to the topmost visible window', () => {
    let state = openMany('a', 'b');
    state = windowManager(state, { type: 'minimize', id: 'b-2' });
    expect(state.windows['b-2'].minimized).toBe(true);
    expect(state.focusedId).toBe('a-1');
  });

  it('clicking the active window on the taskbar minimises it, clicking again restores it', () => {
    let state = openMany('a', 'b');
    state = windowManager(state, { type: 'taskbarClick', id: 'b-2' });
    expect(state.windows['b-2'].minimized).toBe(true);
    expect(state.focusedId).toBe('a-1');
    state = windowManager(state, { type: 'taskbarClick', id: 'b-2' });
    expect(state.windows['b-2'].minimized).toBe(false);
    expect(state.focusedId).toBe('b-2');
  });

  it('clicking a background window on the taskbar focuses it', () => {
    let state = openMany('a', 'b');
    state = windowManager(state, { type: 'taskbarClick', id: 'a-1' });
    expect(state.focusedId).toBe('a-1');
    expect(state.windows['a-1'].minimized).toBe(false);
  });

  it('toggles maximised state and focuses the window', () => {
    let state = openMany('a', 'b');
    state = windowManager(state, { type: 'toggleMaximize', id: 'a-1' });
    expect(state.windows['a-1'].maximized).toBe(true);
    expect(state.focusedId).toBe('a-1');
    state = windowManager(state, { type: 'toggleMaximize', id: 'a-1' });
    expect(state.windows['a-1'].maximized).toBe(false);
  });

  it('topVisibleWindow skips minimised windows', () => {
    let state = openMany('a', 'b');
    state = windowManager(state, { type: 'minimize', id: 'b-2' });
    expect(topVisibleWindow(state)).toBe('a-1');
    expect(topVisibleWindow(state, 'a-1')).toBeNull();
  });
});

describe('move and resize', () => {
  it('moves a window', () => {
    let state = openMany('a');
    state = windowManager(state, { type: 'move', id: 'a-1', x: 300, y: 200, bounds });
    expect(state.windows['a-1'].rect).toMatchObject({ x: 300, y: 200 });
  });

  it('never lets the title bar leave the screen', () => {
    let state = openMany('a');
    state = windowManager(state, { type: 'move', id: 'a-1', x: -5000, y: -50, bounds });
    expect(state.windows['a-1'].rect.x).toBe(-(400 - GRAB_MARGIN));
    expect(state.windows['a-1'].rect.y).toBe(0);
    state = windowManager(state, { type: 'move', id: 'a-1', x: 5000, y: 5000, bounds });
    expect(state.windows['a-1'].rect.x).toBe(bounds.width - GRAB_MARGIN);
    expect(state.windows['a-1'].rect.y).toBe(bounds.height - TITLE_BAR_HEIGHT);
  });

  it('does not move or resize maximised windows', () => {
    let state = openMany('a');
    state = windowManager(state, { type: 'toggleMaximize', id: 'a-1' });
    const before = state;
    state = windowManager(state, { type: 'move', id: 'a-1', x: 1, y: 1, bounds });
    state = windowManager(state, { type: 'resize', id: 'a-1', width: 900, height: 600, bounds });
    expect(state).toBe(before);
  });

  it('enforces the minimum size when resizing', () => {
    let state = open(initialState, 'a', { minSize: { width: 300, height: 200 } });
    state = windowManager(state, { type: 'resize', id: 'a-1', width: 10, height: 10, bounds });
    expect(state.windows['a-1'].rect).toMatchObject({ width: 300, height: 200 });
  });

  it('rounds sub-pixel pointer positions', () => {
    let state = openMany('a');
    state = windowManager(state, { type: 'move', id: 'a-1', x: 10.6, y: 20.2, bounds });
    expect(state.windows['a-1'].rect).toMatchObject({ x: 11, y: 20 });
  });
});

describe('cycleFocus', () => {
  it('walks forwards and backwards through windows in taskbar order, wrapping around', () => {
    let state = openMany('a', 'b', 'c');
    state = windowManager(state, { type: 'cycleFocus', direction: 1 });
    expect(state.focusedId).toBe('a-1');
    state = windowManager(state, { type: 'cycleFocus', direction: 1 });
    expect(state.focusedId).toBe('b-2');
    state = windowManager(state, { type: 'cycleFocus', direction: -1 });
    state = windowManager(state, { type: 'cycleFocus', direction: -1 });
    expect(state.focusedId).toBe('c-3');
  });

  it('restores a minimised window when cycling onto it', () => {
    let state = openMany('a', 'b');
    state = windowManager(state, { type: 'minimize', id: 'a-1' });
    state = windowManager(state, { type: 'cycleFocus', direction: -1 });
    expect(state.focusedId).toBe('a-1');
    expect(state.windows['a-1'].minimized).toBe(false);
  });

  it('does nothing without windows', () => {
    expect(windowManager(initialState, { type: 'cycleFocus', direction: 1 })).toBe(initialState);
  });
});

describe('helpers', () => {
  it('taskbarOrder keeps opening order regardless of stacking', () => {
    let state = openMany('a', 'b', 'c');
    state = windowManager(state, { type: 'focus', id: 'a-1' });
    expect(taskbarOrder(state).map((w) => w.id)).toEqual(['a-1', 'b-2', 'c-3']);
  });

  it('setTitle renames a window', () => {
    let state = openMany('notepad');
    state = windowManager(state, { type: 'setTitle', id: 'notepad-1', title: 'notes.txt' });
    expect(state.windows['notepad-1'].title).toBe('notes.txt');
  });

  it('clampSize never exceeds the available area', () => {
    const rect = clampSize({ x: 0, y: 0, width: 5000, height: 5000 }, { width: 100, height: 100 }, bounds);
    expect(rect).toMatchObject({ width: bounds.width, height: bounds.height });
  });

  it('clampPosition handles windows wider than the screen', () => {
    const rect = clampPosition({ x: 50, y: 50, width: 2000, height: 300 }, { width: 400, height: 400 });
    expect(rect.x).toBe(50);
  });
});
