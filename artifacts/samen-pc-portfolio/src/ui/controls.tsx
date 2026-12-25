import { Fragment, useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { createStore } from '@/os/store';
import { Glyph, Icon } from './icons';

// ---------------------------------------------------------------------- menus
export type MenuItem = '-' | { label: string; icon?: string; run?: () => void; sub?: MenuItem[]; disabled?: boolean; checked?: boolean; bold?: boolean; hint?: string };

export function MenuList({ items, done, className = '', style }: { items: MenuItem[]; done: () => void; className?: string; style?: React.CSSProperties }) {
  const [openSub, setOpenSub] = useState(-1);
  const [flip, setFlip] = useState(false);
  const ref = useRef<HTMLUListElement>(null);
  useLayoutEffect(() => {
    const box = ref.current?.getBoundingClientRect();
    if (box && box.right > window.innerWidth) setFlip(true);
  }, []);
  const keys = (event: KeyboardEvent) => {
    const rows = [...(ref.current?.querySelectorAll<HTMLElement>(':scope > li > button:not(:disabled)') ?? [])];
    const at = rows.indexOf(document.activeElement as HTMLElement);
    if (event.key === 'ArrowDown') rows[(at + 1) % rows.length]?.focus();
    else if (event.key === 'ArrowUp') rows[(at - 1 + rows.length) % rows.length]?.focus();
    else if (event.key === 'ArrowRight') (document.activeElement as HTMLElement | null)?.click();
    else return;
    event.preventDefault();
    event.stopPropagation();
  };
  return <ul ref={ref} role="menu" className={`menu ${flip ? 'flip' : ''} ${className}`} style={style} onKeyDown={keys}>
    {items.map((item, i) => item === '-' ? <li key={i} role="separator" className="menu-sep" /> : <li key={i} role="none" onPointerEnter={(event) => event.pointerType === 'mouse' && setOpenSub(item.sub ? i : -1)}>
      <button role="menuitem" aria-haspopup={item.sub ? 'menu' : undefined} disabled={item.disabled} className={`${item.bold ? 'bold' : ''} ${openSub === i ? 'open' : ''}`}
        onClick={(event) => { event.stopPropagation(); if (item.sub) setOpenSub(openSub === i ? -1 : i); else { done(); item.run?.(); } }}>
        <span className="menu-icon">{item.checked ? '✓' : item.icon ? <Icon name={item.icon} /> : null}</span>
        <span className="menu-label">{item.label}</span>
        {item.hint && <span className="menu-hint">{item.hint}</span>}
        {item.sub && <span className="menu-arrow">▶</span>}
      </button>
      {item.sub && openSub === i && <MenuList items={item.sub} done={done} className="submenu" />}
    </li>)}
  </ul>;
}

export function MenuBar({ menus }: { menus: Record<string, MenuItem[]> }) {
  const [open, setOpen] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (event: PointerEvent) => { if (!ref.current?.contains(event.target as Node)) setOpen(null); };
    const esc = (event: globalThis.KeyboardEvent) => { if (event.key === 'Escape') setOpen(null); };
    window.addEventListener('pointerdown', away, true);
    window.addEventListener('keydown', esc);
    return () => { window.removeEventListener('pointerdown', away, true); window.removeEventListener('keydown', esc); };
  }, [open]);
  return <div className="menubar" role="menubar" ref={ref}>
    {Object.entries(menus).map(([label, items]) => <div key={label} className="menubar-item">
      <button role="menuitem" aria-haspopup="menu" aria-expanded={open === label} className={open === label ? 'open' : ''} onClick={() => setOpen(open === label ? null : label)} onPointerEnter={() => open && setOpen(label)}>{label}</button>
      {open === label && <MenuList items={items} done={() => setOpen(null)} />}
    </div>)}
  </div>;
}

const contextMenu = createStore<{ at: { x: number; y: number; items: MenuItem[] } | null }>({ at: null });
export function showMenu(event: { clientX: number; clientY: number; preventDefault(): void; stopPropagation(): void }, items: MenuItem[]) {
  event.preventDefault();
  event.stopPropagation();
  contextMenu.set({ at: { x: event.clientX, y: event.clientY, items } });
}
export function ContextMenuHost() {
  const at = contextMenu.use((state) => state.at);
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ left: 0, top: 0 });
  const close = () => contextMenu.set({ at: null });
  useLayoutEffect(() => {
    if (!at || !ref.current) return;
    const box = ref.current.firstElementChild!.getBoundingClientRect();
    setPos({ left: Math.max(0, Math.min(at.x, window.innerWidth - box.width - 2)), top: at.y + box.height > window.innerHeight ? Math.max(0, at.y - box.height) : at.y });
    const away = (event: Event) => { if (!ref.current?.contains(event.target as Node)) close(); };
    const esc = (event: globalThis.KeyboardEvent) => { if (event.key === 'Escape') close(); };
    window.addEventListener('pointerdown', away, true);
    window.addEventListener('keydown', esc);
    window.addEventListener('blur', close);
    return () => { window.removeEventListener('pointerdown', away, true); window.removeEventListener('keydown', esc); window.removeEventListener('blur', close); };
  }, [at]);
  if (!at) return null;
  return <div ref={ref} className="context-menu" style={pos}><MenuList key={`${at.x}-${at.y}`} items={at.items} done={close} /></div>;
}

// ----------------------------------------------------------------------- tabs
export function Tabs({ tabs, active, onChange, className = '' }: { tabs: { id: string; label: string; body: ReactNode }[]; active?: string; onChange?: (id: string) => void; className?: string }) {
  const [own, setOwn] = useState(active ?? tabs[0].id);
  const base = useId();
  const wanted = onChange ? active : own;
  const current = tabs.find((tab) => tab.id === wanted) ?? tabs[0];
  const pick = (id: string) => (onChange ?? setOwn)(id);
  const keys = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    const next = (tabs.indexOf(current) + step + tabs.length) % tabs.length;
    pick(tabs[next].id);
    (event.currentTarget.children[next] as HTMLElement).focus();
    event.preventDefault();
  };
  return <div className={`tabs ${className}`}>
    <div className="tablist" role="tablist" onKeyDown={keys}>
      {tabs.map((tab) => <button key={tab.id} role="tab" id={`${base}-${tab.id}`} aria-selected={tab === current} aria-controls={`${base}-panel`} tabIndex={tab === current ? 0 : -1} onClick={() => pick(tab.id)}>{tab.label}</button>)}
    </div>
    <div className="tabpanel" role="tabpanel" id={`${base}-panel`} aria-labelledby={`${base}-${current.id}`}><Fragment key={current.id}>{current.body}</Fragment></div>
  </div>;
}

// ----------------------------------------------------------------- small parts
export const Group = ({ label, children, className = '' }: { label: ReactNode; children: ReactNode; className?: string }) => <fieldset className={`group ${className}`}><legend>{label}</legend>{children}</fieldset>;

/** An image that shows an icon while loading, or for good if it fails. */
export function Picture({ src, alt, icon = 'image', size = 48, className = '' }: { src?: string; alt: string; icon?: string; size?: number; className?: string }) {
  const [state, setState] = useState<'loading' | 'ok' | 'failed'>('loading');
  useEffect(() => setState('loading'), [src]);
  return <span className={`picture ${className} ${state}`}>
    {src && state !== 'failed' && <img src={src} alt={alt} loading="lazy" draggable={false} onLoad={() => setState('ok')} onError={() => setState('failed')} ref={(img) => { if (img?.complete && img.naturalWidth && state === 'loading') setState('ok'); }} />}
    {state !== 'ok' && <Icon name={icon} size={size} />}
  </span>;
}

export const External = ({ href, children, className = '' }: { href: string; children: ReactNode; className?: string }) => <a className={className} href={href} target="_blank" rel="noopener noreferrer">{children}</a>;

export const Paragraphs = ({ text }: { text: string }) => <>{text.trim().split(/\n{2,}/).map((part, i) => <p key={i}>{part}</p>)}</>;

export function TaskPane({ children }: { children: ReactNode }) { return <aside className="taskpane">{children}</aside>; }
export function TaskGroup({ title, primary, children }: { title: string; primary?: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(true);
  return <section className={`taskgroup ${primary ? 'primary' : ''} ${open ? 'open' : ''}`}>
    <button className="taskgroup-head" aria-expanded={open} onClick={() => setOpen(!open)}><span>{title}</span><i aria-hidden="true"><Glyph name={open ? 'collapse' : 'expand'} size={11} /></i></button>
    {open && <div className="taskgroup-body">{children}</div>}
  </section>;
}
export const TaskLink = ({ icon, children, onClick }: { icon: string; children: ReactNode; onClick: () => void }) => <button className="tasklink" onClick={onClick}><Icon name={icon} /><span>{children}</span></button>;
