import { useEffect, useState } from 'react';
import { settings } from '@/os/settings';
import { sound } from '@/os/sound';
import { arrange, balloon, closeWindow, focusWindow, minimizeWindow, open, showDesktop, system } from '@/os/system';
import { showMenu } from '@/ui/controls';
import { Flag, Icon } from '@/ui/icons';
import { StartMenu } from './StartMenu';
import { systemMenu } from './Window';

function Clock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const timer = setInterval(() => setNow(new Date()), 5000); return () => clearInterval(timer); }, []);
  return <button className="tray-clock" title={now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })} onClick={() => open('clock')} data-testid="tray-clock"><time>{now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}</time></button>;
}

function Volume() {
  const [shown, setShown] = useState(false);
  const { volume, muted } = settings.use((state) => state);
  useEffect(() => {
    if (!shown) return;
    const away = (event: PointerEvent) => { if (!(event.target as HTMLElement).closest('.volume')) setShown(false); };
    window.addEventListener('pointerdown', away, true);
    return () => window.removeEventListener('pointerdown', away, true);
  }, [shown]);
  return <span className="volume">
    <button title="Volume" aria-label="Volume" onClick={() => setShown(!shown)}><Icon name={muted ? 'mute' : 'sound'} /></button>
    {shown && <div className="volume-pop"><span>Volume</span><input type="range" min="0" max="1" step="0.05" value={volume} aria-label="Volume" onChange={(event) => settings.set({ volume: Number(event.target.value) })} onPointerUp={() => sound.ding()} /><label><input type="checkbox" checked={muted} onChange={(event) => settings.set({ muted: event.target.checked })} /> Mute</label></div>}
  </span>;
}

export function Taskbar() {
  const { windows, active, start, balloon: tip } = system.use((state) => state);
  const tasks = windows.filter((win) => win.app !== 'msgbox');
  return <>
    {start && <StartMenu />}
    <footer className="taskbar" onContextMenu={(event) => showMenu(event, [
      { label: 'Cascade Windows', run: () => arrange('cascade') }, { label: 'Tile Windows Horizontally', run: () => arrange('horizontal') }, { label: 'Tile Windows Vertically', run: () => arrange('vertical') }, { label: 'Show the Desktop', run: showDesktop }, '-', { label: 'Task Manager', icon: 'taskmgr', run: () => open('taskmgr') }, '-', { label: 'Properties', run: () => open('display') },
    ])}>
      <button className={`start ${start ? 'open' : ''}`} aria-expanded={start} aria-label="Start" onClick={() => { sound.click(); system.set({ start: !start }); }} data-testid="button-start"><Flag /><span>start</span></button>
      <div className="quicklaunch">
        <button title="Show Desktop" aria-label="Show Desktop" onClick={showDesktop}><Icon name="display" /></button>
        <button title="Internet Explorer" aria-label="Internet Explorer" onClick={() => open('browser')}><Icon name="browser" /></button>
        <button title="Windows Media Player" aria-label="Windows Media Player" onClick={() => open('media')}><Icon name="media" /></button>
      </div>
      <div className="tasks">{tasks.map((win) => <button key={win.id} data-task={win.id} className={win.id === active && !win.min ? 'on' : ''} title={win.title}
        onClick={() => (win.id === active && !win.min ? minimizeWindow(win.id) : (win.min && sound.restore(), focusWindow(win.id)))}
        onAuxClick={(event) => event.button === 1 && closeWindow(win.id)} onContextMenu={(event) => showMenu(event, systemMenu(win))}><Icon name={win.icon} /><span>{win.title}</span></button>)}</div>
      <div className="tray">
        <button title="Security Center" aria-label="Security Center" onClick={() => balloon('Your computer is protected', 'Ahmad has Wireshark open. Click here if you want to talk about security.', 'shield', () => open('contact'))}><Icon name="shield" /></button>
        <Volume />
        <Clock />
      </div>
      {tip && <div className="balloon" role="status" key={tip.id}><button className="balloon-x" aria-label="Dismiss" onClick={() => system.set({ balloon: null })}>×</button><button className="balloon-main" onClick={() => { system.set({ balloon: null }); tip.action?.(); }}><b><Icon name={tip.icon} /> {tip.title}</b><span>{tip.text}</span></button></div>}
    </footer>
  </>;
}
