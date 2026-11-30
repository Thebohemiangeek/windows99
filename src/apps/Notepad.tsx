import { useEffect, useRef, useState } from 'react';
import { readStorage, useLocalStorage, writeStorage } from '../hooks/useLocalStorage';

export const NOTEPAD_KEY = 'w99:notepad';
const WRAP_KEY = 'w99:notepad-wrap';
const SAVE_DELAY = 400;

export const DEFAULT_NOTE = `Things to do in Windows 99
-------------------------
[x] Find the Start button
[ ] Beat Minesweeper on the first try
[ ] Draw a masterpiece in Paint

This note is saved in your browser as you type.
`;

type SaveStatus = 'saved' | 'saving' | 'unavailable';

export function Notepad() {
  const [text, setText] = useState(() => readStorage(NOTEPAD_KEY, DEFAULT_NOTE));
  const [status, setStatus] = useState<SaveStatus>('saved');
  const [wrap, setWrap] = useLocalStorage(WRAP_KEY, true);
  const [caret, setCaret] = useState({ line: 1, col: 1 });
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const firstRender = useRef(true);

  // Debounced autosave.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const timer = window.setTimeout(() => {
      setStatus(writeStorage(NOTEPAD_KEY, text) ? 'saved' : 'unavailable');
    }, SAVE_DELAY);
    return () => window.clearTimeout(timer);
  }, [text]);

  const updateCaret = () => {
    const el = textareaRef.current;
    if (!el) return;
    const before = el.value.slice(0, el.selectionStart);
    const lines = before.split('\n');
    setCaret({ line: lines.length, col: lines.at(-1)!.length + 1 });
  };

  const download = () => {
    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'notes.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  const clear = () => {
    setText('');
    setStatus('saving');
    textareaRef.current?.focus();
  };

  return (
    <div className="app-notepad">
      <div className="menu-bar" role="toolbar" aria-label="Notepad">
        <button type="button" className="menu-button" onClick={clear}>
          New
        </button>
        <button type="button" className="menu-button" onClick={download}>
          Save as .txt
        </button>
        <button type="button" className="menu-button" aria-pressed={wrap} onClick={() => setWrap(!wrap)}>
          Word wrap
        </button>
      </div>
      <textarea
        ref={textareaRef}
        className="notepad-text sunken"
        aria-label="Note text"
        spellCheck
        wrap={wrap ? 'soft' : 'off'}
        value={text}
        data-autofocus
        onChange={(e) => {
          setText(e.target.value);
          setStatus('saving');
          updateCaret();
        }}
        onSelect={updateCaret}
      />
      <p className="status-bar">
        <span>
          {status === 'saved' && 'Saved to this browser'}
          {status === 'saving' && 'Saving…'}
          {status === 'unavailable' && 'Storage unavailable: download to keep your note'}
        </span>
        <span>
          Ln {caret.line}, Col {caret.col}
        </span>
      </p>
    </div>
  );
}
