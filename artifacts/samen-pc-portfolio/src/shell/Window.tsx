import { memo, Suspense, useEffect, useLayoutEffect, useRef, type PointerEvent as ReactPointerEvent } from 'react';
import { APP_COMPONENTS } from '@/apps';
import { appMeta } from '@/os/apps';
import { closeWindow, focusWindow, minimizeWindow, small, system, TASKBAR, toggleMax, updateWindow, type Win } from '@/os/system';
import { showMenu, type MenuItem } from '@/ui/controls';
import { Icon } from '@/ui/icons';

/** Apps load on demand, so the field that wants focus may not exist when the window does. */
function FocusWhenReady() {
  const mark = useRef<HTMLElement>(null);
  useEffect(() => {
    const frame = mark.current?.closest<HTMLElement>('.window');
    if (frame?.classList.contains('active') && (document.activeElement === frame || !frame.contains(document.activeElement))) frame.querySelector<HTMLElement>('[data-autofocus]')?.focus({ preventScroll: true });
  }, []);
  return <i ref={mark} hidden />;
}

const AppBody = memo(function AppBody({ id, app, args }: Pick<Win, 'id' | 'app' | 'args'>) {
  const App = APP_COMPONENTS[app];
  return <Suspense fallback={<div className="loading">Please wait…</div>}><App id={id} args={args} /><FocusWhenReady /></Suspense>;
});

export const systemMenu = (win: Win): MenuItem[] => {
  const fixed = appMeta(win.app).fixed;
  return [
    { label: 'Restore', disabled: !win.max && !win.min, run: () => (win.min ? focusWindow(win.id) : toggleMax(win.id)) },
    { label: 'Minimize', disabled: win.min || win.app === 'msgbox', run: () => minimizeWindow(win.id) },
    { label: 'Maximize', disabled: win.max || fixed, run: () => { focusWindow(win.id); toggleMax(win.id); } },
    '-',
    { label: 'Close', bold: true, hint: 'Alt+F4', run: () => closeWindow(win.id) },
  ];
};

/** The flying title bar XP drew when minimising and restoring. */
function fly(win: Win, frame: HTMLElement, minimised: boolean) {
  const target = document.querySelector(`[data-task="${win.id}"]`)?.getBoundingClientRect();
  if (!target || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const w = win.max ? innerWidth : frame.offsetWidth || win.w;
  const from = { left: `${win.max ? 0 : win.x}px`, top: `${win.max ? 0 : win.y}px`, width: `${w}px` };
  const to = { left: `${target.left}px`, top: `${target.top}px`, width: `${target.width}px` };
  const ghost = document.createElement('div');
  ghost.className = 'title-ghost';
  ghost.textContent = win.title;
  document.querySelector('.desktop')?.append(ghost);
  ghost.animate(minimised ? [from, to] : [to, from], { duration: 220, easing: 'ease-out' }).onfinish = () => ghost.remove();
}

const EDGES = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'] as const;

export const Window = memo(function Window({ win, active }: { win: Win; active: boolean }) {
  const ref = useRef<HTMLElement>(null);
  const meta = appMeta(win.app);
  const wasMin = useRef(win.min);

  useLayoutEffect(() => {
    if (wasMin.current !== win.min && ref.current) fly(win, ref.current, win.min);
    wasMin.current = win.min;
  }, [win.min]);

  // Windows sized by their content are centred after the first measurement.
  useLayoutEffect(() => {
    if (win.x >= 0 && win.y >= 0) return undefined;
    const place = () => {
      const box = ref.current?.getBoundingClientRect();
      if (box) updateWindow(win.id, { x: Math.max(0, Math.round((innerWidth - box.width) / 2)), y: Math.max(0, Math.round((innerHeight - TASKBAR - box.height) / 2.4)) });
    };
    if (ref.current?.querySelector('.loading')) {
      const observer = new ResizeObserver(() => { if (!ref.current?.querySelector('.loading')) { place(); observer.disconnect(); } });
      observer.observe(ref.current);
      return () => observer.disconnect();
    }
    place();
    return undefined;
  }, []);

  // Moving a dialog in keeps keyboard users where the action is.
  useLayoutEffect(() => {
    const frame = ref.current;
    if (active && frame && !frame.contains(document.activeElement)) (frame.querySelector<HTMLElement>('[autofocus], [data-autofocus]') ?? frame).focus({ preventScroll: true });
  }, [active]);

  const track = (event: ReactPointerEvent, move: (dx: number, dy: number) => void) => {
    if (event.button !== 0) return;
    const { clientX, clientY, pointerId } = event;
    const target = event.currentTarget as HTMLElement;
    target.setPointerCapture(pointerId);
    const onMove = (next: PointerEvent) => move(next.clientX - clientX, next.clientY - clientY);
    const end = () => { target.removeEventListener('pointermove', onMove); target.removeEventListener('pointerup', end); target.removeEventListener('pointercancel', end); };
    target.addEventListener('pointermove', onMove);
    target.addEventListener('pointerup', end);
    target.addEventListener('pointercancel', end);
  };
  const drag = (event: ReactPointerEvent) => {
    if (win.max || (event.target as HTMLElement).closest('button')) return;
    const width = ref.current!.offsetWidth;
    const { x, y } = win;
    track(event, (dx, dy) => updateWindow(win.id, { x: Math.max(60 - width, Math.min(x + dx, innerWidth - 60)), y: Math.max(0, Math.min(y + dy, innerHeight - TASKBAR - 26)) }));
  };
  const resize = (edge: string) => (event: ReactPointerEvent) => {
    event.stopPropagation();
    const { x, y, w, h } = win;
    track(event, (dx, dy) => {
      const next: Partial<Win> = {};
      if (edge.includes('e')) next.w = Math.max(260, w + dx);
      if (edge.includes('s')) next.h = Math.max(140, h + dy);
      if (edge.includes('w')) { next.w = Math.max(260, w - dx); next.x = x + w - next.w; }
      if (edge.includes('n')) { next.h = Math.max(140, h - dy); next.y = Math.max(0, y + h - next.h); }
      updateWindow(win.id, next);
    });
  };

  return <section ref={ref} role="dialog" aria-label={win.title} tabIndex={-1} data-testid={`window-${win.app}`}
    className={`window ${active ? 'active' : ''} ${win.max ? 'max' : ''} app-${win.app}`}
    style={{ display: win.min ? 'none' : undefined, zIndex: win.z, ...(win.max ? {} : { left: Math.max(win.x, win.x < 0 && !win.w ? 0 : win.x), top: Math.max(0, win.y), width: win.w || undefined, height: win.h || undefined }) }}
    onPointerDownCapture={() => { if (!active) focusWindow(win.id); else if (system.get().start) system.set({ start: false }); }}
    onKeyDown={(event) => { if (event.key === 'F4' && event.altKey) { event.preventDefault(); closeWindow(win.id); } }}>
    <header className="titlebar" onPointerDown={drag} onDoubleClick={(event) => { if (!(event.target as HTMLElement).closest('button')) toggleMax(win.id); }} onContextMenu={(event) => showMenu(event, systemMenu(win))}>
      <button className="title-icon" tabIndex={-1} aria-label="System menu" onClick={(event) => showMenu(event, systemMenu(win))} onDoubleClick={() => closeWindow(win.id)}><Icon name={win.icon} /></button>
      <h2>{win.title}</h2>
      <div className="title-buttons">
        {win.app !== 'msgbox' && !(meta.fixed && meta.w) && <button className="tb-min" aria-label="Minimize" onClick={() => minimizeWindow(win.id)} />}
        {!meta.fixed && !small() && <button className={win.max ? 'tb-restore' : 'tb-max'} aria-label={win.max ? 'Restore' : 'Maximize'} onClick={() => toggleMax(win.id)} />}
        <button className="tb-close" aria-label="Close" onClick={() => closeWindow(win.id)} />
      </div>
    </header>
    <div className="window-body"><AppBody id={win.id} app={win.app} args={win.args} /></div>
    {!meta.fixed && !win.max && EDGES.map((edge) => <i key={edge} className={`edge edge-${edge}`} onPointerDown={resize(edge)} />)}
  </section>;
});
