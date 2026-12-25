// What is installed. Components live in apps/index.tsx; this stays plain data.
export type AppMeta = { title: string; icon: string; w: number; h: number; fixed?: boolean; multi?: boolean; blurb?: string };

export const APPS = {
  about: { title: 'System Properties', icon: 'about', w: 440, h: 520, fixed: true, blurb: 'Who Ahmad is, in System Properties form' },
  explorer: { title: 'My Computer', icon: 'folder', w: 760, h: 540, multi: true, blurb: 'Browse the files on SAMEN-PC' },
  project: { title: 'Project', icon: 'exe', w: 800, h: 580, blurb: 'A project window' },
  achievements: { title: 'Achievements', icon: 'achievements', w: 680, h: 540, blurb: 'Competitions, awards and statistics' },
  experience: { title: 'Experience', icon: 'work', w: 600, h: 480, blurb: 'Work, education and volunteering' },
  skills: { title: 'Add or Remove Programs', icon: 'skills', w: 700, h: 520, blurb: 'Skills, listed as installed programs' },
  terminal: { title: 'Command Prompt', icon: 'terminal', w: 668, h: 420, blurb: 'Type help. Then type something you should not.' },
  contact: { title: 'Outlook Express', icon: 'mail', w: 720, h: 540, blurb: 'Send Ahmad a message' },
  browser: { title: 'Internet Explorer', icon: 'browser', w: 840, h: 600, blurb: 'The world wide web, as it was' },
  guestbook: { title: 'Guestbook', icon: 'guestbook', w: 640, h: 560, blurb: 'Leave a note for everyone to see' },
  mines: { title: 'Minesweeper', icon: 'mines', w: 0, h: 0, fixed: true, blurb: 'With a worldwide best times table' },
  snake: { title: 'Snake', icon: 'snake', w: 0, h: 0, fixed: true, blurb: 'Feed the snake compiler warnings' },
  paint: { title: 'untitled - Paint', icon: 'paint', w: 760, h: 560, blurb: 'Draw something and submit it to the gallery' },
  media: { title: 'Windows Media Player', icon: 'media', w: 560, h: 440, blurb: 'Tunes synthesised live, with visualisations' },
  notepad: { title: 'Untitled - Notepad', icon: 'notepad', w: 600, h: 440, multi: true, blurb: 'Plain text' },
  calc: { title: 'Calculator', icon: 'calc', w: 0, h: 0, fixed: true, blurb: 'Adds things up' },
  viewer: { title: 'Windows Picture and Fax Viewer', icon: 'image', w: 720, h: 560, blurb: 'Look at pictures' },
  taskmgr: { title: 'Windows Task Manager', icon: 'taskmgr', w: 420, h: 460, blurb: 'See what is running, and end it' },
  display: { title: 'Display Properties', icon: 'display', w: 420, h: 490, fixed: true, blurb: 'Themes, wallpaper, screen saver, CRT mode' },
  sounds: { title: 'Sounds and Audio Devices Properties', icon: 'sound', w: 400, h: 400, fixed: true, blurb: 'Volume and system sounds' },
  clock: { title: 'Date and Time Properties', icon: 'clock', w: 440, h: 372, fixed: true, blurb: 'Amman time, and yours' },
  search: { title: 'Search Results', icon: 'search', w: 720, h: 500, blurb: 'Find anything on this computer' },
  run: { title: 'Run', icon: 'run', w: 380, h: 0, fixed: true, blurb: 'Open a program by name' },
  help: { title: 'Help and Support Center', icon: 'help', w: 700, h: 520, blurb: 'How to use this portfolio' },
  secret: { title: 'Developer Room', icon: 'secret', w: 560, h: 480, blurb: 'You were not supposed to find this' },
  admin: { title: 'Computer Management', icon: 'admin', w: 860, h: 600, blurb: 'For the administrator' },
  custom: { title: 'Application', icon: 'exe', w: 620, h: 480 },
  msgbox: { title: '', icon: 'info', w: 0, h: 0, fixed: true, multi: true },
} satisfies Record<string, AppMeta>;

export type AppId = keyof typeof APPS;
export const appMeta = (id: AppId): AppMeta => APPS[id];
