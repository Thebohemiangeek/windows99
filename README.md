# Windows 99

The version of Windows that never shipped: the Windows 95 desktop, reimagined for the modern web. Drag and resize windows, juggle them from the taskbar, play Minesweeper, doodle in Paint and leave yourself a note in Notepad that's still there next time.

**Live:** https://windows99-citronred.netlify.app

A UI experiment by [John Diaz](https://www.citronred.com/). Originally built in 2020, rebuilt in 2026.

## Features

- **A real window manager.** Windows open in a cascade, come to the front when you click them, and can be dragged, resized from the edges, minimised, maximised (double-click the title bar) and closed. Clicking the active window's taskbar button minimises it, just like 1995.
- **Taskbar and Start menu**, with a ticking clock and the vertical "Windows 99" banner.
- **Apps:**
  - *Welcome*: what this is, with the keyboard shortcuts.
  - *My Projects*: an Explorer-style list of John's work, linking to [citronred.com](https://www.citronred.com/).
  - *Notepad*: autosaves to `localStorage`, with word wrap, a line/column readout and "Save as .txt".
  - *Minesweeper*: beginner board, safe first click, chording, flags by right-click, long-press, F key or "Flag mode".
  - *Paint*: pencil, brush, airbrush, flood fill, eraser, three brush sizes, a 28-colour palette, undo (Ctrl+Z) and "Save as .png".
  - *Recycle Bin*: empty, because the 2020 dependencies are gone.
- **Keyboard accessible.** Every control is a real button or link with a visible focus ring. The Start menu follows the ARIA menu pattern (arrows, Home/End, type-ahead, Escape). Windows are labelled dialogs, and focus moves into a window when it opens and goes somewhere sensible when it closes. Minesweeper is a navigable grid.
- **Shortcuts.** Your OS keeps Alt+F4 and Alt+Tab, so Windows 99 has its own:

  | Keys | Action |
  | --- | --- |
  | Alt+S | Open or close the Start menu |
  | Alt+W | Close the active window |
  | Alt+M | Minimise the active window |
  | Alt+Enter | Maximise or restore the active window |
  | Alt+] / Alt+[ | Next / previous window |
  | Arrows on a title bar | Move the window (Shift+arrows resizes) |

- **Mobile first.** On phones and short landscape screens, windows open full-screen, desktop icons open with a single tap, and Minesweeper gets bigger cells plus long-press flagging.
- **Respects your settings.** Open/close animations only run without `prefers-reduced-motion`, and there is a Windows High Contrast (`forced-colors`) fallback.
- **Small and fast.** No UI kit and no runtime dependencies besides React. About 80 kB of JavaScript gzipped, all icons are inline SVG, and the page makes no font or image requests.

## Stack

- [React 19](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/), bundled with [Vite](https://vite.dev/)
- Hand-written CSS with custom properties for the 3D bevels (no styled-components, no react95)
- [Vitest](https://vitest.dev/) + [Testing Library](https://testing-library.com/) for unit and integration tests
- ESLint (typescript-eslint, react-hooks)
- Deployed on [Netlify](https://www.netlify.com/)

## Architecture

```
src/
  wm/windowManager.ts      Pure reducer: open/close/focus/z-order/minimise/maximise/move/resize/cycle
  wm/context.ts            React context + viewport bounds
  components/Window.tsx    Title bar, pointer drag & resize, keyboard move, focus management
  components/Taskbar.tsx   Start button, window buttons, clock
  components/StartMenu.tsx ARIA menu with roving focus
  apps/                    Welcome, Projects, Notepad, Paint, RecycleBin, minesweeper/ (pure rules + UI)
```

The window manager is a pure state machine with no React or DOM inside it, so stacking, focus hand-off and clamping (a window's title bar can never be dragged off screen) are covered by fast unit tests. Windows render in a stable DOM order and stack with `z-index`, so bringing one to the front never re-parents a node or steals keyboard focus.

## Running locally

Requires Node 22+.

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit + integration tests
npm run lint
npm run build      # type-check and build to dist/
npm run preview    # serve the production build
```

## History

Originally built in 2020 as a "Windows 95 redesign" UI experiment with Gatsby 2, styled-components, moment.js and the react95 component kit. It never got further than a taskbar, a Start button and a clock, and it was never deployed.

Rebuilt in 2026 from scratch with React 19, TypeScript and Vite. It keeps the original idea (the taskbar, the clock, the vertical Start menu banner) and adds a working desktop: a tested window manager, real apps, accessibility and a live deployment.

More of John's work: **[citronred.com](https://www.citronred.com/)**

## License

[MIT](./LICENSE) © 2020–2026 John Diaz
