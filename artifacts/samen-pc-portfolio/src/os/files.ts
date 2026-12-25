// The virtual C: drive. Folders are computed from the live portfolio content.
import { apiUrl } from './api';
import { APPS, type AppId } from './apps';
import { fullName, type Content, type Project } from './content';
import { discover, memory } from './settings';
import { bsod, closeWindow, external, msgbox, open, system } from './system';

export type FileNode = {
  id: string; name: string; type: string; icon: string;
  folder?: string; run?: () => void; size?: string; date?: string; tip?: string; thumb?: string;
  remove?: () => void; group?: string;
};
export type Task = { icon: string; label: string; run: () => void };
export type Folder = { id: string; title: string; path: string; icon: string; parent?: string; nodes: FileNode[]; tasks?: Task[]; places?: string[]; note?: string; view?: ViewMode };
export type ViewMode = 'thumbnails' | 'tiles' | 'icons' | 'list' | 'details';

const HOME = 'C:\\Documents and Settings\\SAMEN';
const PROJECT_ICONS = ['seer', 'gharsa', 'os', 'lfs', 'mentora'];
export const projectIcon = (project: Project) => (PROJECT_ICONS.includes(project.id) ? project.id : 'exe');
export const openProject = (project: Project) => open('project', { key: project.id, title: project.title, icon: projectIcon(project) });
export const openCustom = (app: Content['apps'][number]) => open('custom', { key: app.id, title: app.title, icon: app.icon || 'exe' });
export const openFolder = (folder: string) => open('explorer', { folder });
export const openCv = (content: Content) => content.cv && open('browser', { url: 'samen://cv' });

const app = (id: AppId, name: string, extra: Partial<FileNode> = {}): FileNode => ({ id, name, type: 'Application', icon: APPS[id].icon, tip: 'blurb' in APPS[id] ? (APPS[id] as { blurb: string }).blurb : '', size: `${24 + name.length * 13} KB`, run: () => open(id), ...extra });
const dir = (folder: string, name: string, icon = 'folder', type = 'File Folder', extra: Partial<FileNode> = {}): FileNode => ({ id: folder, name, type, icon, folder, ...extra });
const text = (id: string, name: string, body: string, date = '29/08/2026'): FileNode => ({ id, name, type: 'Text Document', icon: 'text', size: `${Math.max(1, Math.ceil(body.length / 1024))} KB`, date, run: () => open('notepad', { name, text: body }) });
const link = (id: string, name: string, icon: string, url: string): FileNode => ({ id, name, type: 'Internet Shortcut', icon, size: '1 KB', tip: url, run: () => external(url) });

export type Drawing = { id: string; title: string; artist: string; approved: boolean; createdAt: string };

const trash: { id: string; name: string; icon: string; type: string; size: string; reply: string; msgIcon: string }[] = [
  { id: 't1', name: 'bug_final_FINAL.exe', icon: 'exe', type: 'Application', size: '1,337 KB', reply: 'This bug has been fixed 14 times. It is now considered a feature.', msgIcon: 'warning' },
  { id: 't2', name: 'definitely_not_AI.txt', icon: 'text', type: 'Text Document', size: '4 KB', reply: 'As a large text document, I am unable to be suspicious.', msgIcon: 'info' },
  { id: 't3', name: 'coffee.jpg', icon: 'image', type: 'JPEG Image', size: '418 KB', reply: 'Cannot open coffee.jpg.\n\nThe cup is empty. It was empty at 3 AM as well.', msgIcon: 'error' },
  { id: 't4', name: 'old_homework.exe', icon: 'exe', type: 'Application', size: '12 KB', reply: 'old_homework.exe has performed an illegal operation: it was submitted at 23:59:58.', msgIcon: 'error' },
  { id: 't5', name: 'segfault_core.dump', icon: 'dll', type: 'DUMP File', size: '4,096 KB', reply: 'Segmentation fault (core dumped)\n\nIt was a null pointer. It is always a null pointer.', msgIcon: 'error' },
  { id: 't6', name: 'sleep_schedule.xls', icon: 'file', type: 'XLS File', size: '0 KB', reply: 'This file is empty, and so is the schedule.', msgIcon: 'info' },
  { id: 't7', name: 'New Folder (47)', icon: 'folder', type: 'File Folder', size: '', reply: 'It contains New Folder (48).', msgIcon: 'info' },
];

export function getFolder(id: string, content: Content, drawings: Drawing[] = [], emptied = false): Folder {
  const docs: FileNode[] = [
    text('readme', 'README.txt', `${fullName(content)}\r\n${'='.repeat(34)}\r\n\r\n${content.about.intro}\r\n\r\nLocation: ${content.about.details.location}\r\nRole:     ${content.about.details.role}\r\nStatus:   ${content.about.details.status}\r\n`),
    ...content.sections.map((section) => text(`section-${section.id}`, `${section.title}.txt`, section.description.trim())),
    ...(content.cv ? [{ id: 'cv', name: content.cv.name, type: 'Adobe Acrobat Document', icon: 'pdf', size: content.cv.size ?? '', date: content.cv.date ?? '29/08/2026', tip: 'The curriculum vitae', run: () => openCv(content) } as FileNode] : []),
  ];
  const mine: FileNode[] = memory.get().files.map((file) => ({
    ...text(file.id, file.name, file.text, new Date(file.date).toLocaleDateString('en-GB')),
    run: () => open('notepad', { name: file.name, text: file.text, fileId: file.id }),
    remove: () => memory.set(({ files }) => ({ files: files.filter((item) => item.id !== file.id) })),
  }));
  const picture = (key: string, title: string, src: string): FileNode => ({ id: key, name: title, type: 'JPEG Image', icon: 'image', thumb: src, run: () => open('viewer', { key: 'viewer', start: key }) });

  switch (id) {
    case 'desktop':
      return { id, title: 'Desktop', path: 'Desktop', icon: 'display', nodes: [dir('documents', 'My Documents', 'documents', 'System Folder'), dir('computer', 'My Computer', 'computer', 'System Folder'), dir('network', 'My Network Places', 'network', 'System Folder'), dir('recycle', 'Recycle Bin', 'recyclefull', 'System Folder')], places: ['documents', 'computer'] };
    case 'computer':
      return {
        id, title: 'My Computer', path: 'My Computer', icon: 'computer', parent: 'desktop', view: 'tiles', places: ['network', 'documents', 'control'],
        nodes: [
          dir('documents', "SAMEN's Documents", 'documents', 'File Folder', { group: 'Files Stored on This Computer' }),
          dir('projects', "SAMEN's Projects", 'projects', 'File Folder', { group: 'Files Stored on This Computer' }),
          dir('c', 'Local Disk (C:)', 'drive', 'Local Disk', { group: 'Hard Disk Drives', size: '40 GB' }),
          dir('floppy', '3½ Floppy (A:)', 'floppy', '3½-Inch Floppy Disk', { group: 'Devices with Removable Storage' }),
          { id: 'cd', name: 'LFS (D:)', type: 'CD Drive', icon: 'cd', group: 'Devices with Removable Storage', run: () => { const lfs = content.projects.find((project) => project.id === 'lfs'); if (lfs) openProject(lfs); } },
        ],
        tasks: [{ icon: 'about', label: 'View system information', run: () => open('about') }, { icon: 'skills', label: 'Add or remove programs', run: () => open('skills') }, { icon: 'control', label: 'Change a setting', run: () => openFolder('control') }],
      };
    case 'c':
      return { id, title: 'Local Disk (C:)', path: 'C:\\', icon: 'drive', parent: 'computer', nodes: [dir('home', 'Documents and Settings'), dir('programs', 'Program Files'), dir('windows', 'WINDOWS'), text('autoexec', 'AUTOEXEC.BAT', '@ECHO OFF\r\nSET CURIOSITY=CONTINUOUS\r\nSET BLASTER=A220 I5 D1\r\nLH COFFEE.SYS /REFILLS=4\r\nPROMPT $P$G\r\n')], places: ['computer', 'documents'] };
    case 'home':
      return { id, title: 'SAMEN', path: HOME, icon: 'folder', parent: 'c', nodes: [dir('documents', 'My Documents', 'documents'), dir('desktop', 'Desktop', 'display')], places: ['computer'] };
    case 'programs':
      return { id, title: 'Program Files', path: 'C:\\Program Files', icon: 'folder', parent: 'c', nodes: [app('contact', 'Outlook Express'), app('browser', 'Internet Explorer'), app('media', 'Windows Media Player'), app('guestbook', 'Guestbook'), app('experience', 'Experience'), app('achievements', 'Achievements'), app('mines', 'Minesweeper'), app('snake', 'Snake'), app('paint', 'Paint'), app('notepad', 'Notepad'), app('calc', 'Calculator'), app('terminal', 'Command Prompt'), ...content.apps.map((item) => ({ id: item.id, name: item.title, type: 'Application', icon: item.icon || 'exe', run: () => openCustom(item) }))], places: ['computer', 'control'] };
    case 'windows':
      return { id, title: 'WINDOWS', path: 'C:\\WINDOWS', icon: 'folder', parent: 'c', nodes: [dir('system32', 'system32'), app('notepad', 'notepad.exe'), app('taskmgr', 'taskmgr.exe'), { id: 'explorerexe', name: 'explorer.exe', type: 'Application', icon: 'folder', size: '1,009 KB', tip: '1,009 KB: also a Codeforces rating', run: () => openFolder('computer') }, { id: 'clouds', name: 'Bliss.bmp', type: 'Bitmap Image', icon: 'image', size: '1,407 KB', run: () => open('display') }], places: ['computer'] };
    case 'system32':
      return {
        id, title: 'system32', path: 'C:\\WINDOWS\\system32', icon: 'folder', parent: 'windows', places: ['computer'], note: 'These files keep the portfolio working. Deleting them would be a very bad idea.',
        nodes: [
          app('terminal', 'cmd.exe'), app('calc', 'calc.exe'),
          ...['kernel32.dll', 'coffee.sys', 'curiosity.dll', 'deadlines.ocx', 'hal.dll'].map((name) => ({
            id: name, name, type: 'System File', icon: 'dll', size: `${name.length * 31} KB`,
            run: () => void msgbox({ title: name, icon: 'error', text: `${name} is not something you open.\n\nIt opens you.` }),
            remove: () => void (async () => {
              const answer = await msgbox({ title: 'Confirm File Delete', icon: 'warning', text: `${name} is a system file.\n\nIf you remove it, this computer or one or more programs may no longer work correctly. Are you sure?`, buttons: ['Yes', 'No'] });
              if (answer === 'Yes') bsod();
            })(),
          })),
          { id: 'secret', name: 'door.exe', type: 'Hidden File', icon: 'secret', size: '? KB', run: () => { discover('secret'); open('secret'); } },
        ],
      };
    case 'documents':
      return {
        id, title: 'My Documents', path: `${HOME}\\My Documents`, icon: 'documents', parent: 'desktop', view: 'tiles',
        nodes: [dir('projects', 'My Projects', 'projects'), dir('pictures', 'My Pictures', 'pictures'), dir('music', 'My Music', 'music'), ...docs, ...mine],
        tasks: [{ icon: 'notepad', label: 'Make a new text document', run: () => open('notepad') }, ...(content.cv ? [{ icon: 'pdf', label: 'Open the CV', run: () => void openCv(content) }] : [])],
        places: ['desktop', 'computer', 'network'],
      };
    case 'projects':
      return {
        id, title: 'My Projects', path: `${HOME}\\My Documents\\My Projects`, icon: 'projects', parent: 'documents', view: 'tiles',
        nodes: content.projects.map((project) => ({ id: project.id, name: project.title, type: project.kicker, icon: projectIcon(project), size: `${project.tags.length * 128} KB`, tip: `${project.description.slice(0, 150).trim()}…`, thumb: project.image, run: () => openProject(project) })),
        tasks: [{ icon: 'github', label: 'View all code on GitHub', run: () => external(content.contact.github) }, { icon: 'achievements', label: 'See what they won', run: () => open('achievements') }, { icon: 'mail', label: 'Ask Ahmad about a project', run: () => open('contact') }],
        places: ['documents', 'computer'], note: 'Every project is a program. Double-click one to run it.',
      };
    case 'pictures':
      return {
        id, title: 'My Pictures', path: `${HOME}\\My Documents\\My Pictures`, icon: 'pictures', parent: 'documents', view: 'thumbnails',
        nodes: [dir('paintings', 'Visitor Paintings', 'pictures', 'File Folder', { tip: 'Pictures drawn by visitors in Paint' }), ...allPictures(content).map((item) => picture(item.id, item.title, item.src))],
        tasks: [{ icon: 'image', label: 'View as a slide show', run: () => open('viewer', { key: 'viewer', slideshow: true }) }, { icon: 'paint', label: 'Draw a picture', run: () => open('paint') }],
        places: ['documents', 'paintings'],
      };
    case 'paintings':
      return {
        id, title: 'Visitor Paintings', path: `${HOME}\\My Documents\\My Pictures\\Visitor Paintings`, icon: 'pictures', parent: 'pictures', view: 'thumbnails',
        nodes: drawings.map((drawing) => ({ id: `d${drawing.id}`, name: drawing.title, type: `Painting by ${drawing.artist}`, icon: 'paint', thumb: apiUrl(`/drawings/${drawing.id}.png`), date: new Date(drawing.createdAt).toLocaleDateString('en-GB'), run: () => open('viewer', { key: `d${drawing.id}`, src: apiUrl(`/drawings/${drawing.id}.png`), name: `${drawing.title}, by ${drawing.artist}` }) })),
        tasks: [{ icon: 'paint', label: 'Add your own in Paint', run: () => open('paint') }], places: ['pictures'], note: drawings.length ? undefined : 'No paintings yet. Open Paint, draw something, then choose File > Submit to Gallery.',
      };
    case 'music':
      return { id, title: 'My Music', path: `${HOME}\\My Documents\\My Music`, icon: 'music', parent: 'documents', view: 'tiles', nodes: [['bliss', 'Rolling Hills.mid'], ['compile', 'Compiling at 3 AM.mid'], ['tide', 'Aqaba Tide.mid']].map(([key, name]) => ({ id: key, name, type: 'MIDI Sequence', icon: 'audio', size: '3 KB', run: () => open('media', { track: key }) })), places: ['documents'], tasks: [{ icon: 'media', label: 'Play all', run: () => open('media', { track: 'bliss' }) }] };
    case 'control':
      return {
        id, title: 'Control Panel', path: 'Control Panel', icon: 'control', parent: 'computer', view: 'icons', places: ['computer', 'documents'],
        nodes: [
          app('skills', 'Add or Remove Programs', { type: 'Skills' }), app('about', 'System', { type: 'About Ahmad' }), app('display', 'Display', { type: 'Themes and wallpaper' }), app('sounds', 'Sounds and Audio Devices', { type: 'Volume' }), app('clock', 'Date and Time', { type: 'Clock', icon: 'exe' }), app('taskmgr', 'Task Manager', { type: 'Performance' }),
          app('admin', 'Administrative Tools', { type: 'For the administrator' }),
          ...content.skills.map((category) => ({ id: `skill-${category.id}`, name: category.name, type: 'Skill category', icon: category.icon, tip: category.items.join(', '), run: () => open('skills', { category: category.id }) })),
        ],
        tasks: [{ icon: 'display', label: 'Change the desktop theme', run: () => open('display') }],
      };
    case 'network':
      return { id, title: 'My Network Places', path: 'My Network Places', icon: 'network', parent: 'desktop', view: 'tiles', nodes: [link('github', 'GitHub', 'github', content.contact.github), link('linkedin', 'LinkedIn', 'linkedin', content.contact.linkedin), { id: 'email', name: 'E-mail Ahmad', type: content.contact.email, icon: 'mail', run: () => open('contact') }, { id: 'phone', name: 'Telephone', type: content.contact.phone, icon: 'phone', run: () => external(`tel:${content.contact.phone.replace(/\s/g, '')}`) }], places: ['computer', 'documents'] };
    case 'floppy':
      return { id, title: '3½ Floppy (A:)', path: 'A:\\', icon: 'floppy', parent: 'computer', nodes: [text('fl1', 'IDEAS.TXT', '1. Build an operating system\r\n2. Build a Linux\r\n3. Help fishermen find fish\r\n4. Sleep\r\n\r\nStatus: 3 of 4 complete.\r\n', '12/03/2024')], note: '1.44 MB ought to be enough for anybody.', places: ['computer'] };
    case 'recycle':
      return {
        id, title: 'Recycle Bin', path: 'Recycle Bin', icon: emptied ? 'recycle' : 'recyclefull', parent: 'desktop', view: 'icons', places: ['desktop', 'documents', 'computer'],
        nodes: emptied ? [] : trash.map((item) => ({ id: item.id, name: item.name, type: item.type, icon: item.icon, size: item.size, run: () => void msgbox({ title: item.name, icon: item.msgIcon, text: item.reply }) })),
      };
    default:
      return getFolder('computer', content);
  }
}

export function allPictures(content: Content) {
  return [
    ...(content.aboutImage ? [{ id: 'me', title: 'Ahmad.jpg', src: content.aboutImage }] : []),
    ...content.achievements.filter((item) => item.image).map((item) => ({ id: `a-${item.id}`, title: item.title, src: item.image! })),
    ...content.projects.filter((item) => item.image).map((item) => ({ id: `p-${item.id}`, title: item.title, src: item.image! })),
    ...content.gallery.map((item) => ({ id: `g-${item.id}`, title: item.title, src: item.src })),
  ];
}

/** What the Run box, the address bar and the terminal's `start` understand. */
export function launch(command: string, content: Content): boolean {
  const name = command.trim().toLowerCase().replace(/^"|"$/g, '').replace(/\.(exe|com|msc|cpl)$/, '');
  const project = content.projects.find((item) => item.id === name || item.title.toLowerCase() === name);
  if (project) { openProject(project); return true; }
  const aliases: Record<string, () => void> = {
    cmd: () => open('terminal'), command: () => open('terminal'), iexplore: () => open('browser'), 'internet explorer': () => open('browser'), msimn: () => open('contact'), outlook: () => open('contact'), mail: () => open('contact'),
    winmine: () => open('mines'), minesweeper: () => open('mines'), mspaint: () => open('paint'), wmplayer: () => open('media'), calculator: () => open('calc'), sysdm: () => open('about'), 'about ahmad': () => open('about'), desk: () => open('display'), appwiz: () => open('skills'), timedate: () => open('clock'),
    control: () => openFolder('control'), 'control panel': () => openFolder('control'), compmgmt: () => open('admin'), 'samen-admin': () => open('admin'), explorer: () => openFolder('computer'), 'my computer': () => openFolder('computer'), 'my documents': () => openFolder('documents'), documents: () => openFolder('documents'), projects: () => openFolder('projects'), 'my projects': () => openFolder('projects'), pictures: () => openFolder('pictures'), 'my pictures': () => openFolder('pictures'), music: () => openFolder('music'),
    'c:': () => openFolder('c'), 'c:\\': () => openFolder('c'), 'a:': () => openFolder('floppy'), system32: () => openFolder('system32'), 'recycle bin': () => openFolder('recycle'), cv: () => openCv(content), github: () => external(content.contact.github), linkedin: () => external(content.contact.linkedin),
  };
  const run = Object.hasOwn(aliases, name) ? aliases[name] : undefined;
  if (run) { run(); return true; }
  if (Object.hasOwn(APPS, name) && !['project', 'custom', 'msgbox', 'viewer', 'secret'].includes(name)) { open(name as AppId); return true; }
  if (/^(https?:\/\/|www\.)\S+$/.test(name)) { open('browser', { url: command.trim() }); return true; }
  return false;
}

export const closeAll = () => system.get().windows.forEach((win) => closeWindow(win.id));
