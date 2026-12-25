import { useEffect, useRef, useState, type FormEvent } from 'react';
import { APPS, type AppId } from '@/os/apps';
import { useContent } from '@/os/content';
import { getFolder, launch, openFolder, openProject, projectIcon } from '@/os/files';
import { discover, memory, SAVERS, SECRETS, settings, THEMES, WALLPAPERS, type Saver, type Theme } from '@/os/settings';
import { sound } from '@/os/sound';
import { bsod, closeWindow, focusWindow, msgbox, open, setPhase, system } from '@/os/system';
import { SaverCanvas } from '@/shell/Screensaver';
import { Group, MenuBar, Picture, Tabs, TaskGroup, TaskLink, TaskPane } from '@/ui/controls';
import { Icon } from '@/ui/icons';
import type { AppProps } from '.';

export function Run({ id }: AppProps) {
  const content = useContent();
  const [value, setValue] = useState('');
  const go = (event: FormEvent) => { event.preventDefault(); if (!value.trim()) return; if (launch(value, content)) closeWindow(id); else void msgbox({ title: value, icon: 'error', text: `Windows cannot find '${value}'. Make sure you typed the name correctly, and then try again. To search for a file, click the Start button, and then click Search.` }); };
  return <form className="run" onSubmit={go}><div><Icon name="run" size={36} /><p>Type the name of a program, folder, document, or Internet resource, and Windows will open it for you.</p></div><label>Open: <input list="run-list" data-autofocus value={value} onChange={(event) => setValue(event.target.value)} spellCheck={false} autoCapitalize="none" /></label><datalist id="run-list">{['cmd', 'winmine', 'mspaint', 'calc', 'iexplore', 'taskmgr', 'control', 'projects', 'cv', ...content.projects.map((item) => item.id)].map((name) => <option key={name} value={name} />)}</datalist><footer><button className="btn default">OK</button><button type="button" className="btn" onClick={() => closeWindow(id)}>Cancel</button><button type="button" className="btn" onClick={() => openFolder('programs')}>Browse…</button></footer></form>;
}

export function Search({ args }: AppProps) {
  const content = useContent();
  const [query, setQuery] = useState<string>(args.query ?? '');
  const words = query.trim().toLowerCase();
  const seen = new Set<string>();
  const everything = [
    ...content.projects.map((item) => ({ name: item.title, where: 'My Projects', icon: projectIcon(item), text: `${item.description} ${item.tags.join(' ')}`, run: () => openProject(item) })),
    ...content.experience.map((item) => ({ name: `${item.title}, ${item.org}`, where: 'Experience', icon: 'work', text: item.description ?? '', run: () => { open('experience'); } })),
    ...content.achievements.map((item) => ({ name: item.title, where: 'Achievements', icon: 'achievements', text: item.description, run: () => { open('achievements'); } })),
    ...content.skills.flatMap((item) => item.items.map((skill) => ({ name: skill, where: `Skills: ${item.name}`, icon: item.icon, text: '', run: () => { open('skills', { category: item.id }); } }))),
    ...(Object.keys(APPS) as AppId[]).filter((key) => 'blurb' in APPS[key] && !['project', 'secret', 'viewer', 'explorer'].includes(key)).map((key) => ({ name: APPS[key].title, where: 'Program Files', icon: APPS[key].icon, text: (APPS[key] as { blurb: string }).blurb, run: () => { open(key); } })),
    ...['documents', 'c', 'system32', 'recycle', 'music', 'network', 'control'].flatMap((key) => { const folder = getFolder(key, content); return folder.nodes.filter((node) => key !== 'control' || node.id.startsWith('skill-')).map((node) => ({ name: node.name, where: folder.path, icon: node.icon, text: node.tip ?? '', run: () => { if (node.folder) openFolder(node.folder); else node.run?.(); } })); }),
  ].filter((item) => { const key = `${item.name}|${item.where}`; if (seen.has(key)) return false; seen.add(key); return true; });
  const hits = words ? everything.filter((item) => `${item.name} ${item.text}`.toLowerCase().includes(words)) : [];
  return <div className="split search"><aside className="companion"><form onSubmit={(event) => event.preventDefault()}><p><b>What are you looking for?</b></p><input data-autofocus value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Search for" placeholder="React, trophy, coffee…" /><p>Searches projects, skills, achievements, programs and files as you type.</p></form><Icon name="search" size={90} /></aside>
    <div className="search-hits">{words ? hits.length ? hits.map((hit) => <button key={`${hit.name}${hit.where}`} onClick={hit.run}><Icon name={hit.icon} size={28} /><span><b>{hit.name}</b><small>{hit.where}</small></span></button>) : <p className="files-empty">Search is complete. There are no results to display.</p> : <p className="files-empty">To start your search, type something on the left.</p>}</div></div>;
}

export function Display({ id }: AppProps) {
  const [draft, setDraft] = useState(() => settings.get());
  const live = settings.use((state) => state);
  const keys = ['theme', 'wallpaper', 'saver', 'saverMinutes', 'crt'] as const;
  const dirty = keys.some((key) => draft[key] !== live[key]);
  const apply = () => { const { theme, wallpaper, saver, saverMinutes, crt } = draft; settings.set({ theme, wallpaper, saver, saverMinutes, crt }); };
  const monitor = (inner: React.ReactNode) => <div className="monitor"><div>{inner}</div></div>;
  const wall = WALLPAPERS[draft.wallpaper]?.css;
  return <div className="props" data-theme={draft.theme}>
    <Tabs tabs={[
      { id: 'themes', label: 'Themes', body: <><p>A theme is a background plus a set of colours, picked with one click.</p><label className="stack">Theme:<select value={draft.theme} onChange={(event) => setDraft({ ...draft, theme: event.target.value as Theme })}>{Object.entries(THEMES).map(([key, name]) => <option key={key} value={key}>{name}</option>)}</select></label><p>Sample:</p><div className="sample" style={{ background: wall }}><Mini title="Active Window" /></div></> },
      { id: 'desktop', label: 'Desktop', body: <>{monitor(<div style={{ background: wall }} />)}<label className="stack">Background:<select size={6} value={draft.wallpaper} onChange={(event) => setDraft({ ...draft, wallpaper: event.target.value })}>{Object.entries(WALLPAPERS).map(([key, item]) => <option key={key} value={key}>{item.name}</option>)}</select></label></> },
      { id: 'saver', label: 'Screen Saver', body: <>{monitor(<SaverCanvas saver={draft.saver} />)}<Group label="Screen saver"><div className="row"><select aria-label="Screen saver" value={draft.saver} onChange={(event) => setDraft({ ...draft, saver: event.target.value as Saver })}>{Object.entries(SAVERS).map(([key, name]) => <option key={key} value={key}>{name}</option>)}</select><button className="btn" disabled={draft.saver === 'none'} onClick={() => { settings.set({ saver: draft.saver }); system.set({ saver: true }); }}>Preview</button></div><label>Wait: <input type="number" min={1} max={60} value={draft.saverMinutes} onChange={(event) => setDraft({ ...draft, saverMinutes: Math.max(1, Math.min(60, Number(event.target.value) || 1)) })} /> minutes</label></Group></> },
      { id: 'appearance', label: 'Appearance', body: <><div className="sample" style={{ background: wall }}><Mini title="Inactive Window" inactive /><Mini title="Active Window" /></div><Group label="Color scheme">{Object.entries(THEMES).map(([key, name]) => <label key={key} className="radio"><input type="radio" name="scheme" checked={draft.theme === key} onChange={() => setDraft({ ...draft, theme: key as Theme })} /> {key === 'blue' ? 'Default (blue)' : name}</label>)}</Group></> },
      { id: 'settings', label: 'Settings', body: <>{monitor(<div className={draft.crt ? 'crt-sample' : ''} style={{ background: wall }} />)}<Group label="Display"><p>{innerWidth} by {innerHeight} pixels, highest (32 bit)</p><label className="radio"><input type="checkbox" checked={draft.crt} onChange={(event) => setDraft({ ...draft, crt: event.target.checked })} /> This is a CRT monitor (scan lines and a soft glow)</label></Group></> },
    ]} />
    <div className="props-buttons"><button className="btn default" onClick={() => { apply(); closeWindow(id); }}>OK</button><button className="btn" onClick={() => closeWindow(id)}>Cancel</button><button className="btn" disabled={!dirty} onClick={apply}>Apply</button></div>
  </div>;
}
const Mini = ({ title, inactive }: { title: string; inactive?: boolean }) => <div className={`mini window ${inactive ? '' : 'active'}`} aria-hidden="true"><div className="titlebar"><h2>{title}</h2><div className="title-buttons"><button tabIndex={-1} className="tb-min" /><button tabIndex={-1} className="tb-max" /><button tabIndex={-1} className="tb-close" /></div></div><div className="window-body"><p>Window Text</p></div></div>;

export function Sounds({ id }: AppProps) {
  const { volume, muted } = settings.use((state) => state);
  const names = Object.keys(sound) as (keyof typeof sound)[];
  const [picked, setPicked] = useState<keyof typeof sound>('startup');
  return <div className="props"><Tabs tabs={[
    { id: 'volume', label: 'Volume', body: <Group label="Device volume"><label className="stack">Low to high<input type="range" min="0" max="1" step="0.05" value={volume} onChange={(event) => settings.set({ volume: Number(event.target.value) })} onPointerUp={() => sound.ding()} /></label><label className="radio"><input type="checkbox" checked={muted} onChange={(event) => settings.set({ muted: event.target.checked })} /> Mute</label></Group> },
    { id: 'sounds', label: 'Sounds', body: <><p>Every sound here is generated by code when it plays. There are no recordings.</p><label className="stack">Program events:<select size={9} value={picked} onChange={(event) => setPicked(event.target.value as keyof typeof sound)}>{names.map((name) => <option key={name} value={name}>{name[0].toUpperCase() + name.slice(1)}</option>)}</select></label><div className="row"><button className="btn" onClick={() => sound[picked]()}>▶ Play</button></div></> },
  ]} /><div className="props-buttons"><button className="btn default" onClick={() => closeWindow(id)}>OK</button></div></div>;
}

export function TaskManager({ id }: AppProps) {
  const { windows } = system.use((state) => state);
  const [picked, setPicked] = useState<string>('');
  const [tick, setTick] = useState(0);
  const history = useRef<number[]>(Array(60).fill(0));
  const [fps, setFps] = useState(60);
  useEffect(() => {
    let frames = 0; let frame = 0; let last = performance.now();
    const loop = (now: number) => { frames++; if (now - last > 1000) { const rate = Math.round((frames * 1000) / (now - last)); setFps(rate); history.current = [...history.current.slice(1), rate]; frames = 0; last = now; setTick((n) => n + 1); } frame = requestAnimationFrame(loop); };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, []);
  const apps = windows.filter((win) => win.app !== 'msgbox');
  const processes = [{ key: 'system', name: 'System', mem: 236 }, { key: 'explorer', name: 'explorer.exe', mem: 18204 }, { key: 'curiosity', name: 'curiosity.exe', mem: 65536 }, { key: 'coffee', name: 'coffee.exe', mem: 418 }, ...apps.map((win) => ({ key: String(win.id), name: `${win.app}.exe`, mem: 2000 + win.id * 731 }))];
  const end = async (key: string) => {
    if (!key) return;
    setPicked('');
    if (key === 'system') { if (await msgbox({ title: 'Task Manager Warning', icon: 'warning', text: 'Ending System will do exactly what you think it will do. Continue?', buttons: ['Yes', 'No'] }) === 'Yes') bsod(); }
    else if (key === 'explorer') { system.set({ explorerDead: true }); sound.minimize(); setTimeout(() => { system.set({ explorerDead: false }); sound.logon(); }, 4000); }
    else if (key === 'curiosity') void msgbox({ title: 'Unable to Terminate Process', icon: 'error', text: 'The operation could not be completed.\n\ncuriosity.exe is a critical process of Ahmad and cannot be ended.' });
    else if (key === 'coffee') void msgbox({ title: 'Task Manager Warning', icon: 'warning', text: 'Ending coffee.exe can cause undesired results, including loss of developer.' });
    else closeWindow(Number(key));
  };
  const memoryUse = Math.round(((performance as unknown as { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize ?? 0) / 1048576);
  return <div className="column taskmgr" data-tick={tick}>
    <MenuBar menus={{ File: [{ label: 'New Task (Run…)', run: () => open('run') }, '-', { label: 'Exit Task Manager', run: () => closeWindow(id) }], 'Shut Down': [{ label: 'Stand By', run: () => system.set({ saver: true }) }, { label: 'Turn Off', run: () => system.set({ shutdownDialog: 'off' }) }, { label: 'Log Off SAMEN', run: () => system.set({ shutdownDialog: 'logoff' }) }] }} />
    <Tabs className="fill" tabs={[
      { id: 'apps', label: 'Applications', body: <><div className="sunken table-wrap"><table><thead><tr><th>Task</th><th>Status</th></tr></thead><tbody>{apps.map((win) => <tr key={win.id} className={picked === String(win.id) ? 'selected' : ''} onClick={() => setPicked(String(win.id))} onDoubleClick={() => focusWindow(win.id)}><td><button className="cell"><Icon name={win.icon} /> {win.title}</button></td><td>Running</td></tr>)}</tbody></table></div><div className="row end"><button className="btn" disabled={!picked} onClick={() => void end(picked)}>End Task</button><button className="btn" disabled={!picked} onClick={() => focusWindow(Number(picked))}>Switch To</button><button className="btn" onClick={() => open('run')}>New Task…</button></div></> },
      { id: 'processes', label: 'Processes', body: <><div className="sunken table-wrap"><table><thead><tr><th>Image Name</th><th>User Name</th><th>Mem Usage</th></tr></thead><tbody>{processes.map((row) => <tr key={row.key} className={picked === row.key ? 'selected' : ''} onClick={() => setPicked(row.key)}><td><button className="cell">{row.name}</button></td><td>{row.key === 'system' ? 'SYSTEM' : 'SAMEN'}</td><td>{row.mem.toLocaleString('en-US')} K</td></tr>)}</tbody></table></div><div className="row end"><button className="btn" disabled={!picked} onClick={() => void end(picked)}>End Process</button></div></> },
      { id: 'performance', label: 'Performance', body: <><Group label="Frames per second, measured now"><div className="perf"><b>{fps}</b><svg viewBox="0 0 240 80" preserveAspectRatio="none" aria-label="Frame rate history"><path d={Array.from({ length: 11 }, (_x, i) => `M${i * 24} 0V80`).join('') + Array.from({ length: 5 }, (_x, i) => `M0 ${i * 20}H240`).join('')} stroke="#0a5c0a" fill="none" /><polyline points={history.current.map((v, i) => `${(i * 240) / 59},${80 - Math.min(78, (v / 144) * 80)}`).join(' ')} fill="none" stroke="#3f3" strokeWidth="1.500" /></svg></div></Group><Group label="Totals"><dl className="totals"><dt>Windows open</dt><dd>{apps.length}</dd><dt>Page memory</dt><dd>{memoryUse ? `${memoryUse} MB` : 'not reported'}</dd><dt>CPU cores</dt><dd>{navigator.hardwareConcurrency ?? '?'}</dd><dt>Up time</dt><dd>{Math.floor(performance.now() / 60000)} min</dd></dl></Group></> },
    ]} />
    <footer className="statusbar"><span>Processes: {processes.length}</span><span>FPS: {fps}</span></footer>
  </div>;
}

const TOUR = [
  { title: 'Welcome to SAMEN-PC', icon: 'computer', text: 'This is a portfolio that thinks it is a computer from 2001. Windows move, menus open, games work. The work inside is real.', act: null },
  { title: 'The projects', icon: 'projects', text: 'Five projects live in My Projects. Each one is a program with a small working demo: a sea map, a plant finder, a kernel boot, a Linux build and a database.', act: ['Open My Projects', () => openFolder('projects')] },
  { title: 'The person', icon: 'about', text: 'System Properties tells you who Ahmad is. Achievements lists the competitions, and Add or Remove Programs lists every skill, with the projects that used it.', act: ['Open About Ahmad', () => { open('about'); }] },
  { title: 'Leave a mark', icon: 'guestbook', text: 'Sign the Guestbook, set a Minesweeper record, or draw something in Paint and send it to the gallery. Those are shared with every visitor.', act: ['Open the Guestbook', () => { open('guestbook'); }] },
  { title: 'Get in touch', icon: 'mail', text: 'Outlook Express goes straight to the inbox Ahmad reads. If you are hiring, that is the button. If you are in a hurry, Professional View puts everything on one page.', act: ['Write to Ahmad', () => { open('contact'); }] },
] as const;

export function Help({ args }: AppProps) {
  const [step, setStep] = useState(0);
  const [topic, setTopic] = useState<string>(args.tour ? 'tour' : 'start');
  useEffect(() => { if (args.tour) { setTopic('tour'); setStep(0); } }, [args]);
  const slide = TOUR[step];
  const { found } = memory.use((state) => state);
  const topics: Record<string, [string, string, React.ReactNode]> = {
    tour: ['tour', 'Take the tour', <div className="tour"><div className="tour-slide" key={step}><Icon name={slide.icon} size={110} /><div><h1>{slide.title}</h1><p>{slide.text}</p>{slide.act && <button className="btn" onClick={slide.act[1]}>{slide.act[0]}</button>}</div></div><footer><span>{step + 1} of {TOUR.length}</span><button className="btn" disabled={!step} onClick={() => setStep(step - 1)}>Back</button><button className="btn default" disabled={step === TOUR.length - 1} onClick={() => setStep(step + 1)}>Next</button></footer></div>],
    start: ['computer', 'Using the desktop', <article className="doc"><h1>Using the desktop</h1><ul><li><b>Open something:</b> double-click it, or tap once on a phone.</li><li><b>Move a window:</b> drag its title bar. Drag any edge to resize it.</li><li><b>Right-click</b> the desktop, an icon, a title bar or the taskbar for more options.</li><li><b>Move icons</b> by dragging them. Right-click the desktop to put them back.</li><li><b>Change the look:</b> Display Properties has three colour schemes, wallpapers, screen savers and a CRT mode.</li></ul><p><button className="btn" onClick={() => open('display')}>Open Display Properties</button></p></article>],
    keys: ['key', 'Keyboard', <article className="doc"><h1>Keyboard</h1><ul><li><b>Tab</b> and the <b>arrow keys</b> move between icons, tabs and menus. <b>Enter</b> opens.</li><li><b>Escape</b> closes menus and message boxes.</li><li><b>Up</b> in the Command Prompt repeats your last command. <b>Tab</b> completes it.</li></ul></article>],
    privacy: ['shield', 'What is stored', <article className="doc"><h1>What is stored</h1><p>Your settings, icon positions, notes and the name you type are kept in this browser only.</p><p>Guestbook notes, high scores, approved paintings and messages to Ahmad are saved on the server. Only Ahmad can read the messages.</p><p>There is a visit counter. It counts visits, not people, and there is no tracking script. To stop spam, a scrambled form of your address is kept for a day.</p><p><button className="btn" onClick={() => void (async () => { if (await msgbox({ title: 'Clear stored data', icon: 'question', text: 'Forget your settings, notes and name on this browser?', buttons: ['Yes', 'No'] }) === 'Yes') { localStorage.removeItem('samen-pc-memory'); localStorage.removeItem('samen-pc-settings'); location.reload(); } })()}>Clear this browser's data</button></p></article>],
    secrets: ['secret', 'Hidden things', <article className="doc"><h1>Hidden things</h1><p>{found.length} of {Object.keys(SECRETS).length} found so far.</p><ul>{Object.entries(SECRETS).map(([key, name]) => <li key={key}>{found.includes(key) ? <b>{name}</b> : '?????'}</li>)}</ul><p>Try things you were told not to do.</p></article>],
  };
  const [, , body] = topics[topic];
  return <div className="split help"><TaskPane><TaskGroup primary title="Pick a Help topic">{Object.entries(topics).map(([key, [icon, name]]) => <TaskLink key={key} icon={icon} onClick={() => setTopic(key)}>{name}</TaskLink>)}</TaskGroup><TaskGroup title="Ask for assistance"><TaskLink icon="mail" onClick={() => open('contact')}>Ask Ahmad directly</TaskLink><TaskLink icon="professional" onClick={() => setPhase('professional')}>Skip to the one-page version</TaskLink></TaskGroup></TaskPane><div className="help-body">{body}</div></div>;
}

export function Secret() {
  const { found } = memory.use((state) => state);
  const content = useContent();
  const [lights, setLights] = useState(true);
  useEffect(() => discover('secret'), []);
  const all = found.length === Object.keys(SECRETS).length;
  return <div className={`secret ${lights ? '' : 'dark'}`}>
    <h1>The Developer Room</h1>
    <p>You found the back of the machine. This is where the portfolio is held together with cable ties.</p>
    <div className="shelf">
      <button onClick={() => { sound.beep(); void msgbox({ title: 'Rubber duck', icon: 'duck', silent: true, text: 'You explain the bug to the duck.\n\nHalfway through the sentence, you see the problem.' }); }}><Icon name="duck" size={56} /><span>Debugger</span></button>
      <button onClick={() => { discover('coffee'); void msgbox({ title: 'Coffee machine', icon: 'warning', text: 'Refills today: 4.\nRecommended maximum: 3.\n\nThe machine has filed a complaint.' }); }}><Icon name="coffee" fallback="gharsa" size={56} /><span>Life support</span></button>
      <button onClick={() => setLights(!lights)}><Icon name="standby" size={56} /><span>{lights ? 'Lights off' : 'Lights on'}</span></button>
      <button onClick={() => void msgbox({ title: 'DO NOT PRESS', icon: 'warning', text: 'The label says DO NOT PRESS. Press it?', buttons: ['Press it', 'Walk away'] }).then((answer) => { if (answer === 'Press it') bsod(); })}><Icon name="power" size={56} /><span>Do not press</span></button>
    </div>
    <h2>Secrets: {found.length} of {Object.keys(SECRETS).length}</h2>
    <ul>{Object.entries(SECRETS).map(([key, name]) => <li key={key} className={found.includes(key) ? 'on' : ''}>{found.includes(key) ? name : '?????'}</li>)}</ul>
    {all && <p><b>You found everything.</b> People who do that are exactly who Ahmad wants to work with. <button className="btn" onClick={() => open('contact', { subject: 'I found every secret on SAMEN-PC' })}>Tell Ahmad</button></p>}
    <Picture src={content.aboutImage} alt="" icon="about" className="secret-photo" />
  </div>;
}
