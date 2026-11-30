import type { ComponentType } from 'react';
import type { IconName } from '../components/icons';
import type { Size } from '../wm/windowManager';
import { Welcome } from './Welcome';
import { Projects } from './Projects';
import { Notepad } from './Notepad';
import { Minesweeper } from './minesweeper/Minesweeper';
import { Paint } from './Paint';
import { RecycleBin } from './RecycleBin';

export interface AppProps {
  windowId: string;
}

export interface AppDefinition {
  id: string;
  title: string;
  /** Label under the desktop icon / in the Start menu, if different from the title. */
  label?: string;
  icon: IconName;
  size: Size;
  minSize: Size;
  singleton?: boolean;
  component: ComponentType<AppProps>;
}

export const apps: AppDefinition[] = [
  {
    id: 'welcome',
    title: 'Welcome to Windows 99',
    label: 'Welcome',
    icon: 'welcome',
    size: { width: 520, height: 470 },
    minSize: { width: 300, height: 240 },
    singleton: true,
    component: Welcome,
  },
  {
    id: 'projects',
    title: 'My Projects',
    icon: 'projects',
    size: { width: 600, height: 440 },
    minSize: { width: 300, height: 240 },
    singleton: true,
    component: Projects,
  },
  {
    id: 'notepad',
    title: 'notes.txt - Notepad',
    label: 'Notepad',
    icon: 'notepad',
    size: { width: 480, height: 360 },
    minSize: { width: 260, height: 180 },
    singleton: true,
    component: Notepad,
  },
  {
    id: 'minesweeper',
    title: 'Minesweeper',
    icon: 'minesweeper',
    size: { width: 316, height: 430 },
    minSize: { width: 300, height: 420 },
    singleton: true,
    component: Minesweeper,
  },
  {
    id: 'paint',
    title: 'untitled - Paint',
    label: 'Paint',
    icon: 'paint',
    size: { width: 680, height: 500 },
    minSize: { width: 300, height: 260 },
    singleton: true,
    component: Paint,
  },
  {
    id: 'recycle',
    title: 'Recycle Bin',
    icon: 'recycle',
    size: { width: 380, height: 260 },
    minSize: { width: 260, height: 200 },
    singleton: true,
    component: RecycleBin,
  },
];

export const appsById: Record<string, AppDefinition> = Object.fromEntries(apps.map((a) => [a.id, a]));
