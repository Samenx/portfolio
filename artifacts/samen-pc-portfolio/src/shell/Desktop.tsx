import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { preloadApps } from '@/apps';
import { APPS } from '@/os/apps';
import { contentStore, loadContent, useContent } from '@/os/content';
import { closeAll, launch, openCustom, openFolder } from '@/os/files';
import { discover, memory, settings, WALLPAPERS } from '@/os/settings';
import { balloon, bsod, msgbox, open, setPhase, small, system, TASKBAR } from '@/os/system';
import { ContextMenuHost, showMenu, type MenuItem } from '@/ui/controls';
import { Icon } from '@/ui/icons';
import { Screensaver } from './Screensaver';
import { ShutdownDialog } from './Startup';
import { Taskbar } from './Taskbar';
import { Window } from './Window';

const CELL_W = 80;
const CELL_H = 78;
const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];

/** Some targets (the CV, new projects) only exist once the saved content has arrived. */
async function openLink(target: string) {
  if (contentStore.get().projects.some((project) => project.id === target) || target in APPS) { launch(target, contentStore.get()); return; }
  await loadContent();
  launch(target, contentStore.get());
}

export function Desktop() {
  const content = useContent();
  const { windows, active, explorerDead } = system.use((state) => state);
  const { wallpaper, crt } = settings.use((state) => state);
  const positions = memory.use((state) => state.iconPositions);
  const [selected, setSelected] = useState<string[]>([]);
  const [size, setSize] = useState({ w: innerWidth, h: innerHeight - TASKBAR });
  const [band, setBand] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [ghost, setGhost] = useState<{ ids: string[]; dx: number; dy: number } | null>(null);
  const surface = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fit = () => setSize({ w: innerWidth, h: innerHeight - TASKBAR });
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);

  // First-visit greeting, deep links, and the most famous cheat code there is.
  useEffect(() => {
    const target = new URLSearchParams(location.hash.slice(1)).get('open');
    const timers: number[] = [window.setTimeout(preloadApps, 1200)];
    if (target) timers.push(window.setTimeout(() => void openLink(target), 0));
    else if (!memory.get().toured) {
      timers.push(window.setTimeout(() => open('help', { tour: true }), 500));
      memory.set({ toured: true });
    } else timers.push(window.setTimeout(() => balloon('Welcome back', `${memory.get().name || 'The desktop'} is just as you left it. Click here to look for hidden things.`, 'info', () => open('terminal')), 1600));
    timers.push(window.setTimeout(() => balloon('Take a tour of SAMEN-PC', 'Click here for a short tour of the projects.', 'tour', () => open('help', { tour: true })), 75_000));
    let typed: string[] = [];
    const keys = (event: KeyboardEvent) => {
      typed = [...typed, event.key.length === 1 ? event.key.toLowerCase() : event.key].slice(-KONAMI.length);
      if (typed.join() === KONAMI.join()) { discover('konami'); discover('secret'); open('secret'); }
    };
    window.addEventListener('keydown', keys);
    return () => { timers.forEach(clearTimeout); window.removeEventListener('keydown', keys); };
  }, []);

  const icons = useMemo(() => {
    const items: { id: string; label: string; icon: string; run: () => void; menu?: MenuItem[] }[] = [
      { id: 'about', label: 'About Ahmad', icon: 'about', run: () => open('about') },
      { id: 'computer', label: 'My Computer', icon: 'computer', run: () => openFolder('computer'), menu: [{ label: 'Manage', run: () => open('admin') }, '-', { label: 'Properties', run: () => open('about') }] },
      { id: 'documents', label: 'My Documents', icon: 'documents', run: () => openFolder('documents') },
      { id: 'projects', label: 'My Projects', icon: 'projects', run: () => openFolder('projects') },
      { id: 'experience', label: 'Experience', icon: 'work', run: () => open('experience') },
      { id: 'skills', label: 'Skills', icon: 'skills', run: () => open('skills') },
      { id: 'achievements', label: 'Achievements', icon: 'achievements', run: () => open('achievements') },
      { id: 'contact', label: 'Contact Ahmad', icon: 'mail', run: () => open('contact') },
      { id: 'browser', label: 'Internet Explorer', icon: 'browser', run: () => open('browser') },
      { id: 'guestbook', label: 'Guestbook', icon: 'guestbook', run: () => open('guestbook') },
      { id: 'terminal', label: 'Command Prompt', icon: 'terminal', run: () => open('terminal') },
      { id: 'paint', label: 'Paint', icon: 'paint', run: () => open('paint') },
      { id: 'mines', label: 'Minesweeper', icon: 'mines', run: () => open('mines') },
      { id: 'snake', label: 'Snake', icon: 'snake', run: () => open('snake') },
      { id: 'media', label: 'Media Player', icon: 'media', run: () => open('media') },
      ...content.apps.map((app) => ({ id: `custom-${app.id}`, label: app.title, icon: app.icon || 'exe', run: () => openCustom(app) })),
      { id: 'professional', label: 'Professional View', icon: 'professional', run: () => setPhase('professional') },
      { id: 'recycle', label: 'Recycle Bin', icon: 'recyclefull', run: () => openFolder('recycle') },
    ];
    return items;
  }, [content.apps]);

  const layout = useMemo(() => {
    if (small()) return null; // phones use a plain CSS grid
    const rows = Math.max(1, Math.floor((size.h - 10) / CELL_H));
    return Object.fromEntries(icons.map((icon, i) => {
      const home: [number, number] = icon.id === 'recycle' ? [size.w - CELL_W - 8, size.h - CELL_H - 6] : [6 + Math.floor(i / rows) * CELL_W, 8 + (i % rows) * CELL_H];
      const [x, y] = positions[icon.id] ?? home;
      return [icon.id, [Math.min(x, size.w - CELL_W), Math.min(y, size.h - CELL_H)] as [number, number]];
    }));
  }, [icons, positions, size]);

  const pressIcon = (id: string) => (event: ReactPointerEvent) => {
    event.stopPropagation();
    system.set({ start: false, active: 0 });
    const ids = selected.includes(id) ? selected : event.ctrlKey ? [...selected, id] : [id];
    setSelected(ids);
    if (event.button !== 0 || !layout || event.pointerType !== 'mouse') return;
    const { clientX, clientY } = event;
    let delta = { dx: 0, dy: 0 };
    const move = (next: PointerEvent) => {
      delta = { dx: next.clientX - clientX, dy: next.clientY - clientY };
      if (Math.abs(delta.dx) + Math.abs(delta.dy) > 5) setGhost({ ids, ...delta });
    };
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      setGhost(null);
      if (Math.abs(delta.dx) + Math.abs(delta.dy) > 5) memory.set(({ iconPositions }) => ({ iconPositions: { ...iconPositions, ...Object.fromEntries(ids.map((key) => [key, [Math.max(0, layout[key][0] + delta.dx), Math.max(0, layout[key][1] + delta.dy)] as [number, number]])) } }));
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };

  const pressDesktop = (event: ReactPointerEvent) => {
    system.set({ start: false, active: 0 });
    setSelected([]);
    if (event.button !== 0 || !layout || event.pointerType !== 'mouse') return;
    const { clientX: x0, clientY: y0 } = event;
    const move = (next: PointerEvent) => {
      const box = { x: Math.min(x0, next.clientX), y: Math.min(y0, next.clientY), w: Math.abs(next.clientX - x0), h: Math.abs(next.clientY - y0) };
      setBand(box);
      setSelected(icons.filter(({ id }) => { const [x, y] = layout[id]; return x < box.x + box.w && x + CELL_W > box.x && y < box.y + box.h && y + CELL_H > box.y; }).map(({ id }) => id));
    };
    const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); setBand(null); };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };

  const keyIcons = (event: React.KeyboardEvent) => {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    const buttons = [...surface.current!.querySelectorAll<HTMLElement>('.desk-icon')];
    const next = buttons[(buttons.indexOf(document.activeElement as HTMLElement) + step + buttons.length) % buttons.length];
    next?.focus();
    if (next) setSelected([next.dataset.icon!]);
  };

  const desktopMenu: MenuItem[] = [
    { label: 'Arrange Icons By', sub: [{ label: 'Reset to grid', run: () => memory.set({ iconPositions: {} }) }, { label: 'Close all windows', run: closeAll }] },
    { label: 'Refresh', run: () => { setSelected([]); const el = surface.current!; el.style.visibility = 'hidden'; setTimeout(() => { el.style.visibility = ''; }, 90); } },
    '-',
    { label: 'New', sub: [{ label: 'Text Document', icon: 'text', run: () => open('notepad') }, { label: 'Bitmap Image', icon: 'paint', run: () => open('paint') }, { label: 'Message to Ahmad', icon: 'mail', run: () => open('contact') }, '-', { label: 'Side Project', icon: 'folder', run: () => void msgbox({ title: 'New Side Project', icon: 'warning', text: 'Every developer already has twelve of these.\n\nCreate another?', buttons: ['No', 'Also no'] }) }] },
    '-',
    { label: 'Properties', run: () => open('display') },
  ];

  return <main className={`desktop ${crt ? 'crt' : ''}`} style={{ background: WALLPAPERS[wallpaper]?.css ?? WALLPAPERS.bliss.css }}>
    {!explorerDead && <div className="surface" ref={surface} onPointerDown={pressDesktop} onKeyDown={keyIcons} onContextMenu={(event) => showMenu(event, desktopMenu)}>
      {icons.map((icon) => {
        const at = layout?.[icon.id];
        const moving = ghost?.ids.includes(icon.id);
        return <button key={icon.id} data-icon={icon.id} data-testid={`icon-${icon.id}`} className={`desk-icon ${selected.includes(icon.id) ? 'selected' : ''} ${moving ? 'moving' : ''}`}
          style={at && { position: 'absolute', left: at[0] + (moving ? ghost!.dx : 0), top: at[1] + (moving ? ghost!.dy : 0) }}
          onPointerDown={pressIcon(icon.id)} onDoubleClick={icon.run} onClick={(event) => { if (event.detail === 0 || !matchMedia('(hover: hover)').matches || !layout) icon.run(); }}
          onContextMenu={(event) => { setSelected([icon.id]); showMenu(event, [{ label: 'Open', bold: true, run: icon.run }, ...(icon.menu ? ['-' as const, ...icon.menu] : []), ...(icon.id === 'professional' ? [] : ['-' as const, { label: 'Delete', run: () => void (async () => { if (await msgbox({ title: 'Confirm File Delete', icon: 'recyclefull', text: `Are you sure you want to send '${icon.label}' to the Recycle Bin?`, buttons: ['Yes', 'No'] }) === 'Yes') { if (icon.id === 'computer') bsod(); else void msgbox({ title: 'Error Deleting File', icon: 'error', text: `Cannot delete ${icon.label}: It is being used by another person or program.\n\nThat person is Ahmad, who needs it to get hired.` }); } })() }])]); }}>
          <Icon name={icon.icon} size={38} /><span>{icon.label}</span>
        </button>;
      })}
      {band && <i className="band" style={{ left: band.x, top: band.y, width: band.w, height: band.h }} />}
    </div>}
    {windows.map((win) => <Window key={win.id} win={win} active={win.id === active} />)}
    {!explorerDead && <Taskbar />}
    <ContextMenuHost />
    <ShutdownDialog />
    <Screensaver />
    {crt && <div className="crt-glass" aria-hidden="true" />}
  </main>;
}
