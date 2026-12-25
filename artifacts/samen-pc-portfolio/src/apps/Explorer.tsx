import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { api } from '@/os/api';
import { useContent } from '@/os/content';
import { getFolder, launch, type Drawing, type FileNode, type ViewMode } from '@/os/files';
import { memory } from '@/os/settings';
import { sound } from '@/os/sound';
import { closeWindow, msgbox, open, updateWindow } from '@/os/system';
import { MenuBar, Picture, showMenu, TaskGroup, TaskLink, TaskPane, type MenuItem } from '@/ui/controls';
import { Icon } from '@/ui/icons';
import type { AppProps } from '.';

const VIEWS: [ViewMode, string][] = [['thumbnails', 'Thumbnails'], ['tiles', 'Tiles'], ['icons', 'Icons'], ['list', 'List'], ['details', 'Details']];
const TREE = ['desktop', 'documents', 'projects', 'pictures', 'paintings', 'music', 'computer', 'floppy', 'c', 'windows', 'system32', 'programs', 'control', 'network', 'recycle'];

export function Explorer({ id, args }: AppProps) {
  const content = useContent();
  memory.use((state) => state.files); // re-render when the visitor saves a file
  const [history, setHistory] = useState<string[]>([args.folder ?? 'computer']);
  const [at, setAt] = useState(0);
  const [views, setViews] = useState<Record<string, ViewMode>>({});
  const [selected, setSelected] = useState<string | null>(null);
  const [folders, setFolders] = useState(false);
  const [filter, setFilter] = useState<string | null>(null);
  const [address, setAddress] = useState('');
  const [drawings, setDrawings] = useState<Drawing[]>([]);
  const [emptied, setEmptied] = useState(false);
  const [sort, setSort] = useState<{ by: 'name' | 'size' | 'type'; down: boolean } | null>(null);

  const folder = getFolder(history[at], content, drawings, emptied);
  const view = views[folder.id] ?? folder.view ?? 'tiles';
  const nodes = useMemo(() => {
    const shown = folder.nodes.filter((node) => !filter || node.name.toLowerCase().includes(filter.toLowerCase()));
    if (!sort) return shown;
    const value = (node: FileNode) => (sort.by === 'size' ? Number.parseInt((node.size ?? '0').replace(/\D/g, '') || '0') : (node[sort.by] ?? '').toLowerCase());
    return [...shown].sort((a, b) => (value(a) < value(b) ? -1 : 1) * (sort.down ? -1 : 1));
  }, [folder, filter, sort]);
  const current = nodes.find((node) => node.id === selected);

  useEffect(() => { updateWindow(id, { title: folder.title, icon: folder.icon }); setAddress(folder.path); setSelected(null); setFilter(null); }, [folder.id, emptied]);
  useEffect(() => { if (folder.id === 'paintings') void api<{ drawings: Drawing[] }>('/drawings').then((data) => setDrawings(data.drawings)).catch(() => {}); }, [folder.id]);

  const go = (next: string) => { if (next === history[at]) return; sound.click(); setHistory([...history.slice(0, at + 1), next]); setAt(at + 1); };
  const step = (delta: number) => { sound.click(); setAt(at + delta); };
  const activate = (node: FileNode) => (node.folder ? go(node.folder) : node.run?.());
  const empty = async () => {
    if (emptied) return;
    if (await msgbox({ title: 'Confirm Multiple File Delete', icon: 'warning', text: 'Are you sure you want to delete these 7 items?\n\nbug_final_FINAL.exe says it will be back.', buttons: ['Yes', 'No'] }) === 'Yes') { sound.trash(); setEmptied(true); }
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const wanted = address.trim().toLowerCase();
    const match = TREE.concat('home').find((key) => { const item = getFolder(key, content); return item.path.toLowerCase() === wanted || item.title.toLowerCase() === wanted; });
    if (match) go(match);
    else if (!launch(address, content)) void msgbox({ title: 'Address Bar', icon: 'error', text: `Cannot find '${address}'. Check the spelling and try again.` });
  };
  const properties = (node?: FileNode) => void msgbox({ title: `${node?.name ?? folder.title} Properties`, icon: node?.icon ?? folder.icon, silent: true, text: node ? `Name:  ${node.name}\nType:  ${node.type}${node.size ? `\nSize:  ${node.size}` : ''}${node.tip ? `\n\n${node.tip}` : ''}` : `${folder.path}\n\nContains: ${folder.nodes.length} objects` });

  const viewItems: MenuItem[] = VIEWS.map(([mode, label]) => ({ label, checked: view === mode, run: () => setViews({ ...views, [folder.id]: mode }) }));
  const nodeMenu = (node: FileNode): MenuItem[] => [{ label: 'Open', bold: true, run: () => activate(node) }, ...(node.remove ? ['-' as const, { label: 'Delete', run: node.remove }] : []), '-', { label: 'Properties', run: () => properties(node) }];
  const folderMenu: MenuItem[] = [{ label: 'View', sub: viewItems }, { label: 'Refresh', run: () => setSelected(null) }, '-', ...(folder.id === 'recycle' ? [{ label: 'Empty Recycle Bin', disabled: emptied, run: () => void empty() } as MenuItem, '-' as const] : []), { label: 'New Text Document', icon: 'text', run: () => open('notepad') }, '-', { label: 'Properties', run: () => properties() }];
  const groups = [...new Set(nodes.map((node) => node.group ?? ''))];

  const row = (node: FileNode) => <button key={node.id} role="option" aria-selected={node.id === selected} title={node.tip} data-testid={`file-${node.id}`} className={`file ${node.id === selected ? 'selected' : ''}`}
    onClick={(event) => { event.stopPropagation(); setSelected(node.id); if (event.detail === 0 || matchMedia('(hover: none)').matches) activate(node); }} onDoubleClick={() => activate(node)}
    onKeyDown={(event) => { if (event.key === 'Delete') node.remove?.(); }} onContextMenu={(event) => { setSelected(node.id); showMenu(event, nodeMenu(node)); }}>
    {view === 'thumbnails' ? <Picture src={node.thumb} alt="" icon={node.icon} size={56} className="thumb" /> : <Icon name={node.icon} size={view === 'tiles' ? 44 : view === 'icons' ? 36 : 16} />}
    <span className="file-text"><span className="file-name">{node.name}</span>{view === 'tiles' && <><small>{node.type}</small>{node.size && <small>{node.size}</small>}</>}</span>
    {view === 'details' && <><span>{node.size}</span><span>{node.type}</span><span>{node.date}</span></>}
  </button>;

  return <div className="explorer">
    <MenuBar menus={{
      File: [{ label: 'Open', disabled: !current, run: () => current && activate(current) }, { label: 'New Text Document', icon: 'text', run: () => open('notepad') }, '-', { label: 'Delete', disabled: !current?.remove, run: () => current?.remove?.() }, { label: 'Properties', run: () => properties(current) }, '-', { label: 'Close', run: () => closeWindow(id) }],
      Edit: [{ label: 'Copy name', disabled: !current, run: () => void navigator.clipboard?.writeText(current!.name) }, { label: 'Copy address', run: () => void navigator.clipboard?.writeText(folder.path) }],
      View: [...viewItems, '-', { label: 'Folders', checked: folders, run: () => setFolders(!folders) }, { label: 'Arrange by Name', run: () => setSort({ by: 'name', down: false }) }, { label: 'Arrange by Type', run: () => setSort({ by: 'type', down: false }) }],
      Favorites: [...content.projects.map((project): MenuItem => ({ label: project.title, icon: 'star', run: () => launch(project.id, content) }))],
      Tools: [{ label: 'Folder tree', checked: folders, run: () => setFolders(!folders) }, { label: 'Search…', icon: 'search', run: () => open('search') }, { label: 'Command Prompt here', icon: 'terminal', run: () => open('terminal') }],
      Help: [{ label: 'Help and Support Center', icon: 'help', run: () => open('help') }, { label: 'About this computer', run: () => open('about') }],
    }} />
    <div className="toolbar">
      <button disabled={at === 0} onClick={() => step(-1)}><Icon name="back" size={24} /><span>Back</span></button>
      <button disabled={at === history.length - 1} aria-label="Forward" onClick={() => step(1)}><Icon name="forward" size={24} /></button>
      <button disabled={!folder.parent} aria-label="Up" title="Up" onClick={() => folder.parent && go(folder.parent)}><Icon name="up" size={24} /></button>
      <i />
      <button className={filter !== null ? 'on' : ''} onClick={() => setFilter(filter === null ? '' : null)}><Icon name="search" size={22} /><span>Search</span></button>
      <button className={folders ? 'on' : ''} onClick={() => setFolders(!folders)}><Icon name="folder" size={22} /><span>Folders</span></button>
      <i />
      <button aria-label="Views" title="Views" onClick={(event) => showMenu(event, viewItems)}><Icon name="views" size={22} /><span className="caret">▾</span></button>
    </div>
    <form className="addressbar" onSubmit={submit}><label>Address<span><Icon name={folder.icon} /><input value={address} onChange={(event) => setAddress(event.target.value)} spellCheck={false} /></span></label><button><Icon name="go" size={19} /> Go</button></form>
    <div className="explorer-main">
      {folders ? <nav className="tree" aria-label="Folders"><header>Folders<button aria-label="Close" onClick={() => setFolders(false)}>×</button></header>{TREE.map((key) => {
        const item = getFolder(key, content);
        let depth = 0;
        for (let parent = item.parent; parent; parent = getFolder(parent, content).parent) depth++;
        return <button key={key} className={key === folder.id ? 'selected' : ''} style={{ paddingLeft: 6 + depth * 16 }} onClick={() => go(key)}><Icon name={item.icon} /><span>{item.title}</span></button>;
      })}</nav> : <TaskPane>
        {(folder.tasks || folder.id === 'recycle') && <TaskGroup primary title={folder.id === 'recycle' ? 'Recycle Bin Tasks' : folder.id === 'projects' ? 'Project Tasks' : folder.id === 'computer' ? 'System Tasks' : 'File and Folder Tasks'}>
          {folder.id === 'recycle' && <><TaskLink icon="recycle" onClick={() => void empty()}>Empty the Recycle Bin</TaskLink><TaskLink icon="refresh" onClick={() => { setEmptied(false); void msgbox({ title: 'Recycle Bin', icon: 'warning', text: 'All items restored.\n\nWhy would you do that?' }); }}>Restore all items</TaskLink></>}
          {folder.tasks?.map((task) => <TaskLink key={task.label} icon={task.icon} onClick={task.run}>{task.label}</TaskLink>)}
        </TaskGroup>}
        <TaskGroup title="Other Places">{folder.places?.map((key) => { const item = getFolder(key, content); return <TaskLink key={key} icon={item.icon} onClick={() => go(key)}>{item.title}</TaskLink>; })}</TaskGroup>
        <TaskGroup title="Details"><p><b>{current?.name ?? folder.title}</b><br />{current?.type ?? (folder.id === 'computer' ? 'System Folder' : 'File Folder')}</p>{current?.size && <p>Size: {current.size}</p>}{(current?.tip ?? folder.note) && <p>{current?.tip ?? folder.note}</p>}</TaskGroup>
      </TaskPane>}
      <div className="files-wrap" onClick={() => setSelected(null)} onContextMenu={(event) => showMenu(event, folderMenu)}>
        {filter !== null && <label className="filter">Search in this folder: <input autoFocus value={filter} onChange={(event) => setFilter(event.target.value)} /></label>}
        {view === 'details' && <div className="file-head">{(['name', 'size', 'type'] as const).map((by) => <button key={by} onClick={(event) => { event.stopPropagation(); setSort({ by, down: sort?.by === by ? !sort.down : false }); }}>{by[0].toUpperCase() + by.slice(1)}{sort?.by === by ? (sort.down ? ' ▾' : ' ▴') : ''}</button>)}<span>Date</span></div>}
        <div role="listbox" aria-label={folder.title} className="files-scroll">{groups.map((group) => <div key={group}>{group && <h3 className="file-group">{group}</h3>}<div className={`files ${view}`}>{nodes.filter((node) => (node.group ?? '') === group).map(row)}</div></div>)}
          {!nodes.length && <p className="files-empty">{filter ? 'Nothing in this folder matches.' : folder.note ?? 'This folder is empty.'}</p>}</div>
      </div>
    </div>
    <footer className="statusbar"><span>{current ? `1 object selected${current.size ? `: ${current.size}` : ''}` : `${nodes.length} objects`}</span><span className="status-r"><Icon name="computer" /> My Computer</span></footer>
  </div>;
}
