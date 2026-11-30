/**
 * Hand-drawn 32x32 pixel-style icons. Decorative: every icon sits next to a
 * visible text label, so they are hidden from assistive technology.
 */
import type { ReactElement, SVGProps } from 'react';

export type IconName =
  | 'welcome'
  | 'projects'
  | 'notepad'
  | 'minesweeper'
  | 'paint'
  | 'recycle'
  | 'logo'
  | 'shutdown'
  | 'globe'
  | 'github';

const paths: Record<IconName, ReactElement> = {
  welcome: (
    <>
      <rect x="3" y="4" width="26" height="19" fill="#c0c0c0" stroke="#000" />
      <rect x="6" y="7" width="20" height="13" fill="#008080" />
      <path d="M9 10h3v3H9zM13 10h3v3h-3zM9 14h3v3H9zM13 14h3v3h-3z" fill="#fff" />
      <rect x="11" y="23" width="10" height="3" fill="#808080" />
      <rect x="6" y="26" width="20" height="3" fill="#c0c0c0" stroke="#000" />
    </>
  ),
  projects: (
    <>
      <path d="M2 8h11l3 3h14v17H2z" fill="#e8c34a" stroke="#000" />
      <path d="M2 13h28v15H2z" fill="#ffe27a" stroke="#000" />
      <path d="M4 15h24" stroke="#fff6c8" />
    </>
  ),
  notepad: (
    <>
      <rect x="6" y="4" width="20" height="25" fill="#fff" stroke="#000" />
      <rect x="6" y="4" width="20" height="4" fill="#000080" />
      <path d="M9 12h14M9 15h14M9 18h14M9 21h10M9 24h12" stroke="#808080" />
      <path d="M8 2v4M12 2v4M16 2v4M20 2v4M24 2v4" stroke="#000" />
    </>
  ),
  minesweeper: (
    <>
      <path d="M16 4v24M4 16h24M8 8l16 16M24 8L8 24" stroke="#000" strokeWidth="2" />
      <circle cx="16" cy="16" r="8" fill="#000" />
      <rect x="12" y="12" width="3" height="3" fill="#fff" />
    </>
  ),
  paint: (
    <>
      <path d="M4 18c0-8 6-13 13-13s11 5 11 10-4 5-7 5-3 3-3 5-2 4-6 4-8-4-8-11z" fill="#c0c0c0" stroke="#000" />
      <circle cx="10" cy="15" r="2.5" fill="#ff0000" />
      <circle cx="15" cy="10" r="2.5" fill="#ffff00" />
      <circle cx="21" cy="11" r="2.5" fill="#00a000" />
      <circle cx="11" cy="22" r="2.5" fill="#0000ff" />
      <path d="M30 2L18 20" stroke="#804000" strokeWidth="3" />
      <path d="M18 20l-2 4 4-2z" fill="#000" />
    </>
  ),
  recycle: (
    <>
      <path d="M8 9h16l-2 20H10z" fill="#d8d8d8" stroke="#000" />
      <path d="M6 6h20v3H6z" fill="#c0c0c0" stroke="#000" />
      <path d="M13 4h6v2h-6z" fill="#808080" />
      <path d="M12 12l1 14M16 12v14M20 12l-1 14" stroke="#808080" />
    </>
  ),
  logo: (
    <>
      <path d="M3 7c4-2 7-2 11 0v8c-4-2-7-2-11 0z" fill="#f25022" />
      <path d="M16 8c4 2 8 2 12 0v8c-4 2-8 2-12 0z" fill="#7fba00" />
      <path d="M3 17c4-2 7-2 11 0v8c-4-2-7-2-11 0z" fill="#00a4ef" />
      <path d="M16 18c4 2 8 2 12 0v8c-4 2-8 2-12 0z" fill="#ffb900" />
    </>
  ),
  shutdown: (
    <>
      <rect x="4" y="6" width="24" height="16" fill="#c0c0c0" stroke="#000" />
      <rect x="7" y="9" width="18" height="10" fill="#000" />
      <circle cx="16" cy="14" r="3" fill="none" stroke="#ff8c00" strokeWidth="1.5" />
      <path d="M16 10v4" stroke="#ff8c00" strokeWidth="1.5" />
      <rect x="10" y="22" width="12" height="3" fill="#808080" />
      <rect x="6" y="25" width="20" height="3" fill="#c0c0c0" stroke="#000" />
    </>
  ),
  globe: (
    <>
      <circle cx="16" cy="16" r="12" fill="#1084d0" stroke="#000" />
      <path d="M9 9c3 1 4 4 2 6s1 5 4 4 2 5 0 7M19 5c-1 3 1 4 4 4s4 3 2 5" stroke="#7fba00" strokeWidth="2.5" fill="none" />
      <path d="M4 16h24M16 4c-5 6-5 18 0 24M16 4c5 6 5 18 0 24" stroke="#000" strokeOpacity=".35" fill="none" />
    </>
  ),
  github: (
    <path
      d="M16 3a13 13 0 00-4.1 25.3c.6.1.9-.3.9-.6v-2.3c-3.6.8-4.4-1.5-4.4-1.5-.6-1.5-1.4-1.9-1.4-1.9-1.2-.8.1-.8.1-.8 1.3.1 2 1.3 2 1.3 1.2 2 3.1 1.4 3.8 1.1.1-.8.5-1.4.8-1.7-2.9-.3-5.9-1.4-5.9-6.4 0-1.4.5-2.6 1.3-3.5-.1-.3-.6-1.6.1-3.4 0 0 1.1-.3 3.6 1.3a12.4 12.4 0 016.5 0c2.5-1.7 3.6-1.3 3.6-1.3.7 1.8.3 3.1.1 3.4.8.9 1.3 2.1 1.3 3.5 0 5-3 6.1-5.9 6.4.5.4.9 1.2.9 2.4v3.6c0 .3.2.7.9.6A13 13 0 0016 3z"
      fill="#000"
    />
  ),
};

interface IconProps extends SVGProps<SVGSVGElement> {
  name: IconName;
  size?: number;
}

export function Icon({ name, size = 32, ...rest }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      aria-hidden="true"
      focusable="false"
      shapeRendering="geometricPrecision"
      {...rest}
    >
      {paths[name]}
    </svg>
  );
}
