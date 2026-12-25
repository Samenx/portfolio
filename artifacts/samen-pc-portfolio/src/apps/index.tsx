import { lazy, type ComponentType } from 'react';
import type { AppId } from '@/os/apps';
import type { Args } from '@/os/system';
import { MsgBox } from './MsgBox';

export type AppProps = { id: number; args: Args };
type Loader = () => Promise<Record<string, unknown>>;
const load = (loader: Loader, name: string) => lazy(async () => ({ default: (await loader())[name] as ComponentType<AppProps> }));

const LOADERS: Loader[] = [() => import('./portfolio'), () => import('./social'), () => import('./system'), () => import('./Explorer'), () => import('./Project'), () => import('./Terminal'), () => import('./Browser'), () => import('./accessories'), () => import('./games'), () => import('./Paint')];
/** Fetches the common programs once the desktop is idle, so windows open without a wait. */
export const preloadApps = () => LOADERS.forEach((loader) => void loader().catch(() => {}));

const portfolio = () => import('./portfolio');
const social = () => import('./social');
const system = () => import('./system');
const accessories = () => import('./accessories');

export const APP_COMPONENTS: Record<AppId, ComponentType<AppProps>> = {
  explorer: load(() => import('./Explorer'), 'Explorer'),
  project: load(() => import('./Project'), 'ProjectApp'),
  terminal: load(() => import('./Terminal'), 'Terminal'),
  browser: load(() => import('./Browser'), 'Browser'),
  admin: load(() => import('./Admin'), 'Admin'),
  paint: load(() => import('./Paint'), 'Paint'),
  mines: load(() => import('./games'), 'Minesweeper'),
  snake: load(() => import('./games'), 'Snake'),
  about: load(portfolio, 'About'), achievements: load(portfolio, 'Achievements'), experience: load(portfolio, 'Experience'), skills: load(portfolio, 'Skills'), custom: load(portfolio, 'Custom'),
  contact: load(social, 'Contact'), guestbook: load(social, 'Guestbook'),
  media: load(accessories, 'Media'), notepad: load(accessories, 'Notepad'), calc: load(accessories, 'Calculator'), viewer: load(accessories, 'Viewer'), clock: load(accessories, 'ClockApp'),
  taskmgr: load(system, 'TaskManager'), display: load(system, 'Display'), sounds: load(system, 'Sounds'), search: load(system, 'Search'), run: load(system, 'Run'), help: load(system, 'Help'), secret: load(system, 'Secret'), msgbox: MsgBox,
};
