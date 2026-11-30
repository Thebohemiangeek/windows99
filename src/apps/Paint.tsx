import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactElement,
} from 'react';

type Tool = 'pencil' | 'brush' | 'spray' | 'fill' | 'eraser';

const PALETTE = [
  '#000000', '#808080', '#800000', '#808000', '#008000', '#008080', '#000080',
  '#800080', '#808040', '#004040', '#0080ff', '#004080', '#8000ff', '#804000',
  '#ffffff', '#c0c0c0', '#ff0000', '#ffff00', '#00ff00', '#00ffff', '#0000ff',
  '#ff00ff', '#ffff80', '#00ff80', '#80ffff', '#8080ff', '#ff0080', '#ff8040',
];

const COLOR_NAMES: Record<string, string> = {
  '#000000': 'Black', '#808080': 'Grey', '#800000': 'Maroon', '#808000': 'Olive', '#008000': 'Green',
  '#008080': 'Teal', '#000080': 'Navy', '#800080': 'Purple', '#808040': 'Khaki', '#004040': 'Dark slate',
  '#0080ff': 'Azure', '#004080': 'Denim', '#8000ff': 'Violet', '#804000': 'Brown', '#ffffff': 'White',
  '#c0c0c0': 'Silver', '#ff0000': 'Red', '#ffff00': 'Yellow', '#00ff00': 'Lime', '#00ffff': 'Cyan',
  '#0000ff': 'Blue', '#ff00ff': 'Magenta', '#ffff80': 'Pale yellow', '#00ff80': 'Spring green',
  '#80ffff': 'Pale cyan', '#8080ff': 'Periwinkle', '#ff0080': 'Rose', '#ff8040': 'Orange',
};

const TOOLS: { id: Tool; label: string; glyph: ReactElement }[] = [
  {
    id: 'pencil',
    label: 'Pencil',
    glyph: (
      <>
        <path d="M3 13l1-3 7-7 2 2-7 7z" fill="#ffd34d" stroke="#000" />
        <path d="M3 13l1-3 2 2z" fill="#000" />
      </>
    ),
  },
  {
    id: 'brush',
    label: 'Brush',
    glyph: (
      <>
        <path d="M14 2L8 9" stroke="#804000" strokeWidth="2" />
        <path d="M7 8c-2 0-4 2-4 6 3 0 5-1 6-3z" fill="#000080" />
      </>
    ),
  },
  {
    id: 'spray',
    label: 'Airbrush',
    glyph: (
      <>
        <rect x="8" y="6" width="5" height="9" fill="#c0c0c0" stroke="#000" />
        <rect x="9" y="3" width="3" height="3" fill="#000" />
        <path d="M2 2h1v1H2zM5 3h1v1H5zM3 5h1v1H3zM6 6h1v1H6zM2 8h1v1H2z" fill="#000" />
      </>
    ),
  },
  {
    id: 'fill',
    label: 'Fill with colour',
    glyph: (
      <>
        <path d="M3 8l5-5 6 6-5 5z" fill="#fff" stroke="#000" />
        <path d="M13 10c1 2 1 3 0 4-1-1-1-2 0-4z" fill="#0000ff" />
      </>
    ),
  },
  {
    id: 'eraser',
    label: 'Eraser',
    glyph: (
      <>
        <path d="M2 11l6-6 6 6-3 3H5z" fill="#ffb0c0" stroke="#000" />
        <path d="M5 8l6 6" stroke="#000" />
      </>
    ),
  },
];

const SIZES = [2, 5, 10];
const MAX_UNDO = 20;

function hexToRgba(hex: string): [number, number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 255];
}

/** Scanline flood fill on raw pixels. */
function floodFill(ctx: CanvasRenderingContext2D, x: number, y: number, hex: string) {
  const { width, height } = ctx.canvas;
  const image = ctx.getImageData(0, 0, width, height);
  const data = image.data;
  const at = (px: number, py: number) => (py * width + px) * 4;
  const start = at(x, y);
  const target = [data[start], data[start + 1], data[start + 2], data[start + 3]];
  const fill = hexToRgba(hex);
  if (target.every((v, i) => v === fill[i])) return;
  const matches = (i: number) =>
    data[i] === target[0] && data[i + 1] === target[1] && data[i + 2] === target[2] && data[i + 3] === target[3];

  const stack: [number, number][] = [[x, y]];
  while (stack.length) {
    const [sx, sy] = stack.pop()!;
    let lx = sx;
    while (lx > 0 && matches(at(lx - 1, sy))) lx--;
    let above = false;
    let below = false;
    for (let px = lx; px < width && matches(at(px, sy)); px++) {
      data.set(fill, at(px, sy));
      if (sy > 0) {
        const m = matches(at(px, sy - 1));
        if (m && !above) stack.push([px, sy - 1]);
        above = m;
      }
      if (sy < height - 1) {
        const m = matches(at(px, sy + 1));
        if (m && !below) stack.push([px, sy + 1]);
        below = m;
      }
    }
  }
  ctx.putImageData(image, 0, 0);
}

export function Paint() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const areaRef = useRef<HTMLDivElement>(null);
  const undoStack = useRef<ImageData[]>([]);
  const last = useRef<{ x: number; y: number } | null>(null);
  const [tool, setTool] = useState<Tool>('brush');
  const [color, setColor] = useState('#000000');
  const [size, setSize] = useState(5);
  const [canUndo, setCanUndo] = useState(false);

  const ctx = () => canvasRef.current?.getContext('2d', { willReadFrequently: true }) ?? null;

  // Size the canvas once, to fit the window it opened in, then keep it fixed like the real Paint.
  useEffect(() => {
    const canvas = canvasRef.current;
    const area = areaRef.current;
    const c = ctx();
    if (!canvas || !area || !c) return;
    canvas.width = Math.min(1200, Math.max(280, area.clientWidth - 16));
    canvas.height = Math.min(900, Math.max(200, area.clientHeight - 16));
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, canvas.width, canvas.height);
  }, []);

  const snapshot = () => {
    const c = ctx();
    if (!c) return;
    undoStack.current.push(c.getImageData(0, 0, c.canvas.width, c.canvas.height));
    if (undoStack.current.length > MAX_UNDO) undoStack.current.shift();
    setCanUndo(true);
  };

  const undo = useCallback(() => {
    const image = undoStack.current.pop();
    if (image) ctx()?.putImageData(image, 0, 0);
    setCanUndo(undoStack.current.length > 0);
  }, []);

  const toCanvas = (e: PointerEvent | ReactPointerEvent) => {
    const canvas = canvasRef.current!;
    const box = canvas.getBoundingClientRect();
    return {
      x: Math.floor(((e.clientX - box.left) / box.width) * canvas.width),
      y: Math.floor(((e.clientY - box.top) / box.height) * canvas.height),
    };
  };

  const strokeTo = (to: { x: number; y: number }) => {
    const c = ctx();
    if (!c) return;
    const from = last.current ?? to;
    const paint = tool === 'eraser' ? '#ffffff' : color;
    if (tool === 'spray') {
      c.fillStyle = paint;
      const radius = size * 2.5;
      for (let i = 0; i < size * 6; i++) {
        const angle = Math.random() * Math.PI * 2;
        const r = Math.random() * radius;
        c.fillRect(Math.round(to.x + Math.cos(angle) * r), Math.round(to.y + Math.sin(angle) * r), 1, 1);
      }
    } else {
      c.strokeStyle = paint;
      c.lineWidth = tool === 'pencil' ? 1 : tool === 'eraser' ? size * 2 : size;
      c.lineCap = tool === 'pencil' ? 'square' : 'round';
      c.lineJoin = 'round';
      c.beginPath();
      c.moveTo(from.x + 0.5, from.y + 0.5);
      c.lineTo(to.x + 0.5, to.y + 0.5);
      c.stroke();
    }
    last.current = to;
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    snapshot();
    const point = toCanvas(e);
    if (tool === 'fill') {
      const c = ctx();
      if (c) floodFill(c, point.x, point.y, color);
      return;
    }
    const canvas = e.currentTarget;
    canvas.setPointerCapture(e.pointerId);
    last.current = null;
    strokeTo(point);
    const onMove = (ev: PointerEvent) => {
      const events = ev.getCoalescedEvents?.() ?? [ev];
      for (const pe of events.length ? events : [ev]) strokeTo(toCanvas(pe));
    };
    const onUp = () => {
      last.current = null;
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
    };
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);
  };

  // Radio-group keyboard pattern: arrows move through the palette and select.
  const onSwatchKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = PALETTE[(PALETTE.indexOf(color) + step + PALETTE.length) % PALETTE.length];
    setColor(next);
    e.currentTarget.querySelector<HTMLButtonElement>(`[data-color="${next}"]`)?.focus();
  };

  const clear = () => {
    const c = ctx();
    if (!c) return;
    snapshot();
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, c.canvas.width, c.canvas.height);
  };

  const save = () => {
    canvasRef.current?.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'untitled.png';
      a.click();
      URL.revokeObjectURL(url);
    }, 'image/png');
  };

  return (
    <div
      className="app-paint"
      onKeyDown={(e) => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
          e.preventDefault();
          undo();
        }
      }}
    >
      <div className="menu-bar" role="toolbar" aria-label="Paint">
        <button type="button" className="menu-button" onClick={clear}>
          Clear
        </button>
        <button type="button" className="menu-button" onClick={undo} disabled={!canUndo} aria-keyshortcuts="Control+Z">
          Undo
        </button>
        <button type="button" className="menu-button" onClick={save}>
          Save as .png
        </button>
      </div>
      <div className="paint-main">
        <div className="paint-tools" role="group" aria-label="Tools">
          {TOOLS.map((t, i) => (
            <button
              key={t.id}
              type="button"
              className="tool-button"
              aria-pressed={tool === t.id}
              aria-label={t.label}
              title={t.label}
              data-autofocus={i === 1 ? true : undefined}
              onClick={() => setTool(t.id)}
            >
              <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
                {t.glyph}
              </svg>
            </button>
          ))}
          <div className="tool-sizes" role="group" aria-label="Brush size">
            {SIZES.map((s) => (
              <button
                key={s}
                type="button"
                className="size-button"
                aria-pressed={size === s}
                aria-label={`${s} pixel brush`}
                onClick={() => setSize(s)}
              >
                <span className="size-dot" style={{ width: s + 2, height: s + 2 }} aria-hidden="true" />
              </button>
            ))}
          </div>
        </div>
        <div className="paint-area" ref={areaRef}>
          <canvas
            ref={canvasRef}
            className="paint-canvas"
            data-tool={tool}
            role="img"
            aria-label="Drawing canvas"
            onPointerDown={onPointerDown}
          />
        </div>
      </div>
      <div className="paint-palette">
        <span className="current-colors" aria-hidden="true">
          <span className="current-color" style={{ background: color }} />
        </span>
        <div className="swatches" role="radiogroup" aria-label="Colour" onKeyDown={onSwatchKeyDown}>
          {PALETTE.map((hex) => (
            <button
              key={hex}
              type="button"
              role="radio"
              aria-checked={color === hex}
              tabIndex={color === hex ? 0 : -1}
              aria-label={COLOR_NAMES[hex]}
              title={COLOR_NAMES[hex]}
              className="swatch"
              data-color={hex}
              style={{ background: hex }}
              onClick={() => setColor(hex)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
