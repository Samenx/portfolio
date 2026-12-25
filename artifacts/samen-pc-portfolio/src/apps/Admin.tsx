// Computer Management: everything the owner can change, behind a password.
import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { api, ApiError, apiUrl } from '@/os/api';
import { saveContent, useContent, type Content } from '@/os/content';
import type { Drawing } from '@/os/files';
import { sound } from '@/os/sound';
import { msgbox } from '@/os/system';
import { Picture } from '@/ui/controls';
import { Icon, ICON_NAMES } from '@/ui/icons';
import type { AppProps } from '.';

type Field = { key: string; label: string; kind?: 'text' | 'long' | 'image' | 'list' | 'url' | 'app' | 'icon' | 'experience'; required?: boolean };
type Row = Record<string, any> & { id: string };
type ListKey = 'experience' | 'projects' | 'achievements' | 'skills' | 'sections' | 'apps' | 'gallery';

const BUTTON: Field[] = [{ key: 'button.label', label: 'Button text' }, { key: 'button.link', label: 'Button link', kind: 'url' }];
const LISTS: Record<ListKey, { title: string; icon: string; one: string; fields: Field[] }> = {
  experience: { title: 'Experience', icon: 'work', one: 'entry', fields: [{ key: 'title', label: 'Role, degree or activity', required: true }, { key: 'kind', label: 'Show under', kind: 'experience' }, { key: 'org', label: 'Organisation', required: true }, { key: 'place', label: 'Location' }, { key: 'period', label: 'Dates' }, { key: 'description', label: 'Details (one bullet point per line)', kind: 'long' }] },
  projects: { title: 'Projects', icon: 'projects', one: 'project', fields: [{ key: 'title', label: 'Title', required: true }, { key: 'kicker', label: 'Category' }, { key: 'description', label: 'Description', kind: 'long', required: true }, { key: 'tags', label: 'Built with (comma separated)', kind: 'list' }, { key: 'link', label: 'Link', kind: 'url' }, { key: 'image', label: 'Picture', kind: 'image' }] },
  achievements: { title: 'Achievements', icon: 'achievements', one: 'achievement', fields: [{ key: 'title', label: 'Title', required: true }, { key: 'year', label: 'Year', required: true }, { key: 'description', label: 'Description', kind: 'long', required: true }, { key: 'image', label: 'Picture', kind: 'image' }, ...BUTTON] },
  skills: { title: 'Skills', icon: 'skills', one: 'category', fields: [{ key: 'name', label: 'Category', required: true }, { key: 'items', label: 'Skills (comma separated)', kind: 'list', required: true }, { key: 'blurb', label: 'Short description' }, { key: 'icon', label: 'Icon', kind: 'icon' }] },
  sections: { title: 'Extra sections', icon: 'text', one: 'section', fields: [{ key: 'title', label: 'Title', required: true }, { key: 'app', label: 'Show in', kind: 'app' }, { key: 'description', label: 'Text', kind: 'long', required: true }, { key: 'image', label: 'Picture', kind: 'image' }, ...BUTTON] },
  apps: { title: 'Desktop programs', icon: 'exe', one: 'program', fields: [{ key: 'title', label: 'Name', required: true }, { key: 'description', label: 'Text', kind: 'long', required: true }, { key: 'icon', label: 'Icon', kind: 'icon' }, { key: 'image', label: 'Picture', kind: 'image' }, ...BUTTON] },
  gallery: { title: 'My Pictures', icon: 'pictures', one: 'picture', fields: [{ key: 'title', label: 'Title', required: true }, { key: 'src', label: 'Picture', kind: 'image', required: true }] },
};
const PROFILE: Field[] = [{ key: 'about.title', label: 'Full name' }, { key: 'about.intro', label: 'Introduction', kind: 'long' }, { key: 'about.details.role', label: 'Role' }, { key: 'about.details.location', label: 'Location' }, { key: 'about.details.status', label: 'Status' }, { key: 'about.details.uptime', label: 'Uptime' }, { key: 'contact.email', label: 'Public e-mail' }, { key: 'contact.phone', label: 'Public phone' }, { key: 'contact.github', label: 'GitHub', kind: 'url' }, { key: 'contact.linkedin', label: 'LinkedIn', kind: 'url' }, { key: 'aboutImage', label: 'Profile photo', kind: 'image' }];

const read = (object: any, path: string) => path.split('.').reduce((value, key) => value?.[key], object);
const write = (object: any, path: string, value: unknown): any => { const [key, ...rest] = path.split('.'); return { ...object, [key]: rest.length ? write(object?.[key], rest.join('.'), value) : value }; };

const MAX_FILE = 3 * 1024 * 1024; // Vercel refuses request bodies over 4.5 MB
function readFile(file: File | undefined, apply: (url: string, name: string, size: string) => void) {
  if (!file) return;
  if (file.size > MAX_FILE) { void msgbox({ title: 'File too large', icon: 'warning', text: 'Please choose a file smaller than 3 MB.' }); return; }
  const reader = new FileReader();
  reader.onload = () => apply(String(reader.result), file.name, `${Math.ceil(file.size / 1024)} KB`);
  reader.readAsDataURL(file);
}

function Fields({ fields, value, onChange, content }: { fields: Field[]; value: any; onChange: (next: any) => void; content: Content }) {
  return <>{fields.map(({ key, label, kind = 'text', required }) => {
    const current = read(value, key) ?? '';
    const set = (next: unknown) => onChange(write(value, key, next));
    let input: ReactNode;
    if (kind === 'long') input = <textarea required={required} rows={7} value={current} onChange={(event) => set(event.target.value)} />;
    else if (kind === 'list') input = <ListInput required={required} value={current || []} onChange={set} />;
    else if (kind === 'icon') input = <span className="row"><Icon name={current || 'exe'} size={28} /><select value={ICON_NAMES.includes(current) ? current : current ? 'custom' : 'exe'} onChange={(event) => set(event.target.value)}>{current && !ICON_NAMES.includes(current) && <option value="custom">Custom picture</option>}{ICON_NAMES.map((name) => <option key={name}>{name}</option>)}</select></span>;
    else if (kind === 'experience') input = <select value={current} onChange={(event) => set(event.target.value)}><option value="work">Work</option><option value="education">Education</option><option value="volunteering">Volunteering</option></select>;
    else if (kind === 'app') input = <select value={current} onChange={(event) => set(event.target.value)}>{[['about', 'About Ahmad (as a tab)'], ['achievements', 'Achievements'], ['skills', 'Skills'], ['browser', 'Internet Explorer home page'], ['guestbook', 'Guestbook'], ['contact', 'Outlook Express inbox'], ...content.apps.map((app) => [`custom-${app.id}`, app.title])].map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select>;
    else if (kind === 'image') input = <span className="admin-image"><Picture src={current} alt="" size={32} /><input required={required} aria-label={label} placeholder="Web address, or choose a file" value={current.startsWith('data:') ? '(new upload, saved when you press Save)' : current} readOnly={current.startsWith('data:')} onChange={(event) => set(event.target.value)} /><label className="btn">Browse…<input type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml" onChange={(event) => readFile(event.target.files?.[0], set)} /></label>{current && <button type="button" className="btn" onClick={() => set('')}>Clear</button>}</span>;
    else input = <input required={required} type={kind === 'url' ? 'url' : 'text'} value={current} onChange={(event) => set(event.target.value)} />;
    const Row = kind === 'image' ? 'div' : 'label'; // the picture field holds its own label for the file button
    return <Row className="admin-field" key={key}><span>{label}</span>{input}</Row>;
  })}</>;
}
/** Keeps the raw text while typing so commas and spaces do not jump around. */
function ListInput({ value, onChange, required }: { value: string[]; onChange: (next: string[]) => void; required?: boolean }) {
  const [text, setText] = useState(value.join(', '));
  return <input required={required} value={text} onChange={(event) => { setText(event.target.value); onChange(event.target.value.split(',').map((item) => item.trim()).filter(Boolean)); }} />;
}

const fail = (error: unknown) => void msgbox({ title: 'Computer Management', icon: 'error', text: (error as Error).message });
const confirmDelete = async (name: string) => (await msgbox({ title: 'Confirm delete', icon: 'warning', text: `Delete “${name}”? This cannot be undone.`, buttons: ['Yes', 'No'] })) === 'Yes';

export function Admin(_props: AppProps) {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  useEffect(() => { void api<{ authenticated: boolean }>('/admin/session').then((data) => setSignedIn(data.authenticated)).catch(() => setSignedIn(false)); }, []);
  if (signedIn === null) return <p className="loading">Checking permissions…</p>;
  return signedIn ? <Console onSignOut={() => setSignedIn(false)} /> : <SignIn onDone={() => setSignedIn(true)} />;
}

function SignIn({ onDone }: { onDone: () => void }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    try { await api('/admin/login', { method: 'POST', body: { password } }); sound.logon(); onDone(); } catch (reason) { sound.error(); setError(reason instanceof ApiError && reason.offline ? 'The administrator server is not reachable from here.' : (reason as Error).message); setPassword(''); }
  };
  return <form className="signin" onSubmit={(event) => void submit(event)}><Icon name="key" size={56} /><h1>Connect to SAMEN-PC</h1><p>Only Ahmad can change this portfolio.</p><label>User name <input value="Administrator" readOnly autoComplete="username" /></label><label>Password <input type="password" data-autofocus required value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" data-testid="admin-password" /></label>{error && <p role="alert" className="form-error">{error}</p>}<button className="btn default">OK</button></form>;
}

type Page = 'messages' | 'guestbook' | 'drawings' | 'profile' | 'cv' | ListKey;

function Console({ onSignOut }: { onSignOut: () => void }) {
  const content = useContent();
  const [page, setPage] = useState<Page>('messages');
  const [health, setHealth] = useState('');
  useEffect(() => { void api<{ database: string }>('/health').then((data) => setHealth(data.database)).catch(() => setHealth('none')); }, []);
  const save = async (next: Content) => { try { await saveContent(next); sound.ding(); return true; } catch (error) { if (error instanceof ApiError && error.status === 401) onSignOut(); fail(error); return false; } };
  const groups: [string, [Page, string, string][]][] = [
    ['From visitors', [['messages', 'mail', 'Messages'], ['guestbook', 'guestbook', 'Guestbook'], ['drawings', 'paint', 'Paintings']]],
    ['Portfolio', [['profile', 'about', 'Profile and contact'], ['cv', 'pdf', 'CV'], ...(Object.keys(LISTS) as ListKey[]).map((key): [Page, string, string] => [key, LISTS[key].icon, LISTS[key].title])]],
  ];
  return <div className="admin">
    <nav aria-label="Management">{groups.map(([name, items]) => <div key={name}><h3>{name}</h3>{items.map(([key, icon, label]) => <button key={key} className={page === key ? 'selected' : ''} onClick={() => setPage(key)}><Icon name={icon} />{label}</button>)}</div>)}
      <footer><p><Icon name="database" /> {health === 'none' ? 'No database connected' : health === 'postgres' ? 'Postgres connected' : health === 'pglite' ? 'Local database' : 'Checking…'}</p><button className="btn" onClick={() => void api('/admin/logout', { method: 'POST' }).then(onSignOut).catch(fail)}>Log off</button></footer></nav>
    <div className="admin-body" key={page}>
      {page === 'messages' ? <Messages /> : page === 'guestbook' ? <GuestbookAdmin /> : page === 'drawings' ? <Drawings /> : page === 'profile' ? <Profile content={content} save={save} /> : page === 'cv' ? <CvAdmin content={content} save={save} /> : <ListAdmin kind={page} content={content} save={save} />}
    </div>
  </div>;
}

type Saver = { content: Content; save: (next: Content) => Promise<boolean> };

function Profile({ content, save }: Saver) {
  const [draft, setDraft] = useState(content);
  return <form onSubmit={(event) => { event.preventDefault(); void save({ ...content, about: draft.about, contact: draft.contact, aboutImage: draft.aboutImage }); }}><h2>Profile and contact</h2><Fields fields={PROFILE} value={draft} onChange={setDraft} content={content} /><div className="row"><button className="btn default">Save</button></div></form>;
}

function CvAdmin({ content, save }: Saver) {
  return <div><h2>CV</h2>{content.cv ? <p><Icon name="pdf" size={32} /> <a href={content.cv.src} target="_blank" rel="noreferrer">{content.cv.name}</a></p> : <p>No CV is published.</p>}<div className="row"><label className="btn">{content.cv ? 'Replace' : 'Upload'} PDF…<input type="file" accept="application/pdf" onChange={(event) => readFile(event.target.files?.[0], (src, name, size) => void save({ ...content, cv: { name, src, size, date: new Date().toLocaleDateString('en-GB') } }))} /></label>{content.cv && <button className="btn" onClick={() => void confirmDelete(content.cv!.name).then((yes) => { if (yes) { const { cv: _cv, ...rest } = content; void save(rest); } })}>Remove</button>}</div></div>;
}

function ListAdmin({ kind, content, save }: Saver & { kind: ListKey }) {
  const { title, one, fields } = LISTS[kind];
  const rows = content[kind] as unknown as Row[];
  const [draft, setDraft] = useState<Row | null>(null);
  const commit = (next: Row[]) => save({ ...content, [kind]: next } as Content);
  const move = (index: number, step: number) => { const next = [...rows]; [next[index], next[index + step]] = [next[index + step], next[index]]; void commit(next); };
  const name = (row: Row) => String(row.title ?? row.name);
  if (draft) return <form onSubmit={(event) => { event.preventDefault(); const row = draft.id ? draft : { ...draft, id: crypto.randomUUID() }; void commit(draft.id ? rows.map((item) => (item.id === row.id ? row : item)) : [...rows, row]).then((ok) => ok && setDraft(null)); }}><h2>{draft.id ? `Edit ${name(draft)}` : `New ${one}`}</h2><Fields fields={fields} value={draft} onChange={setDraft} content={content} /><div className="row"><button className="btn default">Save</button><button type="button" className="btn" onClick={() => setDraft(null)}>Cancel</button></div></form>;
  return <div><h2>{title}</h2><div className="row"><button className="btn" onClick={() => setDraft({ id: '', ...(kind === 'sections' ? { app: 'about' } : {}), ...(kind === 'experience' ? { kind: 'work' } : {}), ...(kind === 'projects' ? { tags: [] } : {}), ...(kind === 'skills' ? { items: [], icon: 'code' } : {}) })}>New {one}…</button></div>
    <ul className="admin-list">{rows.map((row, i) => <li key={row.id}><b>{name(row)}</b><button className="btn mini" disabled={!i} aria-label={`Move ${name(row)} up`} onClick={() => move(i, -1)}>▴</button><button className="btn mini" disabled={i === rows.length - 1} aria-label={`Move ${name(row)} down`} onClick={() => move(i, 1)}>▾</button><button className="btn" onClick={() => setDraft(row)}>Edit</button><button className="btn" onClick={() => void confirmDelete(name(row)).then((yes) => yes && commit(rows.filter((item) => item !== row)))}>Delete</button></li>)}{!rows.length && <li>Nothing here yet.</li>}</ul></div>;
}

/** Loads a server list and gives back a reload function. */
function useList<T>(path: string, key: string): [T[] | null, () => void, string] {
  const [rows, setRows] = useState<T[] | null>(null);
  const [error, setError] = useState('');
  const load = useCallback(() => void api<Record<string, T[]>>(path).then((data) => { setRows(data[key]); setError(''); }).catch((reason: Error) => setError(reason.message)), [path, key]);
  useEffect(load, [load]);
  return [rows, load, error];
}
const Status = ({ rows, error, empty }: { rows: unknown[] | null; error: string; empty: string }) => (error ? <p className="form-error">{error}</p> : rows === null ? <p>Loading…</p> : rows.length ? null : <p>{empty}</p>);
const act = (request: Promise<unknown>, done: () => void) => void request.then(done).catch(fail);

type Message = { id: string; name: string; email: string; subject: string; body: string; read: boolean; createdAt: string };
function Messages() {
  const [rows, load, error] = useList<Message>('/messages', 'messages');
  const [openId, setOpenId] = useState('');
  return <div><h2>Messages{rows?.some((row) => !row.read) ? ` (${rows.filter((row) => !row.read).length} new)` : ''}</h2><Status rows={rows} error={error} empty="No messages yet." />
    <ul className="admin-list stack">{rows?.map((row) => <li key={row.id} className={row.read ? '' : 'unread'}><button className="cell" aria-expanded={openId === row.id} onClick={() => { setOpenId(openId === row.id ? '' : row.id); if (!row.read) act(api(`/messages/${row.id}`, { method: 'PATCH', body: { read: true } }), load); }}><Icon name="mail" /><b>{row.name}</b><span>{row.subject || '(no subject)'}</span><time>{new Date(row.createdAt).toLocaleDateString('en-GB')}</time></button>
      {openId === row.id && <div className="message"><p>From: <a href={`mailto:${row.email}?subject=${encodeURIComponent(`Re: ${row.subject}`)}`}>{row.email}</a></p><pre>{row.body}</pre><button className="btn" onClick={() => void confirmDelete(`the message from ${row.name}`).then((yes) => { if (yes) act(api(`/messages/${row.id}`, { method: 'DELETE' }), load); })}>Delete</button></div>}</li>)}</ul></div>;
}

function GuestbookAdmin() {
  const [rows, load, error] = useList<{ id: string; name: string; message: string; reply: string | null }>('/guestbook', 'entries');
  const [replies, setReplies] = useState<Record<string, string>>({});
  return <div><h2>Guestbook</h2><Status rows={rows} error={error} empty="Nobody has signed yet." /><ul className="admin-list stack">{rows?.map((row) => <li key={row.id}><p><b>{row.name}</b>: {row.message}</p><form className="row" onSubmit={(event) => { event.preventDefault(); act(api(`/guestbook/${row.id}`, { method: 'PATCH', body: { reply: replies[row.id] ?? row.reply ?? '' } }), load); }}><input className="grow" maxLength={500} aria-label={`Reply to ${row.name}`} placeholder="Reply" value={replies[row.id] ?? row.reply ?? ''} onChange={(event) => setReplies({ ...replies, [row.id]: event.target.value })} /><button className="btn">Save reply</button><button type="button" className="btn" onClick={() => void confirmDelete(`the note from ${row.name}`).then((yes) => { if (yes) act(api(`/guestbook/${row.id}`, { method: 'DELETE' }), load); })}>Delete</button></form></li>)}</ul></div>;
}

function Drawings() {
  const [rows, load, error] = useList<Drawing>('/drawings?all', 'drawings');
  return <div><h2>Paintings</h2><p>Only approved paintings are visible to visitors.</p><Status rows={rows} error={error} empty="No paintings have been submitted." /><ul className="admin-drawings">{rows?.map((row) => <li key={row.id}><img src={apiUrl(`/drawings/${row.id}.png`)} alt={row.title} /><p><b>{row.title}</b><br />by {row.artist}</p><div className="row"><button className="btn" onClick={() => act(api(`/drawings/${row.id}`, { method: 'PATCH', body: { approved: !row.approved } }), load)}>{row.approved ? 'Hide' : 'Approve'}</button><button className="btn" onClick={() => void confirmDelete(row.title).then((yes) => { if (yes) act(api(`/drawings/${row.id}`, { method: 'DELETE' }), load); })}>Delete</button></div></li>)}</ul></div>;
}
