import { useEffect, useRef, useState } from 'react';
import { APPS, type AppId } from '@/os/apps';
import { useContent } from '@/os/content';
import { openCustom, openFolder, openProject, projectIcon } from '@/os/files';
import { open, setPhase, system } from '@/os/system';
import { MenuList, Picture, type MenuItem } from '@/ui/controls';
import { Icon } from '@/ui/icons';

export function StartMenu() {
  const content = useContent();
  const [sub, setSub] = useState<'programs' | 'recent' | null>(null);
  const ref = useRef<HTMLElement>(null);
  const close = () => system.set({ start: false });
  useEffect(() => {
    const away = (event: PointerEvent) => { const target = event.target as HTMLElement; if (!ref.current?.contains(target) && !target.closest('.start')) close(); };
    const esc = (event: KeyboardEvent) => { if (event.key === 'Escape') close(); };
    window.addEventListener('pointerdown', away, true);
    window.addEventListener('keydown', esc);
    return () => { window.removeEventListener('pointerdown', away, true); window.removeEventListener('keydown', esc); };
  }, []);
  const go = (run: () => void) => () => { close(); run(); };
  const program = (id: AppId, label: string): MenuItem => ({ label, icon: APPS[id].icon, run: () => open(id) });
  const programs: MenuItem[] = [
    { label: 'Accessories', icon: 'folder', sub: [program('calc', 'Calculator'), program('terminal', 'Command Prompt'), program('notepad', 'Notepad'), program('paint', 'Paint'), { label: 'Windows Explorer', icon: 'folder', run: () => openFolder('documents') }] },
    { label: 'Games', icon: 'folder', sub: [program('mines', 'Minesweeper'), program('snake', 'Snake')] },
    { label: 'Projects', icon: 'folder', sub: content.projects.map((project) => ({ label: project.title, icon: projectIcon(project), run: () => openProject(project) })) },
    { label: 'System Tools', icon: 'folder', sub: [program('taskmgr', 'Task Manager'), program('display', 'Display'), program('sounds', 'Sounds'), program('clock', 'Date and Time'), program('admin', 'Computer Management')] },
    ...(content.apps.length ? ['-' as const, ...content.apps.map((app): MenuItem => ({ label: app.title, icon: app.icon || 'exe', run: () => openCustom(app) }))] : []),
    '-',
    program('about', 'About Ahmad'), program('experience', 'Experience'), program('achievements', 'Achievements'), program('skills', 'Skills'), program('guestbook', 'Guestbook'), program('browser', 'Internet Explorer'), program('contact', 'Outlook Express'), program('media', 'Windows Media Player'),
  ];
  const left: [string, string, () => void, string?][] = [
    ['about', 'About Ahmad', () => open('about')], ['projects', 'My Projects', () => openFolder('projects')], ['work', 'Experience', () => open('experience')], ['skills', 'Skills', () => open('skills')], ['achievements', 'Achievements', () => open('achievements')], ['guestbook', 'Guestbook', () => open('guestbook')], ['terminal', 'Command Prompt', () => open('terminal')], ['mines', 'Minesweeper', () => open('mines')],
  ];
  const right: ([string, string, () => void] | '-' | 'recent')[] = [
    ['documents', 'My Documents', () => openFolder('documents')], 'recent', ['pictures', 'My Pictures', () => openFolder('pictures')], ['music', 'My Music', () => openFolder('music')], ['computer', 'My Computer', () => openFolder('computer')], '-',
    ['control', 'Control Panel', () => openFolder('control')], ['professional', 'Professional View', () => setPhase('professional')], '-',
    ['help', 'Help and Support', () => open('help')], ['search', 'Search', () => open('search')], ['run', 'Run…', () => open('run')],
  ];
  return <aside className="startmenu" ref={ref} aria-label="Start menu" data-testid="start-menu">
    <header><Picture src={content.aboutImage} alt="" icon="about" size={36} className="avatar" /><b>SAMEN</b></header>
    <div className="start-cols">
      <div className="start-left" onPointerEnter={() => sub === 'recent' && setSub(null)}>
        <button onClick={go(() => open('browser'))}><Icon name="browser" size={32} /><span><b>Internet</b><small>Internet Explorer</small></span></button>
        <button onClick={go(() => open('contact'))}><Icon name="mail" size={32} /><span><b>E-mail Ahmad</b><small>Outlook Express</small></span></button>
        <hr />
        {left.map(([icon, label, run]) => <button key={label} onClick={go(run)}><Icon name={icon} size={30} /><span>{label}</span></button>)}
        <hr className="push" />
        <button className={`all-programs ${sub === 'programs' ? 'open' : ''}`} aria-haspopup="menu" aria-expanded={sub === 'programs'} onClick={() => setSub(sub === 'programs' ? null : 'programs')} onPointerEnter={(event) => event.pointerType === 'mouse' && setSub('programs')}><b>All Programs</b><Icon name="go" size={20} /></button>
        {sub === 'programs' && <MenuList items={programs} done={close} className="programs" />}
      </div>
      <div className="start-right" onPointerEnter={() => sub === 'programs' && setSub(null)}>
        {right.map((item, i) => item === '-' ? <hr key={i} /> : item === 'recent' ? <div key={i} className="start-recent">
          <button className={sub === 'recent' ? 'open' : ''} aria-haspopup="menu" aria-expanded={sub === 'recent'} onClick={() => setSub(sub === 'recent' ? null : 'recent')} onPointerEnter={(event) => event.pointerType === 'mouse' && setSub('recent')}><Icon name="file" size={22} /><b>My Recent Documents</b><i>▶</i></button>
          {sub === 'recent' && <MenuList items={content.projects.map((project) => ({ label: project.title, icon: projectIcon(project), run: () => openProject(project) }))} done={close} className="submenu" />}
        </div> : <button key={i} onClick={go(item[2])} onPointerEnter={() => setSub(null)}><Icon name={item[0]} size={22} />{i < 5 ? <b>{item[1]}</b> : <span>{item[1]}</span>}</button>)}
      </div>
    </div>
    <footer><button onClick={() => system.set({ start: false, shutdownDialog: 'logoff' })}><Icon name="logoff" size={22} /> Log Off</button><button onClick={() => system.set({ start: false, shutdownDialog: 'off' })}><Icon name="power" size={22} /> Turn Off Computer</button></footer>
  </aside>;
}
