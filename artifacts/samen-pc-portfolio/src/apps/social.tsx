import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { api, ApiError } from '@/os/api';
import { useContent } from '@/os/content';
import { openCv } from '@/os/files';
import { memory } from '@/os/settings';
import { sound } from '@/os/sound';
import { balloon, closeWindow, msgbox, rememberName, updateWindow } from '@/os/system';
import { External, MenuBar } from '@/ui/controls';
import { AVATARS, Icon } from '@/ui/icons';
import type { AppProps } from '.';
import { Sections } from './portfolio';

/** Hidden from people, irresistible to bots. */
const Honeypot = ({ value, onChange }: { value: string; onChange: (value: string) => void }) => <label className="sr" aria-hidden="true">Website<input tabIndex={-1} autoComplete="off" value={value} onChange={(event) => onChange(event.target.value)} /></label>;

export function Contact({ id, args }: AppProps) {
  const content = useContent();
  const { contact } = content;
  const [form, setForm] = useState({ name: memory.get().name, email: '', subject: args.subject ?? '', body: '', website: '' });
  const [folder, setFolder] = useState<'compose' | 'inbox' | 'contacts'>('compose');
  const [sending, setSending] = useState(false);
  const set = (key: keyof typeof form) => (event: { target: { value: string } }) => setForm({ ...form, [key]: event.target.value });
  useEffect(() => updateWindow(id, { title: folder === 'compose' ? `${form.subject || 'New Message'} - Outlook Express` : 'Outlook Express' }), [folder, form.subject]);
  useEffect(() => { if (args.subject) setForm((current) => ({ ...current, subject: args.subject })); }, [args.subject]);
  const byMail = () => { location.href = `mailto:${contact.email}?subject=${encodeURIComponent(form.subject || 'Hello from SAMEN-PC')}&body=${encodeURIComponent(form.body)}`; };
  const send = async (event: FormEvent) => {
    event.preventDefault();
    setSending(true);
    try {
      await api('/messages', { method: 'POST', body: form });
      sound.mail();
      rememberName(form.name);
      setForm({ ...form, subject: '', body: '' });
      balloon('Message sent', 'It is in Ahmad\'s inbox now. Thank you for writing.', 'mail');
      closeWindow(id);
    } catch (error) {
      const offline = error instanceof ApiError && error.offline;
      const answer = await msgbox({ title: 'Outlook Express', icon: 'error', text: offline ? `The message could not be sent from here. Your text is safe.\n\nOpen it in your own mail program instead?` : (error as Error).message, buttons: offline ? ['Yes', 'No'] : ['OK'] });
      if (offline && answer === 'Yes') byMail();
    } finally { setSending(false); }
  };
  return <div className="column">
    <MenuBar menus={{ File: [{ label: 'New message', icon: 'mail', run: () => { setFolder('compose'); setForm({ ...form, subject: '', body: '' }); } }, { label: 'Open in my own mail program', run: byMail }, '-', { label: 'Close', run: () => closeWindow(id) }], View: [{ label: 'Compose', checked: folder === 'compose', run: () => setFolder('compose') }, { label: 'Inbox', checked: folder === 'inbox', run: () => setFolder('inbox') }, { label: 'Contacts', checked: folder === 'contacts', run: () => setFolder('contacts') }], Insert: [{ label: 'Internship offer', run: () => { setFolder('compose'); setForm({ ...form, subject: 'Software development internship', body: `Hi Ahmad,\n\nI went through your projects and we have an internship that might suit you.\n\n` }); } }, { label: 'Project question', run: () => { setFolder('compose'); setForm({ ...form, subject: 'Question about a project', body: 'Hi Ahmad,\n\nHow did you ' }); } }] }} />
    <div className="toolbar">
      <button onClick={() => setFolder('compose')}><Icon name="mail" size={24} /><span>Create Mail</span></button>
      <button type="submit" form={`mail-${id}`} disabled={sending || folder !== 'compose'} data-testid="send-mail"><Icon name="send" size={24} /><span>{sending ? 'Sending…' : 'Send'}</span></button><i />
      <button onClick={() => setFolder('contacts')}><Icon name="about" size={24} /><span>Contacts</span></button>
    </div>
    <div className="oe">
      <nav aria-label="Mail folders"><h3>Folders</h3>{([['compose', 'mail', 'New Message'], ['inbox', 'folder', 'Inbox (1)'], ['contacts', 'about', 'Contacts']] as const).map(([key, icon, label]) => <button key={key} className={folder === key ? 'selected' : ''} onClick={() => setFolder(key)}><Icon name={icon} />{label}</button>)}</nav>
      {folder === 'compose' && <form className="compose" id={`mail-${id}`} onSubmit={(event) => void send(event)}>
        <div className="mail-row"><span>To:</span><output>Ahmad Omar Abu Elsamen &lt;{contact.email}&gt;</output></div>
        <label className="mail-row"><span>From:</span><input required maxLength={80} placeholder="Your name" value={form.name} onChange={set('name')} autoComplete="name" data-testid="mail-name" /></label>
        <label className="mail-row"><span>E-mail:</span><input required type="email" maxLength={160} placeholder="So Ahmad can write back" value={form.email} onChange={set('email')} autoComplete="email" data-testid="mail-email" /></label>
        <label className="mail-row"><span>Subject:</span><input maxLength={160} value={form.subject} onChange={set('subject')} data-testid="mail-subject" /></label>
        <Honeypot value={form.website} onChange={(website) => setForm({ ...form, website })} />
        <textarea required maxLength={5000} aria-label="Message" placeholder="Write your message here, then press Send." value={form.body} onChange={set('body')} data-testid="mail-body" />
      </form>}
      {folder === 'inbox' && <article className="mail-read"><header><b>From:</b> Ahmad<br /><b>Subject:</b> Thanks for stopping by</header><p>Hi,</p><p>You found the inbox, so you clearly look inside things. I do that too.</p><p>I am a Computer Science student in {content.about.details.location}, and I am looking for a software development internship. If you have one, or a good problem, press Create Mail.</p>{content.cv && <p><button className="btn" onClick={() => openCv(content)}><Icon name="pdf" /> {content.cv.name}</button></p>}<p>Ahmad</p><Sections app="contact" /></article>}
      {folder === 'contacts' && <article className="mail-read"><header><b>Ahmad Omar Abu Elsamen</b><br />{content.about.details.location}</header><ul className="plain big"><li><Icon name="mail" size={24} /> <a href={`mailto:${contact.email}`}>{contact.email}</a></li><li><Icon name="phone" size={24} /> <a href={`tel:${contact.phone.replace(/\s/g, '')}`}>{contact.phone}</a></li><li><Icon name="github" size={24} /> <External href={contact.github}>{contact.github.replace('https://', '')}</External></li><li><Icon name="linkedin" size={24} /> <External href={contact.linkedin}>{contact.linkedin.replace('https://www.', '')}</External></li></ul></article>}
    </div>
  </div>;
}

type Entry = { id: string; name: string; message: string; avatar: string; reply: string | null; createdAt: string };

export function Guestbook() {
  const [entries, setEntries] = useState<Entry[] | null>(null);
  const [local, setLocal] = useState(false);
  const [form, setForm] = useState({ name: memory.get().name, message: '', avatar: 'duck', website: '' });
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => void api<{ entries: Entry[] }>('/guestbook').then((data) => { setEntries(data.entries); setLocal(false); }).catch(() => { setEntries(memory.get().guestbook); setLocal(true); }), []);
  useEffect(load, [load]);
  const sign = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setStatus('');
    try {
      const { entry } = await api<{ entry: Entry }>('/guestbook', { method: 'POST', body: form });
      setEntries([entry, ...(entries ?? [])]);
      setStatus('Thank you. Everyone can see your note now.');
    } catch (error) {
      if (!(error instanceof ApiError && error.offline)) { setStatus((error as Error).message); sound.error(); return; }
      const entry = { id: crypto.randomUUID(), name: form.name, message: form.message, avatar: form.avatar, reply: null, createdAt: new Date().toISOString() };
      memory.set(({ guestbook }) => ({ guestbook: [entry, ...guestbook] }));
      setEntries(memory.get().guestbook);
      setLocal(true);
      setStatus('The guestbook server is offline, so this note is saved in your browser only.');
    } finally { setBusy(false); }
    sound.mail();
    rememberName(form.name);
    setForm({ ...form, message: '' });
  };
  return <div className="guestbook">
    <header><Icon name="guestbook" size={48} /><div><h1>Guestbook</h1><p>{local ? 'Server offline. These notes are stored in this browser only.' : `${entries?.length ?? '…'} ${entries?.length === 1 ? 'note' : 'notes'} from people who stopped by`}</p></div></header>
    <form onSubmit={(event) => void sign(event)}>
      <fieldset className="avatars"><legend>Pick a picture</legend>{AVATARS.map((name) => <button type="button" key={name} aria-label={name} aria-pressed={form.avatar === name} onClick={() => setForm({ ...form, avatar: name })}><Icon name={name} size={36} /></button>)}</fieldset>
      <label>Name <input required maxLength={40} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} data-testid="guest-name" /></label>
      <label>Message <textarea required maxLength={500} rows={3} value={form.message} onChange={(event) => setForm({ ...form, message: event.target.value })} data-testid="guest-message" /></label>
      <Honeypot value={form.website} onChange={(website) => setForm({ ...form, website })} />
      <div className="row"><button className="btn default" disabled={busy} data-testid="guest-sign">Sign the guestbook</button><span role="status">{status}</span></div>
    </form>
    <ol>{entries?.map((entry) => <li key={entry.id}><Icon name={entry.avatar} fallback="duck" size={44} className="guest-avatar" /><div><b>{entry.name}</b><time>{new Date(entry.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</time><p>{entry.message}</p>{entry.reply && <blockquote><b>Ahmad:</b> {entry.reply}</blockquote>}</div></li>)}</ol>
    {entries?.length === 0 && <p className="files-empty">Nobody has signed yet. The first page is yours.</p>}
    <Sections app="guestbook" />
  </div>;
}
