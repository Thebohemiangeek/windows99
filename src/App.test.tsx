import { render, screen, within, act, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';
import { NOTEPAD_KEY } from './apps/Notepad';
import { SHOW_WELCOME_KEY } from './apps/Welcome';

// jsdom has no canvas; Paint only needs a context-shaped object to mount.
HTMLCanvasElement.prototype.getContext = vi.fn(() => ({
  fillRect: vi.fn(),
  getImageData: vi.fn(),
  putImageData: vi.fn(),
})) as unknown as typeof HTMLCanvasElement.prototype.getContext;

const desktop = () => screen.getByRole('list', { name: 'Desktop' });
const taskbar = () => screen.getByRole('navigation', { name: 'Open windows' });
const dialog = (name: RegExp | string) => screen.getByRole('dialog', { name });

beforeEach(() => {
  localStorage.clear();
});

describe('Windows 99 desktop', () => {
  it('boots with the Welcome window open and focused', () => {
    render(<App />);
    const welcome = dialog('Welcome to Windows 99');
    expect(welcome).toBeVisible();
    expect(welcome).toContainElement(document.activeElement as HTMLElement);
    expect(within(taskbar()).getByRole('button', { name: /Welcome/ })).toHaveAttribute('aria-pressed', 'true');
  });

  it('respects "show at startup" being switched off', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<App />);
    await user.click(screen.getByRole('checkbox', { name: /Show this window/ }));
    expect(localStorage.getItem(SHOW_WELCOME_KEY)).toBe('false');
    unmount();
    render(<App />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('opens apps from the desktop with the keyboard and focuses them', async () => {
    const user = userEvent.setup();
    render(<App />);
    within(desktop()).getByRole('button', { name: 'Notepad' }).focus();
    await user.keyboard('{Enter}');
    expect(dialog(/Notepad/)).toBeVisible();
    expect(screen.getByRole('textbox', { name: 'Note text' })).toHaveFocus();
  });

  it('opens apps with a mouse double-click but not a single click', async () => {
    const user = userEvent.setup();
    render(<App />);
    const icon = within(desktop()).getByRole('button', { name: 'Recycle Bin' });
    await user.click(icon);
    expect(screen.queryByRole('dialog', { name: 'Recycle Bin' })).not.toBeInTheDocument();
    await user.dblClick(icon);
    expect(dialog('Recycle Bin')).toBeVisible();
  });

  it('only ever opens one window per singleton app', async () => {
    const user = userEvent.setup();
    render(<App />);
    const icon = within(desktop()).getByRole('button', { name: 'My Projects' });
    await user.dblClick(icon);
    await user.dblClick(icon);
    expect(screen.getAllByRole('dialog', { name: 'My Projects' })).toHaveLength(1);
  });

  it('minimises from the title bar and restores from the taskbar', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Minimise Welcome to Windows 99' }));
    expect(screen.queryByRole('dialog', { name: 'Welcome to Windows 99' })).not.toBeInTheDocument();
    const task = within(taskbar()).getByRole('button', { name: /Welcome/ });
    expect(task).toHaveAttribute('aria-pressed', 'false');
    await user.click(task);
    expect(dialog('Welcome to Windows 99')).toBeVisible();
    expect(task).toHaveAttribute('aria-pressed', 'true');
  });

  it('closes windows from the title bar and moves focus to the Start button when none are left', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Close Welcome to Windows 99' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(within(taskbar()).queryAllByRole('button')).toHaveLength(0);
    expect(screen.getByRole('button', { name: 'Start' })).toHaveFocus();
  });

  it('supports the Alt+W, Alt+M and Alt+] shortcuts', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.dblClick(within(desktop()).getByRole('button', { name: 'Recycle Bin' }));
    await user.keyboard('{Alt>}m{/Alt}');
    expect(screen.queryByRole('dialog', { name: 'Recycle Bin' })).not.toBeInTheDocument();
    await user.keyboard('{Alt>}]{/Alt}');
    expect(dialog('Recycle Bin')).toBeVisible();
    await user.keyboard('{Alt>}w{/Alt}');
    expect(screen.queryByRole('dialog', { name: 'Recycle Bin' })).not.toBeInTheDocument();
    expect(dialog('Welcome to Windows 99')).toBeVisible();
  });

  it('moves a window with the arrow keys on its title bar', async () => {
    const user = userEvent.setup();
    render(<App />);
    const win = dialog('Welcome to Windows 99');
    const before = win.style.transform;
    const titleBar = win.querySelector<HTMLElement>('.title-bar')!;
    titleBar.focus();
    await user.keyboard('{ArrowRight}{ArrowDown}');
    expect(win.style.transform).not.toBe(before);
  });

  it('drags a window by its title bar', () => {
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame'] });
    render(<App />);
    const win = dialog('Welcome to Windows 99');
    const titleBar = win.querySelector<HTMLElement>('.title-bar')!;
    const [, x, y] = win.style.transform.match(/translate\((\d+)px, (\d+)px\)/)!.map(Number);
    fireEvent.pointerDown(titleBar, { button: 0, clientX: 200, clientY: 50, pointerId: 1 });
    fireEvent.pointerMove(titleBar, { clientX: 260, clientY: 90, pointerId: 1 });
    fireEvent.pointerUp(titleBar, { clientX: 260, clientY: 90, pointerId: 1 });
    expect(win.style.transform).toBe(`translate(${x + 60}px, ${y + 40}px)`);
    vi.useRealTimers();
  });
});

describe('Start menu', () => {
  it('opens with the keyboard, supports arrow navigation and closes with Escape', async () => {
    const user = userEvent.setup();
    render(<App />);
    const start = screen.getByRole('button', { name: 'Start' });
    start.focus();
    await user.keyboard('{Enter}');
    expect(start).toHaveAttribute('aria-expanded', 'true');
    const menu = screen.getByRole('menu', { name: 'Start' });
    const items = within(menu).getAllByRole('menuitem');
    expect(items[0]).toHaveFocus();
    await user.keyboard('{ArrowUp}');
    expect(items.at(-1)).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(start).toHaveFocus();
  });

  it('launches apps and links to the portfolio', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Start' }));
    expect(screen.getByRole('menuitem', { name: /citronred\.com/ })).toHaveAttribute(
      'href',
      'https://www.citronred.com/',
    );
    await user.click(screen.getByRole('menuitem', { name: 'Minesweeper' }));
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(dialog('Minesweeper')).toBeVisible();
  });

  it('shuts down and restarts', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Start' }));
    await user.click(screen.getByRole('menuitem', { name: /Shut Down/ }));
    expect(screen.getByText(/safe to turn off your computer/)).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Restart Windows 99' }));
    expect(dialog('Welcome to Windows 99')).toBeVisible();
  });
});

describe('Notepad', () => {
  it('persists text to localStorage', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<App />);
    await user.dblClick(within(desktop()).getByRole('button', { name: 'Notepad' }));
    const textarea = screen.getByRole('textbox', { name: 'Note text' });
    await user.clear(textarea);
    await user.type(textarea, 'Remember the milk');
    act(() => vi.advanceTimersByTime(1000));
    expect(JSON.parse(localStorage.getItem(NOTEPAD_KEY)!)).toBe('Remember the milk');
    vi.useRealTimers();
  });
});

describe('Minesweeper', () => {
  it('reveals cells and offers a fresh game', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.dblClick(within(desktop()).getByRole('button', { name: 'Minesweeper' }));
    const grid = screen.getByRole('grid', { name: /Minefield/ });
    const first = within(grid).getByRole('button', { name: 'Row 5, column 5, hidden' });
    await user.click(first);
    expect(within(grid).queryByRole('button', { name: 'Row 5, column 5, hidden' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'New game' }));
    expect(within(grid).getAllByRole('button', { name: /hidden$/ })).toHaveLength(81);
  });
});
