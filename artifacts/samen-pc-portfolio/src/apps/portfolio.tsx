import { useState } from 'react';
import { fullName, milestones, useContent, type ExperienceKind, type LinkButton } from '@/os/content';
import { getFolder, openCv, openFolder, openProject, projectIcon } from '@/os/files';
import { discover } from '@/os/settings';
import { closeWindow, external, msgbox, open } from '@/os/system';
import { External, Group, MenuBar, Paragraphs, Picture, Tabs, TaskGroup, TaskLink, TaskPane } from '@/ui/controls';
import { Icon } from '@/ui/icons';
import type { AppProps } from '.';

/** Extra sections the administrator attached to an app. */
export function Sections({ app }: { app: string }) {
  const sections = useContent().sections.filter((section) => section.app === app);
  if (!sections.length) return null;
  return <div className="sections">{sections.map((section) => <section key={section.id}>
    {section.image && <Picture src={section.image} alt="" />}<h3>{section.title}</h3><Paragraphs text={section.description} /><ButtonLink button={section.button} />
  </section>)}</div>;
}
const ButtonLink = ({ button }: { button?: LinkButton }) => (button?.label && button.link ? <button className="btn" onClick={() => external(button.link)}>{button.label}</button> : null);

export function About({ id }: AppProps) {
  const content = useContent();
  const { about, contact } = content;
  const notes = content.sections.filter((section) => section.app === 'about');
  const [device, setDevice] = useState<string[]>(['business-development', 'programming']);
  return <div className="props">
    <Tabs tabs={[
      { id: 'general', label: 'General', body: <div className="sysprops">
        <div className="sys-photo"><Picture src={content.aboutImage} alt={fullName(content)} icon="about" size={96} /></div>
        <dl>
          <dt>System:</dt><dd><b className="sys-name">{fullName(content)}</b><br />{about.details.role}<br />Al Hussein Technical University</dd>
          <dt>Registered to:</dt><dd>SAMEN<br />{about.details.location}</dd>
          <dt>Computer:</dt><dd>Status: {about.details.status}<br />Uptime: {about.details.uptime.replace(/^curiosity:\s*/i, 'curiosity, ')}<br />{content.projects.length} projects, {new Set(content.skills.flatMap((item) => item.items)).size} skills installed</dd>
        </dl>
        <div className="sys-intro"><Paragraphs text={about.intro} /></div>
        <div className="row">{content.cv && <button className="btn" onClick={() => openCv(content)}>View CV</button>}<button className="btn" onClick={() => open('experience')}>Experience</button><button className="btn" onClick={() => openFolder('projects')}>Projects</button><button className="btn" onClick={() => open('contact')}>Contact</button><ButtonLink button={about.button} /></div>
      </div> },
      ...notes.map((note) => ({ id: note.id, label: note.title, body: <div className="sunken reading">{note.image && <Picture src={note.image} alt="" />}<Paragraphs text={note.description} /><ButtonLink button={note.button} /></div> })),
      { id: 'hardware', label: 'Hardware', body: <><p className="tab-lead"><Icon name="chip" size={32} /> The Device Manager lists everything installed in Ahmad's head.</p><div className="sunken devices"><b><Icon name="computer" /> SAMEN-PC</b>{content.skills.map((category) => {
        const shown = device.includes(category.id);
        return <div key={category.id}><button aria-expanded={shown} onClick={() => setDevice(shown ? device.filter((item) => item !== category.id) : [...device, category.id])}><i>{shown ? '−' : '+'}</i><Icon name={category.icon} />{category.name}</button>{shown && <ul>{category.items.map((item) => <li key={item}><Icon name="chip" />{item}</li>)}</ul>}</div>;
      })}</div></> },
      { id: 'restore', label: 'System Restore', body: <><p className="tab-lead"><Icon name="clock" fallback="refresh" size={32} /> Restore points are created every time something good happens.</p><ol className="sunken restore">{milestones(content).map((item) => <li key={item.id}><b>{item.year}</b><span>{item.title}</span></li>)}</ol></> },
      { id: 'remote', label: 'Remote', body: <><Group label="Remote Assistance"><p>Allow Remote Assistance invitations to be sent to this developer</p><div className="row"><button className="btn" onClick={() => open('contact')}>Send an invitation</button></div></Group><Group label="Direct connections"><ul className="plain"><li><Icon name="mail" /> <a href={`mailto:${contact.email}`}>{contact.email}</a></li><li><Icon name="phone" /> <a href={`tel:${contact.phone.replace(/\s/g, '')}`}>{contact.phone}</a></li><li><Icon name="github" /> <External href={contact.github}>{contact.github.replace('https://', '')}</External></li><li><Icon name="linkedin" /> <External href={contact.linkedin}>LinkedIn profile</External></li></ul></Group></> },
    ]} />
    <div className="props-buttons"><button className="btn default" onClick={() => closeWindow(id)}>OK</button><button className="btn" onClick={() => closeWindow(id)}>Cancel</button><button className="btn" disabled>Apply</button></div>
  </div>;
}

const KINDS: [ExperienceKind, string, string][] = [['work', 'Work', 'work'], ['education', 'Education', 'computer'], ['volunteering', 'Volunteering', 'star']];

export function Experience({ id }: AppProps) {
  const content = useContent();
  return <div className="props">
    <Tabs tabs={KINDS.map(([kind, label, icon]) => {
      const entries = content.experience.filter((item) => item.kind === kind);
      return { id: kind, label, body: <div className="sunken jobs">{entries.map((item) => <article key={item.id}><Icon name={icon} size={40} /><div>
        <h3>{item.title}</h3><p className="job-org">{[item.org, item.place].filter(Boolean).join(', ')}</p>{item.period && <p className="job-period">{item.period}</p>}
        {item.description?.trim() && <ul>{item.description.trim().split(/\n+/).map((line) => <li key={line}>{line}</li>)}</ul>}
      </div></article>)}{!entries.length && <p>Nothing here yet.</p>}</div> };
    })} />
    <div className="props-buttons">{content.cv && <button className="btn" onClick={() => openCv(content)}>View CV</button>}<button className="btn" onClick={() => open('contact')}>Contact</button><button className="btn default" onClick={() => closeWindow(id)}>OK</button></div>
  </div>;
}

export function Achievements({ id }: AppProps) {
  const content = useContent();
  const [current, setCurrent] = useState(content.achievements[0]?.id);
  const item = content.achievements.find((entry) => entry.id === current) ?? content.achievements[0];
  const text = (value: string) => content.achievements.some((entry) => `${entry.title} ${entry.description}`.includes(value));
  const related = content.projects.find((project) => item && new RegExp(`\\b${project.id}\\b|\\b${project.title.split(' ')[0]}\\b`, 'i').test(`${item.title} ${item.description}`));
  const medal = (title: string) => (/1st/i.test(title) ? 'gold' : /2nd/i.test(title) ? 'silver' : /3rd/i.test(title) ? 'bronze' : 'blue');
  return <div className="column">
    <MenuBar menus={{ Game: [{ label: 'Projects behind these', icon: 'projects', run: () => openFolder('projects') }, '-', { label: 'Exit', run: () => closeWindow(id) }], Help: [{ label: 'Congratulate Ahmad', icon: 'mail', run: () => open('contact', { subject: 'Congratulations' }) }] }} />
    <div className="ach">
      <div className="ach-stats">{[['Trophies', content.achievements.filter((entry) => /place/i.test(entry.title)).length], ...(text('200') ? [['Problems solved', '200+']] : []), ...(text('1009') ? [['Codeforces max', '1009']] : [])].map(([label, value]) => <div key={label}><b>{value}</b><span>{label}</span></div>)}</div>
      <div className="ach-main">
        <div className="ach-list" role="listbox" aria-label="Achievements">{content.achievements.map((entry) => <button key={entry.id} role="option" aria-selected={entry === item} className={entry === item ? 'selected' : ''} onClick={() => setCurrent(entry.id)}><span className={`medal ${medal(entry.title)}`}><Icon name={/place/i.test(entry.title) ? 'achievements' : 'star'} size={26} /></span><span><b>{entry.title}</b><small>{entry.year}</small></span></button>)}</div>
        {item && <article className="ach-detail" key={item.id}><Picture src={item.image} alt={item.title} icon="achievements" size={96} /><h3>{item.title}</h3><p>{item.description.trim()}</p><div className="row">{related && <button className="btn" onClick={() => openProject(related)}><Icon name={projectIcon(related)} /> Open {related.title}</button>}<ButtonLink button={item.button} /></div></article>}
      </div>
      <Sections app="achievements" />
    </div>
  </div>;
}

const REMOVAL: Record<string, string> = {
  C: 'Cannot uninstall C. The following programs depend on it:\n\nLinux, Bash, Git, Python, this computer, most other computers.',
  JavaScript: 'JavaScript cannot be uninstalled.\n\nMany have tried.',
  'Zoho CRM': 'Zoho CRM could not be removed.\n\nA follow-up has been scheduled for Sunday.',
  'Follow-ups': 'Just checking in to see whether you still want to remove Follow-ups.',
  Git: 'Uninstalling Git has caused a merge conflict in your decision.\n\nPlease resolve it by keeping Git.',
  'Problem Solving': 'You are trying to solve a problem by removing Problem Solving.',
  Linux: 'rm: cannot remove Linux: it was built from source and took all weekend.',
  SQL: 'DELETE FROM skills WHERE name = SQL;\n\nError: foreign key constraint. SEER and Mentora reference this row.',
};

export function Skills({ args }: AppProps) {
  const content = useContent();
  const [category, setCategory] = useState<string>(args.category ?? 'all');
  const [open_, setOpen] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const squash = (value: string) => value.toLowerCase().replace(/\.js$|[^a-z0-9+#]/g, '');
  const rows = content.skills.filter((item) => category === 'all' || item.id === category).flatMap((item) => item.items.map((name) => ({ name, category: item }))).filter((row, i, all) => all.findIndex((other) => other.name === row.name) === i && row.name.toLowerCase().includes(query.toLowerCase()));
  const uses = (name: string) => content.projects.filter((project) => project.tags.some((tag) => squash(tag) === squash(name)));
  const remove = (name: string) => { discover('uninstall'); void msgbox({ title: 'Add or Remove Programs', icon: 'error', text: REMOVAL[name] ?? `${name} could not be removed.\n\nIt is currently in use by Ahmad.` }); };
  return <div className="skills">
    <nav aria-label="Skill categories"><button className={category === 'all' ? 'on' : ''} onClick={() => setCategory('all')}><Icon name="skills" size={32} />All Programs</button>{content.skills.map((item) => <button key={item.id} className={category === item.id ? 'on' : ''} onClick={() => setCategory(item.id)}><Icon name={item.icon} size={32} />{item.name}</button>)}</nav>
    <div className="skills-main">
      <header><span>Currently installed skills: <b>{rows.length}</b></span><label>Find: <input value={query} onChange={(event) => setQuery(event.target.value)} /></label></header>
      <div className="sunken skill-list">{rows.map((row) => { const shown = open_ === row.name; const used = uses(row.name); return <div key={row.name} className={`skill ${shown ? 'on' : ''}`}>
        <button className="skill-row" aria-expanded={shown} onClick={() => setOpen(shown ? null : row.name)}><Icon name={row.category.icon} size={20} /><b>{row.name}</b><span>{row.category.name}</span></button>
        {shown && <div className="skill-more"><p>{row.category.blurb}.{used.length > 0 && <> Used in {used.map((project, i) => <span key={project.id}>{i > 0 && ', '}<button className="link" onClick={() => openProject(project)}>{project.title}</button></span>)}.</>}</p><div><span>To remove this skill from Ahmad, click Remove.</span><button className="btn" onClick={() => remove(row.name)}>Change/Remove</button></div></div>}
      </div>; })}{!rows.length && <p className="files-empty">No installed skill matches “{query}”. Ahmad would probably learn it, though.</p>}</div>
      <Sections app="skills" />
    </div>
  </div>;
}

/** Desktop programs created by the administrator. */
export function Custom({ args }: AppProps) {
  const content = useContent();
  const app = content.apps.find((item) => item.id === args.key);
  if (!app) return <p className="files-empty">This program has been removed.</p>;
  const home = getFolder('programs', content);
  return <div className="split"><TaskPane><TaskGroup title="Other Places"><TaskLink icon={home.icon} onClick={() => openFolder('programs')}>{home.title}</TaskLink><TaskLink icon="projects" onClick={() => openFolder('projects')}>My Projects</TaskLink></TaskGroup></TaskPane>
    <article className="doc"><h1>{app.title}</h1>{app.image && <Picture src={app.image} alt="" />}<Paragraphs text={app.description} /><ButtonLink button={app.button} /><Sections app={`custom-${app.id}`} /></article></div>;
}
