import { useRef, type KeyboardEvent } from 'react';
import { apps } from '../apps/registry';
import { useWM } from '../wm/context';
import { Icon } from './icons';

/**
 * Desktop shortcuts. Mouse users double-click (like the real thing); touch,
 * pen and keyboard users open with a single tap / Enter / Space.
 */
export function DesktopIcons() {
  const { openApp } = useWM();
  const pointerType = useRef<string>('mouse');
  const listRef = useRef<HTMLUListElement>(null);

  const onKeyDown = (e: KeyboardEvent<HTMLUListElement>) => {
    const buttons = Array.from(listRef.current?.querySelectorAll<HTMLButtonElement>('button') ?? []);
    const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (index === -1) return;
    const next = { ArrowDown: index + 1, ArrowRight: index + 1, ArrowUp: index - 1, ArrowLeft: index - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    buttons[(next + buttons.length) % buttons.length].focus();
  };

  return (
    <ul className="desktop-icons" aria-label="Desktop" ref={listRef} onKeyDown={onKeyDown}>
      {apps.map((app) => (
        <li key={app.id}>
          <button
            type="button"
            className="desktop-icon"
            onPointerDown={(e) => {
              pointerType.current = e.pointerType;
            }}
            onClick={(e) => {
              // detail === 0 means the click came from the keyboard.
              if (e.detail === 0 || pointerType.current !== 'mouse') openApp(app.id);
            }}
            onDoubleClick={() => {
              if (pointerType.current === 'mouse') openApp(app.id);
            }}
          >
            <Icon name={app.icon} size={36} />
            <span className="desktop-label">{app.label ?? app.title}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
