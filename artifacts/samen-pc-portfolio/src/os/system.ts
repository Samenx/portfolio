// The window manager and everything that acts on the whole machine.
import { appMeta, type AppId } from './apps';
import { discover, memory } from './settings';
import { sound } from './sound';
import { createStore } from './store';

export type Args = Record<string, any>;
export type Win = { id: number; app: AppId; args: Args; title: string; icon: string; x: number; y: number; w: number; h: number; min: boolean; max: boolean; z: number };
export type Phase = 'bios' | 'boot' | 'login' | 'welcome' | 'desktop' | 'logoff' | 'shutdown' | 'off' | 'bsod' | 'professional';
export type Balloon = { id: number; title: string; text: string; icon: string; action?: () => void };

export const TASKBAR = 30;
export const small = () => window.innerWidth < 720;

export const system = createStore({
  phase: 'bios' as Phase,
  windows: [] as Win[],
  active: 0,
  start: false,
  balloon: null as Balloon | null,
  saver: false,
  shutdownDialog: null as null | 'off' | 'logoff',
  explorerDead: false,
});

let nextId = 1;
let nextZ = 10;
let cascade = 0;

export const setPhase = (phase: Phase) => system.set({ phase, start: false, shutdownDialog: null, balloon: null });

const patch = (id: number, change: Partial<Win>) => system.set(({ windows }) => ({ windows: windows.map((win) => (win.id === id ? { ...win, ...change } : win)) }));
export const updateWindow = patch;

export function focusWindow(id: number) {
  const { windows, active } = system.get();
  const win = windows.find((item) => item.id === id);
  if (!win || (active === id && !win.min)) { if (system.get().start) system.set({ start: false }); return; }
  system.set({ active: id, start: false, windows: windows.map((item) => (item.id === id ? { ...item, min: false, z: ++nextZ } : item)) });
}

function focusTop() {
  const top = system.get().windows.filter((win) => !win.min).sort((a, b) => b.z - a.z)[0];
  system.set({ active: top?.id ?? 0 });
}

export function open(app: AppId, args: Args = {}): number {
  const meta = appMeta(app);
  const existing = !meta.multi && system.get().windows.find((win) => win.app === app && win.args.key === args.key);
  if (existing) {
    patch(existing.id, { args });
    focusWindow(existing.id);
    return existing.id;
  }
  const width = window.innerWidth;
  const height = window.innerHeight - TASKBAR;
  const w = meta.w && Math.min(meta.w, width - 8);
  const h = meta.h && Math.min(meta.h, height - 8);
  const step = (cascade++ % 7) * 26;
  const id = nextId++;
  // Size 0 means "fit the content"; those are centred once they have measured.
  const x = w ? Math.max(4, Math.min(Math.round((width - w) / 2) - 70 + step, width - w - 4)) : -1;
  const y = h ? Math.max(0, Math.min(Math.round((height - h) / 3) - 20 + step, height - h - 4)) : -1;
  const win: Win = { id, app, args, title: args.title ?? meta.title, icon: args.icon ?? meta.icon, x, y, w, h, min: false, max: small() && !meta.fixed, z: ++nextZ };
  system.set(({ windows }) => ({ windows: [...windows, win], active: id, start: false }));
  return id;
}

export function closeWindow(id: number) {
  const win = system.get().windows.find((item) => item.id === id);
  win?.args.onClose?.();
  system.set(({ windows }) => ({ windows: windows.filter((item) => item.id !== id) }));
  if (system.get().active === id) focusTop();
}

export function minimizeWindow(id: number) {
  sound.minimize();
  patch(id, { min: true });
  focusTop();
}

export function toggleMax(id: number) {
  const win = system.get().windows.find((item) => item.id === id);
  if (win && !appMeta(win.app).fixed) { patch(id, { max: !win.max }); sound.restore(); }
}

let peeked: number[] = [];
export function showDesktop() {
  const { windows } = system.get();
  const visible = windows.filter((win) => !win.min).map((win) => win.id);
  if (visible.length) {
    peeked = visible;
    system.set({ windows: windows.map((win) => ({ ...win, min: true })), active: 0 });
  } else {
    system.set({ windows: windows.map((win) => (peeked.includes(win.id) ? { ...win, min: false } : win)) });
    focusTop();
  }
}

export function arrange(mode: 'cascade' | 'horizontal' | 'vertical') {
  const width = window.innerWidth;
  const height = window.innerHeight - TASKBAR;
  const shown = system.get().windows.filter((win) => !win.min && !appMeta(win.app).fixed);
  const n = shown.length || 1;
  const spot = (i: number): Partial<Win> => {
    if (mode === 'cascade') return { x: 20 + i * 26, y: 10 + i * 26, w: Math.round(width * 0.62), h: Math.round(height * 0.7) };
    if (mode === 'horizontal') return { x: 0, y: Math.round((i * height) / n), w: width, h: Math.round(height / n) };
    return { x: Math.round((i * width) / n), y: 0, w: Math.round(width / n), h: height };
  };
  shown.forEach((win, i) => patch(win.id, { ...spot(i), max: false }));
}

/** An XP message box. Resolves with the button that was pressed. */
export function msgbox({ title, text, icon = 'info', buttons = ['OK'], silent = false }: { title: string; text: string; icon?: string; buttons?: string[]; silent?: boolean }): Promise<string> {
  if (!silent) (icon === 'error' ? sound.error : sound.ding)();
  return new Promise((resolve) => {
    const cancel = buttons.at(-1)!;
    open('msgbox', { title, text, msgIcon: icon, icon, buttons, resolve, onClose: () => resolve(cancel) });
  });
}

/** Asks for one line of text. Resolves with null when cancelled. */
export function ask(title: string, text: string, value = '', maxLength = 60): Promise<string | null> {
  return new Promise((resolve) => {
    open('msgbox', { title, text, msgIcon: 'question', icon: 'question', buttons: ['OK', 'Cancel'], input: value, maxLength, resolve, onClose: () => resolve(null) });
  });
}

let balloonId = 0;
export function balloon(title: string, text: string, icon = 'info', action?: () => void) {
  if (system.get().phase !== 'desktop') return;
  sound.balloon();
  const id = ++balloonId;
  system.set({ balloon: { id, title, text, icon, action } });
  setTimeout(() => { if (system.get().balloon?.id === id) system.set({ balloon: null }); }, 9000);
}

export function bsod() {
  discover('bsod');
  system.set({ windows: [], active: 0 });
  sound.boom();
  setPhase('bsod');
}

export function restart() {
  system.set({ windows: [], active: 0, explorerDead: false });
  setPhase('bios');
}

export const external = (url: string) => void window.open(url, '_blank', 'noopener,noreferrer');

export function rememberName(name: string) { if (name.trim()) memory.set({ name: name.trim() }); }
