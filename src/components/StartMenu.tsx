import { useEffect, useRef, type KeyboardEvent, type RefObject } from 'react';
import { apps } from '../apps/registry';
import { Icon, type IconName } from './icons';

interface StartMenuProps {
  onOpenApp: (appId: string) => void;
  onShutDown: () => void;
  onClose: (restoreFocus: boolean) => void;
  startButtonRef: RefObject<HTMLButtonElement | null>;
}

interface LinkItem {
  label: string;
  href: string;
  icon: IconName;
}

const links: LinkItem[] = [
  { label: 'citronred.com', href: 'https://www.citronred.com/', icon: 'globe' },
  { label: 'Source on GitHub', href: 'https://github.com/Thebohemiangeek/windows99', icon: 'github' },
];

export function StartMenu({ onOpenApp, onShutDown, onClose, startButtonRef }: StartMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);

  const items = () => Array.from(menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);

  useEffect(() => {
    items()[0]?.focus();
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (menuRef.current?.contains(target) || startButtonRef.current?.contains(target)) return;
      onClose(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [onClose, startButtonRef]);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const list = items();
    const index = list.indexOf(document.activeElement as HTMLElement);
    const move = (to: number) => {
      e.preventDefault();
      list[(to + list.length) % list.length]?.focus();
    };
    switch (e.key) {
      case 'ArrowDown':
        return move(index + 1);
      case 'ArrowUp':
        return move(index - 1);
      case 'Home':
        return move(0);
      case 'End':
        return move(list.length - 1);
      case 'Escape':
        e.preventDefault();
        e.stopPropagation();
        return onClose(true);
      case 'Tab':
        return onClose(false);
      default: {
        // Type-ahead: jump to the next item starting with the typed letter.
        if (e.key.length !== 1 || e.altKey || e.ctrlKey || e.metaKey) return;
        const letter = e.key.toLowerCase();
        const order = [...list.slice(index + 1), ...list.slice(0, index + 1)];
        const match = order.find((el) => el.textContent?.trim().toLowerCase().startsWith(letter));
        if (match) {
          e.preventDefault();
          match.focus();
        }
      }
    }
  };

  return (
    <div className="start-menu" id="start-menu" ref={menuRef} onKeyDown={onKeyDown}>
      <div className="start-banner" aria-hidden="true">
        <span>
          <b>Windows</b>99
        </span>
      </div>
      <div role="menu" aria-label="Start" className="start-items">
        {apps.map((app) => (
          <button
            key={app.id}
            type="button"
            role="menuitem"
            tabIndex={-1}
            className="start-item"
            onClick={() => onOpenApp(app.id)}
          >
            <Icon name={app.icon} size={24} />
            <span>{app.label ?? app.title}</span>
          </button>
        ))}
        <div role="separator" className="menu-separator" />
        {links.map((link) => (
          <a
            key={link.href}
            role="menuitem"
            tabIndex={-1}
            className="start-item"
            href={link.href}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => onClose(false)}
          >
            <Icon name={link.icon} size={24} />
            <span>
              {link.label}
              <span className="visually-hidden"> (opens in a new tab)</span>
            </span>
          </a>
        ))}
        <div role="separator" className="menu-separator" />
        <button type="button" role="menuitem" tabIndex={-1} className="start-item" onClick={onShutDown}>
          <Icon name="shutdown" size={24} />
          <span>Shut Down…</span>
        </button>
      </div>
    </div>
  );
}
