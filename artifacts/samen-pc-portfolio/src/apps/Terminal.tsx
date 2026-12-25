import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { api } from '@/os/api';
import { fullName, useContent } from '@/os/content';
import { getFolder, launch, openCv, openProject } from '@/os/files';
import { discover, memory, SECRETS } from '@/os/settings';
import { sound } from '@/os/sound';
import { bsod, closeWindow, external, open, restart, system } from '@/os/system';
import type { AppProps } from '.';

type Line = { text: string; tone?: 'in' | 'error' | 'green' };
const SECRET_HINTS = 'sudo, hack, coffee, matrix, ping, cowsay, color, fortune';
const FORTUNES = ['It works on my machine. So we shipped the machine.', 'There are 10 kinds of people. Those who read binary, and those who hire them.', 'A segfault a day keeps the garbage collector away.', 'First, solve the problem. Then, write the code. Then, find out it was a different problem.', 'Your next pull request will be approved without comments. Be suspicious.'];

export function Terminal({ id }: AppProps) {
  const content = useContent();
  const { found, name } = memory.use((state) => state);
  const [lines, setLines] = useState<Line[]>([{ text: `Microsoft Windows XP [Version 5.1.2600]\n(C) Copyright 1985-2001 Microsoft Corp.\nPortfolio edition by Ahmad Abu Elsamen. Type "help" to get started.\n` }]);
  const [value, setValue] = useState('');
  const [past, setPast] = useState<string[]>([]);
  const [cursor, setCursor] = useState(0);
  const [folder, setFolder] = useState('home');
  const [color, setColor] = useState('');
  const [rain, setRain] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); }, [lines, rain]);

  const here = getFolder(folder, content);
  const prompt = `${here.path.includes(':\\') ? here.path : 'C:\\Documents and Settings\\SAMEN'}>`;
  const print = (text: string, tone?: Line['tone']) => setLines((all) => [...all, { text, tone }].slice(-400));
  const slowly = (rows: string[], gap = 380, tone?: Line['tone']) => rows.forEach((row, i) => timers.current.push(window.setTimeout(() => { print(row, tone); sound.click(); }, i * gap)));

  const commands: Record<string, (rest: string) => void> = {
    help: () => print(`ABOUT         Who is Ahmad?          EXPERIENCE      Work and education\nPROJECTS      List projects          PROJECT <name>  Run one\nSKILLS        List skills            ACHIEVEMENTS    List trophies\nCONTACT       Ways to reach Ahmad    CV              Open the CV\nGITHUB        Open GitHub            LINKEDIN        Open LinkedIn\n\nDIR, CD, TYPE, START, TREE           Move around the file system\nCLS, DATE, TIME, VER, ECHO, COLOR    The usual\nTASKLIST, IPCONFIG, PING, SYSTEMINFO Also the usual\nSCORES        Best Minesweeper times SECRETS         ${found.length} of ${Object.keys(SECRETS).length} found\nEXIT          Close this window`),
    about: () => print(`${fullName(content).toUpperCase()}\n${content.about.details.role}, ${content.about.details.location}\n\n${content.about.intro}`),
    whoami: () => print(name ? `You are ${name}. This is SAMEN: ${content.about.details.role}.` : `SAMEN: ${content.about.details.role}`),
    projects: () => print(content.projects.map((item) => `  ${item.id.padEnd(10)} ${item.title}`).join('\n') + '\n\nType PROJECT followed by a name, for example: project seer'),
    project: (rest) => { const item = content.projects.find((entry) => entry.id === rest || entry.title.toLowerCase().includes(rest)); if (!rest || !item) return print(`Which one? ${content.projects.map((entry) => entry.id).join(', ')}`, 'error'); print(`Starting ${item.title}...`); openProject(item); },
    skills: () => print(content.skills.map((item) => `${item.name}\n  ${item.items.join(', ')}`).join('\n')),
    experience: () => print(content.experience.map((item) => `${item.title}, ${item.org}${item.period ? `\n  ${item.period}` : ''}`).join('\n')),
    achievements: () => print(content.achievements.map((item) => `[${item.year}] ${item.title}`).join('\n')),
    contact: () => print(`E-mail    ${content.contact.email}\nPhone     ${content.contact.phone}\nGitHub    ${content.contact.github}\nLinkedIn  ${content.contact.linkedin}\n\nOr type MAIL to write from here.`),
    mail: () => { open('contact'); }, cv: () => (content.cv ? openCv(content) : print('No CV is installed.', 'error')),
    github: () => { print('Opening GitHub...'); external(content.contact.github); }, linkedin: () => { print('Opening LinkedIn...'); external(content.contact.linkedin); },
    cls: () => setLines([]), clear: () => setLines([]), exit: () => closeWindow(id),
    date: () => print(`The current date is: ${new Date().toLocaleDateString('en-US', { weekday: 'short', month: '2-digit', day: '2-digit', year: 'numeric' })}`), time: () => print(`The current time is: ${new Date().toLocaleTimeString('en-GB')}`),
    ver: () => print('Microsoft Windows XP [Version 5.1.2600], more or less'), echo: (rest) => print(rest || 'ECHO is on.'),
    dir: () => print(` Directory of ${here.path}\n\n${here.nodes.map((node) => `${node.date ?? '29/08/2026'}  ${node.folder ? '<DIR>     ' : (node.size ?? '').replace(' KB', '').padStart(7) + ' KB'}  ${node.name}`).join('\n')}\n      ${here.nodes.length} item(s)`), ls: () => { print("'ls' is a Linux command. Ahmad would approve. Here you go anyway:"); commands.dir(''); },
    cd: (rest) => { if (!rest) return print(here.path); if (rest === '..') return setFolder(here.parent && here.parent !== 'computer' && here.parent !== 'desktop' ? here.parent : 'c'); if (rest === '\\' || rest === 'c:\\') return setFolder('c'); const node = here.nodes.find((item) => item.folder && item.name.toLowerCase().startsWith(rest)); if (node?.folder) setFolder(node.folder); else print('The system cannot find the path specified.', 'error'); },
    type: (rest) => { const node = here.nodes.find((item) => item.name.toLowerCase() === rest); if (!node) return print('The system cannot find the file specified.', 'error'); if (/text/i.test(node.type)) { node.run?.(); print(`Opening ${node.name}...`); } else print('That is not a text file.', 'error'); },
    start: (rest) => { if (!launch(rest || 'cmd', content)) print(`Windows cannot find '${rest}'.`, 'error'); },
    tree: () => print('C:\\\n├── Documents and Settings\n│   └── SAMEN\n│       └── My Documents\n│           ├── My Projects\n' + content.projects.map((item, i) => `│           │   ${i === content.projects.length - 1 ? '└' : '├'}── ${item.id}`).join('\n') + '\n│           ├── My Pictures\n│           └── My Music\n├── Program Files\n└── WINDOWS\n    └── system32   (do not touch)'),
    tasklist: () => print('Image Name                  PID\n' + ['System', 'explorer.exe', 'curiosity.exe', 'coffee.exe'].concat(system.get().windows.map((win) => `${win.app}.exe`)).map((item, i) => `${item.padEnd(26)} ${String(4 + i * 132).padStart(4)}`).join('\n')),
    ipconfig: () => print('Windows IP Configuration\n\n   Host Name . . . . . : AHMAD-PC\n   IP Address. . . . . : 127.0.0.1 (there is no place like it)\n   Default Gateway . . : Amman, Jordan'),
    systeminfo: () => print(`Host Name:      AHMAD-PC\nOS Name:        AHMAD_OS (XP compatible)\nOwner:          ${fullName(content)}\nLocation:       ${content.about.details.location}\nStatus:         ${content.about.details.status}\nHotfixes:       ${content.projects.length} projects, ${content.achievements.length} achievements`),
    ping: (rest) => slowly([`Pinging ${rest || 'ahmad'} with 32 bytes of curiosity:`, ...[1, 2, 3].map(() => `Reply from ${rest || 'ahmad'}: bytes=32 time=${1 + Math.floor(Math.random() * 40)}ms TTL=64`), rest ? 'Ping statistics: 0% loss' : 'Usually replies faster by e-mail. Type CONTACT.']),
    color: (rest) => { const colors: Record<string, string> = { a: '#4dff4d', b: '#5ff', c: '#ff6b6b', d: '#ff7bff', e: '#ffff6b', f: '#fff', '7': '' }; const key = rest.at(-1) ?? ''; if (key in colors) setColor(colors[key]); else print('Try COLOR A, B, C, D, E, F or 7.'); },
    scores: () => void api<{ scores: { name: string; score: number }[] }>('/scores/mines-beginner').then(({ scores }) => print(scores.length ? scores.map((item, i) => `${String(i + 1).padStart(2)}. ${item.name.padEnd(24)} ${item.score} s`).join('\n') : 'No times yet. Type START MINESWEEPER and set the first.')).catch(() => print('The score server is not answering.', 'error')),
    secrets: () => print(Object.entries(SECRETS).map(([key, label]) => `[${found.includes(key) ? 'x' : ' '}] ${found.includes(key) ? label : '???'}`).join('\n') + (found.length === Object.keys(SECRETS).length ? '\n\nAll of them. Ahmad would like to work with someone like you.' : `\n\nSome live here. Try: ${SECRET_HINTS}`)),
    fortune: () => print(FORTUNES[Math.floor(Math.random() * FORTUNES.length)]),
    sudo: (rest) => { discover('sudo'); if (/make me a sandwich/.test(rest)) return print('Okay.'); print('SAMEN is not in the sudoers file. This is Windows. There is no sudoers file.\nThis incident will be reported to Ahmad, who will be impressed.', 'error'); },
    rm: (rest) => { if (!/-.*r/.test(rest)) return print('rm: be specific. Or do not.'); discover('sudo'); slowly(['Deleting C:\\WINDOWS...', 'Deleting C:\\Documents and Settings...', 'Deleting your browser history...', 'Just kidding. This is a portfolio. Everything is still here.'], 600); },
    format: () => slowly(['WARNING: ALL DATA ON DRIVE C: WILL BE LOST', 'Formatting 1%', 'Formatting 2%', 'Insufficient coffee. Format cancelled.'], 600),
    hack: () => { slowly(['Connecting to mainframe...', 'Bypassing firewall [##########] 100%', 'Typing very fast...', 'ACCESS GRANTED', '', 'Nothing was hacked. Real security work is mostly reading Wireshark captures.'], 520, 'green'); },
    coffee: () => { discover('coffee'); print('      ( (\n       ) )\n    ........\n    |      |]\n    \\      /\n     `----\'\nError 418: I am a teapot. But here, take this one.'); },
    matrix: () => { discover('matrix'); print('Wake up, Neo... Click anywhere or press a key to leave.', 'green'); setRain(true); timers.current.push(window.setTimeout(() => setRain(false), 12_000)); },
    cowsay: (rest) => { const text = rest || 'hire Ahmad'; print(` ${'_'.repeat(text.length + 2)}\n< ${text} >\n ${'-'.repeat(text.length + 2)}\n        \\   ^__^\n         \\  (oo)\\_______\n            (__)\\       )\\/\\\n                ||----w |\n                ||     ||`); },
    secret: () => { print('Somewhere in C:\\WINDOWS\\system32 there is a door.\nThe other way in starts with: up, up, down, down...'); }, konami: () => print('Not here. On the desktop. With the arrow keys.'),
    'samen-admin': () => { open('admin'); }, bsod: () => bsod(), shutdown: (rest) => (rest.includes('r') ? restart() : system.set({ shutdownDialog: 'off' })), reboot: () => restart(), vim: () => print('You are now in vim. Nobody has ever left.\n(Kidding. Type anything.)'), emacs: () => print('Emacs is a fine operating system. This one is smaller.'), python: () => print('Python 2.2.1 (#34, Aug 29 2001)\n>>> import antigravity\nToo late, you are already floating. Type anything to come down.'), git: (rest) => print(rest.startsWith('blame') ? 'It was Ahmad. It is always Ahmad.' : 'On branch main\nYour portfolio is up to date.\nnothing to commit, working tree clean (for once)'), hello: () => print('Hello! Type HELP to see what I can do.'),
  };

  const submit = (raw: string) => {
    print(`${prompt}${raw}`, 'in');
    setValue('');
    if (!raw.trim()) return;
    setPast((all) => [...all, raw]);
    setCursor(past.length + 1);
    const [word, ...rest] = raw.trim().split(/\s+/);
    const key = word.toLowerCase().replace(/^cd(\.\.|\\)$/, 'cd');
    const args = /^cd(\.\.|\\)$/i.test(word) ? word.slice(2) : key === 'echo' || key === 'cowsay' ? rest.join(' ') : rest.join(' ').toLowerCase();
    if (Object.hasOwn(commands, key)) commands[key](args);
    else if (!launch(raw, content)) print(`'${word}' is not recognized as an internal or external command,\noperable program or batch file. Try "help".`, 'error');
  };
  const keys = (event: KeyboardEvent<HTMLInputElement>) => {
    if (rain) { setRain(false); event.preventDefault(); return; }
    if (event.key === 'Enter') submit(value);
    else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') { const next = Math.max(0, Math.min(past.length, cursor + (event.key === 'ArrowUp' ? -1 : 1))); setCursor(next); setValue(past[next] ?? ''); event.preventDefault(); }
    else if (event.key === 'Tab' && value) { const match = Object.keys(commands).find((key) => key.startsWith(value.toLowerCase())); if (match) { setValue(match); event.preventDefault(); } }
    else if (event.key === 'c' && event.ctrlKey && !getSelection()?.toString()) { timers.current.forEach(clearTimeout); print(`${prompt}${value}^C`, 'in'); setValue(''); }
  };

  return <div className="cmd" style={color ? { color } : undefined} onClick={() => { setRain(false); if (!getSelection()?.toString()) input.current?.focus({ preventScroll: true }); }}>
    <div role="log">{lines.map((line, i) => <pre key={i} className={line.tone}>{line.text}</pre>)}</div>
    <label className="cmd-line"><span>{prompt}</span><input ref={input} data-autofocus value={value} onChange={(event) => setValue(event.target.value)} onKeyDown={keys} aria-label="Command" autoCapitalize="none" autoComplete="off" autoCorrect="off" spellCheck={false} data-testid="terminal-input" /></label>
    <div ref={end} />
    {rain && <Rain />}
  </div>;
}

function Rain() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!; const ctx = canvas.getContext('2d')!;
    canvas.width = canvas.offsetWidth; canvas.height = canvas.offsetHeight;
    const drops = Array.from({ length: Math.ceil(canvas.width / 14) }, () => Math.random() * -30);
    const timer = setInterval(() => {
      ctx.fillStyle = 'rgba(0,0,0,.09)'; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.font = '14px monospace';
      drops.forEach((y, i) => { ctx.fillStyle = Math.random() > 0.95 ? '#e6ffe9' : '#1fd655'; ctx.fillText(String.fromCharCode(0x30a0 + Math.random() * 96), i * 14, y * 14); drops[i] = y * 14 > canvas.height && Math.random() > 0.95 ? 0 : y + 1; });
    }, 50);
    return () => clearInterval(timer);
  }, []);
  return <canvas className="rain" ref={ref} />;
}
