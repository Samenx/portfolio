// Everything that is not the desktop: BIOS, boot, welcome, shut down, BSOD.
import { useEffect, useState } from 'react';
import { useContent } from '@/os/content';
import { memory } from '@/os/settings';
import { sound } from '@/os/sound';
import { restart, setPhase, system } from '@/os/system';
import { Picture } from '@/ui/controls';
import { Flag, Icon } from '@/ui/icons';

export function Bios() {
  const [line, setLine] = useState(0);
  const [ram, setRam] = useState(0);
  const lines = ['AHMAD-PC BIOS v1.0, An Energy Star Ally', 'Copyright (C) 2005-2026, SAMEN Software, Amman, Jordan', '', 'Main Processor : Curiosity(R) 4 CPU 2.00GHz', `Memory Testing : ${ram}K ${ram >= 524288 ? 'OK' : ''}`, '', 'Detecting Primary Master   ... SAMEN-HDD 40GB', 'Detecting Primary Slave    ... LFS CD-ROM', 'Detecting ESP32 on COM3    ... OK', 'Detecting Coffee           ... LOW', '', 'Loading AHMAD_OS...'];
  useEffect(() => {
    const step = setInterval(() => setLine((n) => n + 1), 110);
    const count = setInterval(() => setRam((n) => Math.min(524288, n + 52429)), 45);
    const done = setTimeout(() => setPhase('boot'), 1900);
    const skip = () => setPhase('login');
    window.addEventListener('keydown', skip);
    return () => { clearInterval(step); clearInterval(count); clearTimeout(done); window.removeEventListener('keydown', skip); };
  }, []);
  return <main className="bios" onClick={() => setPhase('login')}>
    <pre>{lines.slice(0, line).join('\n')}<i>_</i></pre>
    <footer>Press any key or tap to skip</footer>
  </main>;
}

export function Boot() {
  useEffect(() => {
    const done = setTimeout(() => setPhase('login'), 2600);
    const skip = () => setPhase('login');
    window.addEventListener('keydown', skip);
    return () => { clearTimeout(done); window.removeEventListener('keydown', skip); };
  }, []);
  return <main className="bootscreen" onClick={() => setPhase('login')}>
    <div className="boot-logo"><Flag size={96} /><p><small>SAMEN-PC</small><b>Windows<sup>xp</sup></b><span>Portfolio Edition</span></p></div>
    <div className="boot-bar" role="progressbar" aria-label="Starting"><i /></div>
    <footer><span>Copyright © Ahmad Abu Elsamen</span><b>SAMEN<sup>®</sup></b></footer>
  </main>;
}

export function Login() {
  const content = useContent();
  const enter = () => { sound.startup(); setPhase('welcome'); };
  return <main className="login">
    <div className="login-mid">
      <div className="login-brand"><div><Flag size={74} /><p><small>SAMEN-PC</small><b>Windows<sup>xp</sup></b></p></div><p>To begin, click your user name</p></div>
      <div className="login-users">
        <button onClick={enter} data-testid="login-samen" autoFocus><Picture src={content.aboutImage} alt="" icon="about" size={48} className="avatar" /><span><b>SAMEN</b><small>Ahmad's desktop. The full experience.</small></span></button>
        <button onClick={() => setPhase('professional')} data-testid="login-recruiter"><span className="avatar picture"><Icon name="professional" size={44} /></span><span><b>Recruiter</b><small>In a hurry? One plain page, no windows.</small></span></button>
      </div>
    </div>
    <footer><button onClick={() => setPhase('shutdown')}><Icon name="power" size={26} /> Turn off SAMEN-PC</button><p>After you log on, everything on the desktop can be opened,<br />moved, resized and generally messed with.</p></footer>
  </main>;
}

export function Message({ phase }: { phase: 'welcome' | 'logoff' | 'shutdown' }) {
  const [text, next] = ({ welcome: ['welcome', 'desktop'], logoff: ['Logging off…', 'login'], shutdown: ['Windows is shutting down…', 'off'] } as const)[phase];
  useEffect(() => {
    if (phase !== 'welcome') sound.shutdown();
    const done = setTimeout(() => setPhase(next), phase === 'welcome' ? 1300 : 2000);
    return () => clearTimeout(done);
  }, [phase]);
  return <main className={`login message ${phase}`}><div className="login-mid"><p>{text}</p></div></main>;
}

export function Off() {
  return <main className="off"><p>It is now safe to turn off your computer.</p><button onClick={restart} autoFocus aria-label="Turn the computer back on"><Icon name="power" size={54} /></button><small>…or press the button to turn it back on</small></main>;
}

export function Bsod() {
  const [dump, setDump] = useState(0);
  useEffect(() => {
    const count = setInterval(() => setDump((n) => Math.min(100, n + 4)), 130);
    const ready = setTimeout(() => window.addEventListener('keydown', restart, { once: true }), 700);
    return () => { clearInterval(count); clearTimeout(ready); window.removeEventListener('keydown', restart); };
  }, []);
  return <main className="bsod" onClick={restart}><pre>{`A problem has been detected and Windows has been shut down to prevent damage
to your computer.

CURIOSITY_KILLED_THE_KERNEL

If this is the first time you've seen this Stop error screen, congratulations,
you clicked something you were told not to click. If this screen appears again,
follow these steps:

Check to make sure any new hardware or software is properly installed.
If this is a new installation, invite Ahmad to a job interview. Linux
has been compiled by hand at this desk, one package at a time.

Technical information:

*** STOP: 0x000003F1 (0x00000200, 0x000007EA, 0xC0FFEE00, 0x0000JOFD)

***  samen.sys - Address C0FFEE00 base at C0FF0000, DateStamp 6a92f1c3

Beginning dump of physical memory
Physical memory dump complete: ${String(dump).padStart(3)}

Press any key to restart. Nothing was harmed.`}</pre></main>;
}

export function ShutdownDialog() {
  const mode = system.use((state) => state.shutdownDialog);
  useEffect(() => {
    if (!mode) return;
    const esc = (event: KeyboardEvent) => { if (event.key === 'Escape') system.set({ shutdownDialog: null }); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [mode]);
  if (!mode) return null;
  const close = () => system.set({ shutdownDialog: null });
  const leave = (phase: 'logoff' | 'shutdown') => { system.set({ windows: [], active: 0 }); setPhase(phase); };
  const buttons = mode === 'off'
    ? [['standby', 'Stand By', () => { close(); system.set({ saver: true }); }], ['power', 'Turn Off', () => leave('shutdown')], ['restart', 'Restart', restart]] as const
    : [['about', 'Switch User', () => setPhase('login')], ['logoff', 'Log Off', () => leave('logoff')]] as const;
  return <div className="shutdown-veil"><section className="shutdown" role="dialog" aria-modal="true" aria-label={mode === 'off' ? 'Turn off computer' : 'Log off Windows'}>
    <header><h2>{mode === 'off' ? 'Turn off computer' : 'Log Off Windows'}</h2><Flag size={32} /></header>
    <div>{buttons.map(([icon, label, run], i) => <button key={label} onClick={run} autoFocus={i === 0}><Icon name={icon} size={38} /><span>{label}</span></button>)}</div>
    <footer><button className="btn" onClick={close}>Cancel</button></footer>
  </section></div>;
}

export const visitorName = () => memory.get().name;
