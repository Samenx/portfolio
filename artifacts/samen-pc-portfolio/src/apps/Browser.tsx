import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { api } from '@/os/api';
import { fullName, milestones, useContent } from '@/os/content';
import { openProject, projectIcon } from '@/os/files';
import { sound } from '@/os/sound';
import { closeWindow, external, open, updateWindow } from '@/os/system';
import { MenuBar, Picture, type MenuItem } from '@/ui/controls';
import { Icon } from '@/ui/icons';
import type { AppProps } from '.';
import { Sections } from './portfolio';

const HOME = 'http://www.samen-pc.jo/';

export function Browser({ id, args }: AppProps) {
  const content = useContent();
  const [history, setHistory] = useState<string[]>([args.url ?? HOME]);
  const [at, setAt] = useState(0);
  const url = history[at];
  const [address, setAddress] = useState(url);
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0);
  const [visits, setVisits] = useState<number | null>(null);

  const go = (next: string) => {
    let target = next.trim();
    if (!target) return;
    if (!/^[a-z]+:/i.test(target)) target = target.includes('.') && !target.includes(' ') ? `http://${target}` : `http://search.samen-pc.jo/?q=${encodeURIComponent(target)}`;
    if (target === url) { setReload(reload + 1); return; }
    sound.click();
    setHistory([...history.slice(0, at + 1), target]);
    setAt(at + 1);
  };
  useEffect(() => { if (args.url) go(args.url); }, [args]);
  useEffect(() => { setAddress(url); setLoading(true); const timer = setTimeout(() => setLoading(false), 420); return () => clearTimeout(timer); }, [url, reload]);
  useEffect(() => { void api<{ visits: number }>('/visits').then((data) => setVisits(data.visits)).catch(() => {}); }, []);

  let host = '';
  let query = '';
  let path = '/';
  try { const parsed = new URL(url); host = parsed.hostname.replace(/^www\./, ''); path = parsed.pathname; query = parsed.searchParams.get('q') ?? ''; } catch { /* error page below */ }
  const link = (target: string, label: ReactNode) => <button className="link" onClick={() => go(target)}>{label}</button>;

  let title = 'Cannot find server';
  let page: ReactNode;
  if (url === 'samen://cv' && content.cv) {
    title = content.cv.name;
    page = <div className="pdf"><div><button className="btn" onClick={() => external(content.cv!.src)}>Open in a new tab</button><a className="btn" href={content.cv.src} download={content.cv.name}>Save a copy</a></div><iframe src={content.cv.src} title={content.cv.name} /></div>;
  } else if (host === 'samen-pc.jo' && path === '/') {
    title = "SAMEN's Home Page";
    page = <div className="geo">
      <h1>~ Welcome to SAMEN's Home Page ~</h1>
      <p className="ticker"><span>Best viewed in 1024x768 · Under construction since 2005 · Now with 100% more Linux From Scratch · Sign my guestbook!</span></p>
      <div className="geo-cols"><aside><h2>Navigate</h2><ul><li>{link(`${HOME}projects`, 'My projects')}</li><li>{link(`${HOME}links`, 'Cool links')}</li><li><button className="link" onClick={() => open('guestbook')}>Guestbook</button></li><li><button className="link" onClick={() => open('contact')}>E-mail me</button></li></ul><h2>You are visitor</h2><p className="odometer" aria-label={`${visits ?? 'unknown'} visits`}>{String(visits ?? 0).padStart(6, '0').split('').map((digit, i) => <i key={i}>{visits === null ? '-' : digit}</i>)}</p></aside>
        <div><Picture src={content.aboutImage} alt={fullName(content)} icon="about" size={80} className="geo-photo" /><h2>About me</h2><p>{content.about.intro.split('\n')[0]}</p><h2>What's new</h2><ul>{milestones(content).slice(0, 4).map((item) => <li key={item.id}><b>{item.year}</b> {item.title}</li>)}</ul></div></div>
      <Sections app="browser" />
      <footer>This page is part of the <b>Web Ring of People Who Compile Their Own Kernel</b><br />[ {link(`${HOME}projects`, 'Prev')} | {link(`${HOME}random`, 'Random')} | {link(`${HOME}links`, 'Next')} ]</footer>
    </div>;
  } else if (host === 'samen-pc.jo' && path.startsWith('/projects')) {
    title = 'My projects';
    page = <div className="geo"><h1>My projects</h1>{content.projects.map((project) => <section className="geo-project" key={project.id}><Icon name={projectIcon(project)} size={40} /><div><h2>{project.title}</h2><p>{project.description.split('. ')[0].replace(/\.$/, '')}.</p><p><button className="link" onClick={() => openProject(project)}>Run it</button>{project.link && <> · <button className="link" onClick={() => external(project.link)}>{project.link.replace(/^https?:\/\//, '')}</button></>}</p></div></section>)}<p>{link(HOME, '« Back to the home page')}</p></div>;
  } else if (host === 'samen-pc.jo' && path.startsWith('/links')) {
    title = 'Cool links';
    page = <div className="geo"><h1>Cool links</h1><ul className="geo-links">{[['GitHub', content.contact.github, 'All the code'], ['LinkedIn', content.contact.linkedin, 'The serious version'], ...content.projects.filter((item) => !item.link.includes('github.com')).map((item) => [item.title, item.link, item.kicker]), ['Codeforces', 'https://codeforces.com/', 'Where the 200+ problems come from']].map(([name, href, note]) => <li key={name}><button className="link" onClick={() => external(href)}>{name}</button>: {note}</li>)}</ul><p>{link(HOME, '« Back to the home page')}</p></div>;
  } else if (host === 'samen-pc.jo' && path.startsWith('/random')) {
    const pick = content.projects[(at + reload) % Math.max(1, content.projects.length)];
    title = 'Random page';
    page = <div className="geo"><h1>The web ring has chosen</h1><p className="center"><Icon name={pick ? projectIcon(pick) : 'web'} size={96} /></p><p className="center">{pick ? <button className="btn" onClick={() => openProject(pick)}>{pick.title}</button> : 'Nothing'}</p><p className="center">{link(HOME, 'Home')}</p></div>;
  } else if (host === 'search.samen-pc.jo') {
    title = `${query} - SAMEN Search`;
    const words = query.toLowerCase();
    const hits = [...content.projects.map((item) => ({ name: item.title, text: item.description, run: () => openProject(item) })), ...content.experience.map((item) => ({ name: `${item.title}, ${item.org}`, text: item.description ?? '', run: () => open('experience') })), ...content.achievements.map((item) => ({ name: item.title, text: item.description, run: () => open('achievements') })), ...content.skills.map((item) => ({ name: item.name, text: item.items.join(', '), run: () => open('skills', { category: item.id }) })), ...content.sections.map((item) => ({ name: item.title, text: item.description, run: () => open('about') }))].filter((item) => `${item.name} ${item.text}`.toLowerCase().includes(words));
    page = <div className="serp"><h1>SAMEN<b>Search</b></h1><p>{hits.length} results for <b>{query}</b> (0.0{1 + (query.length % 9)} seconds)</p>{hits.map((hit) => { const i = Math.max(0, hit.text.toLowerCase().indexOf(words) - 60); return <section key={hit.name}><button className="link" onClick={hit.run}>{hit.name}</button><p>{i > 0 && '…'}{hit.text.slice(i, i + 190).trim()}…</p></section>; })}<p><button className="link" onClick={() => external(`https://www.google.com/search?q=${encodeURIComponent(query)}`)}>Search the real internet for “{query}”</button></p></div>;
  } else {
    page = <div className="ie-error"><h1><Icon name="info" size={32} /> The page cannot be displayed</h1><p>This browser stopped receiving updates in 2008, and the modern web is afraid of it.</p><hr /><p>Please try the following:</p><ul><li>{/^https?:/.test(url) ? <button className="link" onClick={() => external(url)}>Open {url.slice(0, 80)} in your real browser</button> : 'Check that the address is spelled correctly'}</li><li>Go {link(HOME, 'home')}, where it is safe</li><li>Ask Ahmad to <button className="link" onClick={() => open('contact')}>build a better browser</button></li></ul><p>Cannot find server or DNS Error<br />Internet Explorer</p></div>;
  }
  useEffect(() => updateWindow(id, { title: `${title} - Microsoft Internet Explorer` }), [title]);

  const favorites: MenuItem[] = [{ label: "SAMEN's Home Page", icon: 'home', run: () => go(HOME) }, { label: 'My projects', icon: 'projects', run: () => go(`${HOME}projects`) }, '-', { label: 'GitHub', icon: 'github', run: () => external(content.contact.github) }, { label: 'LinkedIn', icon: 'linkedin', run: () => external(content.contact.linkedin) }, ...content.projects.filter((item) => item.link).map((item): MenuItem => ({ label: item.title, icon: projectIcon(item), run: () => external(item.link) }))];
  return <div className="column ie">
    <MenuBar menus={{ File: [{ label: 'Open this page in your real browser', disabled: !/^https?:/.test(url) || host.endsWith('samen-pc.jo'), run: () => external(url) }, '-', { label: 'Close', run: () => closeWindow(id) }], View: [{ label: 'Refresh', run: () => setReload(reload + 1) }, { label: 'Go home', run: () => go(HOME) }, '-', ...history.map((item, i): MenuItem => ({ label: item.slice(0, 48), checked: i === at, run: () => setAt(i) }))], Favorites: favorites, Help: [{ label: 'Tip of the day', run: () => go('http://search.samen-pc.jo/?q=Linux') }] }} />
    <div className="toolbar">
      <button disabled={at === 0} onClick={() => setAt(at - 1)}><Icon name="back" size={24} /><span>Back</span></button><button disabled={at === history.length - 1} aria-label="Forward" onClick={() => setAt(at + 1)}><Icon name="forward" size={24} /></button>
      <button aria-label="Stop" title="Stop" onClick={() => setLoading(false)}><Icon name="stop" size={22} /></button><button aria-label="Refresh" title="Refresh" onClick={() => setReload(reload + 1)}><Icon name="refresh" size={22} /></button><button aria-label="Home" title="Home" onClick={() => go(HOME)}><Icon name="home" size={22} /></button><i />
      <button onClick={() => open('search')}><Icon name="search" size={22} /><span>Search</span></button><button aria-label="E-mail" title="E-mail" onClick={() => open('contact')}><Icon name="mail" size={22} /></button>
      <span className={`throbber ${loading ? 'on' : ''}`}><Icon name="web" size={24} /></span>
    </div>
    <form className="addressbar" onSubmit={(event: FormEvent) => { event.preventDefault(); go(address); }}><label>Address<span><Icon name="web" /><input value={address} onChange={(event) => setAddress(event.target.value)} onFocus={(event) => event.target.select()} spellCheck={false} autoCapitalize="none" data-testid="ie-address" /></span></label><button><Icon name="go" size={19} /> Go</button></form>
    <div className="ie-page" key={`${url}${reload}`}>{loading ? null : page}</div>
    <footer className="statusbar"><span>{loading ? `Opening page ${url.slice(0, 60)}…` : 'Done'}</span>{loading && <progress />}<span className="status-r"><Icon name="web" /> Internet</span></footer>
  </div>;
}
