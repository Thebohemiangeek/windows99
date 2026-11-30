import { createContext, useContext, type Dispatch } from 'react';
import type { Size, WMAction, WMState } from './windowManager';

export interface WMContextValue {
  state: WMState;
  dispatch: Dispatch<WMAction>;
  openApp: (appId: string) => void;
  getBounds: () => Size;
  compact: boolean;
}

export const WMContext = createContext<WMContextValue | null>(null);

export function useWM(): WMContextValue {
  const ctx = useContext(WMContext);
  if (!ctx) throw new Error('useWM must be used inside <WMContext.Provider>');
  return ctx;
}

export const TASKBAR_HEIGHT = 44;

/** The area windows may occupy: the viewport minus the taskbar. */
export function viewportBounds(): Size {
  if (typeof window === 'undefined') return { width: 1280, height: 720 };
  return { width: window.innerWidth, height: Math.max(0, window.innerHeight - TASKBAR_HEIGHT) };
}
