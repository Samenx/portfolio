import bliss from '@/data/bliss.webp';
import { createStore } from './store';

export const THEMES = { blue: 'Windows XP style (Blue)', olive: 'Olive Green', silver: 'Silver' } as const;
export type Theme = keyof typeof THEMES;

export const WALLPAPERS: Record<string, { name: string; css: string }> = {
  bliss: { name: 'Bliss', css: `#3a6ea5 url(${bliss}) center / cover no-repeat` },
  azul: { name: 'Azul', css: 'radial-gradient(90% 60% at 70% 18%, #bff3ff 0, transparent 60%), radial-gradient(70% 40% at 20% 90%, #7be0d8 0, transparent 70%), linear-gradient(#1a63c8, #2fa3dc 50%, #14699a 54%, #0b4d84)' },
  autumn: { name: 'Autumn', css: 'radial-gradient(50% 40% at 25% 30%, #ffd45c 0, transparent 70%), radial-gradient(50% 50% at 75% 60%, #d9531e 0, transparent 70%), linear-gradient(160deg, #7a2f0a, #e0862a 55%, #58230a)' },
  redmoon: { name: 'Red moon desert', css: 'radial-gradient(circle at 72% 28%, #ffe1c4 0 5.5%, #ffb37a66 6% 9%, transparent 22%), radial-gradient(80% 34% at 20% 108%, #38100c 0 98%, transparent 100%), radial-gradient(90% 30% at 85% 110%, #240806 0 98%, transparent 100%), linear-gradient(#2a0d2c, #8f2b20 60%, #e2743a)' },
  code: { name: 'Compiler', css: 'repeating-linear-gradient(0deg, #00000055 0 2px, transparent 2px 4px), radial-gradient(circle at 50% 40%, #0d4a2a, #02140b 75%)' },
  none: { name: '(None)', css: 'var(--desktop)' },
};

export const SAVERS = { stars: 'Starfield', mystify: 'Mystify', logo: 'Bouncing logo', matrix: 'The Matrix', none: '(None)' } as const;
export type Saver = keyof typeof SAVERS;

export const settings = createStore({
  theme: 'blue' as Theme,
  wallpaper: 'bliss',
  saver: 'mystify' as Saver,
  saverMinutes: 3,
  crt: false,
  volume: 0.6,
  muted: false,
}, 'samen-pc-settings');

/** Small things this browser remembers for the visitor. */
export const memory = createStore({
  name: '',
  toured: false,
  found: [] as string[],
  files: [] as { id: string; name: string; text: string; date: string }[],
  iconPositions: {} as Record<string, [number, number]>,
  guestbook: [] as { id: string; name: string; message: string; avatar: string; reply: null; createdAt: string }[],
  best: {} as Record<string, number>,
}, 'samen-pc-memory');

export const SECRETS: Record<string, string> = {
  konami: 'Entered a very famous cheat code',
  bsod: 'Broke Windows and lived',
  sudo: 'Tried sudo on Windows',
  coffee: 'Asked a computer for coffee',
  matrix: 'Followed the white rabbit',
  secret: 'Found the developer room',
  mines: 'Cleared a minefield',
  uninstall: 'Tried to uninstall a skill',
};
export const discover = (id: string) => memory.set(({ found }) => ({ found: found.includes(id) ? found : [...found, id] }));
