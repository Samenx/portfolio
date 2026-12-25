import { useEffect, useRef, useState } from 'react';
import { useContent } from '@/os/content';
import { allPictures, openFolder } from '@/os/files';
import { memory, settings } from '@/os/settings';
import { audio } from '@/os/sound';
import { ask, closeWindow, msgbox, open, updateWindow } from '@/os/system';
import { MenuBar, Tabs, Group } from '@/ui/controls';
import { Glyph, Icon } from '@/ui/icons';
import type { AppProps } from '.';

// -------------------------------------------------------------- Media Player
// Tunes are note tables: semitones from A3, one character column per 1/8 note.
type Tune = { id: string; name: string; bpm: number; wave: OscillatorType; lead: (number | null)[]; chords: number[][] };
const _ = null;
const TUNES: Tune[] = [
  { id: 'bliss', name: 'Rolling Hills', bpm: 96, wave: 'triangle', lead: [7, _, 10, 12, _, 10, 7, _, 5, _, 7, 10, _, _, _, _, 7, _, 10, 12, _, 15, 14, _, 12, _, 10, 7, _, _, _, _], chords: [[-5, 2, 7], [-9, -2, 3], [-7, 0, 5], [-2, 5, 10]] },
  { id: 'compile', name: 'Compiling at 3 AM', bpm: 132, wave: 'square', lead: [0, 0, 12, _, 10, _, 7, 3, 5, 5, 7, _, 3, _, 0, _, 0, 0, 12, _, 15, _, 12, 10, 7, _, 10, _, 12, _, _, _], chords: [[-12, 0, 3], [-16, -4, 0], [-9, 3, 7], [-14, -2, 2]] },
  { id: 'tide', name: 'Aqaba Tide', bpm: 78, wave: 'sine', lead: [0, _, 1, _, 4, _, 5, 4, 1, _, 0, _, _, _, _, _, 5, _, 7, _, 8, _, 7, 5, 4, _, 1, _, 0, _, _, _], chords: [[-12, -5, 0], [-11, -4, 1], [-7, 0, 5], [-12, -5, 0]] },
];

export function Media({ args }: AppProps) {
  const [current, setCurrent] = useState(TUNES.find((tune) => tune.id === args.track) ?? TUNES[0]);
  const [playing, setPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [style, setStyle] = useState<'bars' | 'wave' | 'ambience'>('bars');
  const canvas = useRef<HTMLCanvasElement>(null);
  const analyser = useRef<AnalyserNode | null>(null);
  const { volume, muted } = settings.use((state) => state);
  useEffect(() => { if (args.track) { setCurrent(TUNES.find((tune) => tune.id === args.track) ?? TUNES[0]); setPosition(0); setPlaying(true); } }, [args]);

  useEffect(() => {
    if (!playing) return;
    const { context, master } = audio();
    const bus = context.createGain(); bus.gain.value = 0.5;
    const scope = context.createAnalyser(); scope.fftSize = 128; scope.smoothingTimeConstant = 0.82;
    bus.connect(scope).connect(master); analyser.current = scope;
    const beat = 30 / current.bpm;
    let n = position; let when = context.currentTime + 0.08;
    const note = (semitone: number, at: number, length: number, gain: number, type: OscillatorType) => { const osc = context.createOscillator(); const env = context.createGain(); osc.type = type; osc.frequency.value = 220 * 2 ** (semitone / 12); env.gain.setValueAtTime(0, at); env.gain.linearRampToValueAtTime(gain, at + 0.02); env.gain.exponentialRampToValueAtTime(0.0001, at + length); osc.connect(env).connect(bus); osc.start(at); osc.stop(at + length + 0.05); };
    const fill = () => {
      while (when < context.currentTime + 0.35) {
        const i = n % 32; const chord = current.chords[Math.floor(i / 8)];
        const lead = current.lead[i]; if (lead !== null && lead !== undefined) note(lead + (Math.floor(n / 32) % 2 ? 0 : 0), when, beat * 2.6, current.wave === 'square' ? 0.09 : 0.26, current.wave);
        if (i % 4 === 0) note(chord[0] - 12, when, beat * 3.6, 0.28, 'triangle');
        note(chord[i % 3], when, beat * 1.8, 0.07, 'sine');
        n = (n + 1) % 128; when += beat;
      }
      setPosition(n);
    };
    fill();
    const timer = setInterval(fill, 100);
    return () => { clearInterval(timer); bus.gain.linearRampToValueAtTime(0, context.currentTime + 0.05); setTimeout(() => bus.disconnect(), 120); analyser.current = null; };
  }, [playing, current]);

  useEffect(() => {
    const surface = canvas.current!; const ctx = surface.getContext('2d')!; let frame = 0; const data = new Uint8Array(64);
    const loop = (t: number) => {
      const w = surface.width; const h = surface.height; const scope = analyser.current;
      ctx.fillStyle = style === 'ambience' ? 'rgba(0,0,20,.08)' : '#000'; ctx.fillRect(0, 0, w, h);
      if (scope) {
        if (style === 'wave') { scope.getByteTimeDomainData(data); ctx.strokeStyle = '#6dff8b'; ctx.lineWidth = 2; ctx.beginPath(); data.forEach((v, i) => ctx.lineTo((i / 63) * w, (v / 255) * h)); ctx.stroke(); }
        else { scope.getByteFrequencyData(data); if (style === 'bars') for (let i = 0; i < 40; i++) { const v = (data[i] / 255) * h; const grad = ctx.createLinearGradient(0, h, 0, 0); grad.addColorStop(0, '#1d6bff'); grad.addColorStop(1, '#9dffef'); ctx.fillStyle = grad; ctx.fillRect(i * (w / 40) + 1, h - v, w / 40 - 2, v); } else for (let i = 0; i < 28; i++) { const r = (data[i] / 255) * h * 0.42; const a = i * 0.7 + t / 1800; ctx.fillStyle = `hsl(${(i * 12 + t / 30) % 360} 90% 60% / .5)`; ctx.beginPath(); ctx.arc(w / 2 + Math.cos(a) * r * 1.8, h / 2 + Math.sin(a) * r, 2 + r / 12, 0, 7); ctx.fill(); } }
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [style]);
  const skip = (step: number) => { setCurrent(TUNES[(TUNES.indexOf(current) + step + TUNES.length) % TUNES.length]); setPosition(0); };
  const total = Math.round((128 * 30) / current.bpm); const now = Math.round((position * 30) / current.bpm);
  const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  return <div className="wmp">
    <div className="wmp-top"><b>{playing ? current.name : 'Ready'}</b><button onClick={() => setStyle(style === 'bars' ? 'wave' : style === 'wave' ? 'ambience' : 'bars')}>Visualisation: {{ bars: 'Bars', wave: 'Scope', ambience: 'Ambience' }[style]}</button></div>
    <div className="wmp-mid"><div className="wmp-screen"><canvas ref={canvas} width={400} height={240} />{!playing && <Icon name="media" size={90} />}</div>
      <ol>{TUNES.map((tune) => <li key={tune.id}><button className={tune === current ? 'on' : ''} onClick={() => { setCurrent(tune); setPosition(0); setPlaying(true); }}>{tune.name}</button></li>)}</ol></div>
    <progress max={128} value={position} aria-label="Position" />
    <div className="wmp-bar"><button className="wmp-play" aria-label={playing ? 'Pause' : 'Play'} onClick={() => setPlaying(!playing)}><Glyph name={playing ? 'pause' : 'play'} /></button><button aria-label="Stop" onClick={() => { setPlaying(false); setPosition(0); }}><Glyph name="stop" /></button><button aria-label="Previous" onClick={() => skip(-1)}><Glyph name="prev" /></button><button aria-label="Next" onClick={() => skip(1)}><Glyph name="next" /></button><button aria-label="Mute" aria-pressed={muted} onClick={() => settings.set({ muted: !muted })}><Icon name={muted ? 'mute' : 'sound'} /></button><input type="range" min="0" max="1" step="0.05" value={volume} aria-label="Volume" onChange={(event) => settings.set({ volume: Number(event.target.value) })} /><span>{clock(now)} / {clock(total)}</span></div>
  </div>;
}

// -------------------------------------------------------------------- Notepad
export function Notepad({ id, args }: AppProps) {
  const [text, setText] = useState<string>(args.text ?? '');
  const [name, setName] = useState<string>(args.name ?? 'Untitled');
  const [fileId, setFileId] = useState<string | undefined>(args.fileId);
  const [wrap, setWrap] = useState(true);
  const area = useRef<HTMLTextAreaElement>(null);
  const [line, setLine] = useState('Ln 1, Col 1');
  useEffect(() => updateWindow(id, { title: `${name} - Notepad` }), [name]);
  const save = async (as = false) => {
    let file = name; let key = fileId;
    if (!key || as) { const wanted = await ask('Save As', 'File name (saved in My Documents, on this browser only):', args.name && !fileId ? `Copy of ${args.name}` : 'note.txt', 40); if (!wanted?.trim()) return; file = /\.\w+$/.test(wanted) ? wanted : `${wanted}.txt`; key = crypto.randomUUID(); }
    const entry = { id: key, name: file, text, date: new Date().toISOString() };
    memory.set(({ files }) => ({ files: [...files.filter((item) => item.id !== key), entry] }));
    setName(file); setFileId(key);
  };
  const where = () => { const before = area.current!.value.slice(0, area.current!.selectionStart).split('\n'); setLine(`Ln ${before.length}, Col ${before.at(-1)!.length + 1}`); };
  return <div className="column">
    <MenuBar menus={{ File: [{ label: 'New', run: () => open('notepad') }, { label: 'Open…', run: () => openFolder('documents') }, { label: 'Save', hint: 'Ctrl+S', run: () => void save() }, { label: 'Save As…', run: () => void save(true) }, '-', { label: 'Exit', run: () => closeWindow(id) }], Edit: [{ label: 'Select All', run: () => area.current?.select() }, { label: 'Copy all', run: () => void navigator.clipboard?.writeText(text) }, { label: 'Time/Date', hint: 'F5', run: () => setText(`${text}${new Date().toLocaleString('en-GB')}`) }], Format: [{ label: 'Word Wrap', checked: wrap, run: () => setWrap(!wrap) }], Help: [{ label: 'About Notepad', run: () => void msgbox({ title: 'About Notepad', icon: 'notepad', silent: true, text: 'Notepad has no AI, no tabs, no cloud and no opinions.\n\nIt just holds the text.' }) }] }} />
    <textarea ref={area} className="notepad" aria-label={name} wrap={wrap ? 'soft' : 'off'} value={text} spellCheck={false} onChange={(event) => { setText(event.target.value); where(); }} onSelect={where} onKeyDown={(event) => { if (event.ctrlKey && event.key === 's') { event.preventDefault(); void save(); } }} />
    <footer className="statusbar"><span className="status-r">{line}</span></footer>
  </div>;
}

// ----------------------------------------------------------------- Calculator
export function Calculator() {
  const [shown, setShown] = useState('0');
  const [pending, setPending] = useState<{ value: number; op: string } | null>(null);
  const [fresh, setFresh] = useState(true);
  const [store, setStore] = useState(0);
  const format = (n: number) => (Number.isFinite(n) ? String(Number(n.toPrecision(14))) : 'Cannot divide by zero');
  const apply = (a: number, b: number, op: string) => (op === '+' ? a + b : op === '-' ? a - b : op === '*' ? a * b : a / b);
  const press = (key: string) => {
    const value = Number(shown) || 0;
    if (/^\d$/.test(key)) { setShown(fresh || shown === '0' ? key : shown.length < 16 ? shown + key : shown); setFresh(false); }
    else if (key === '.') { if (fresh) setShown('0.'); else if (!shown.includes('.')) setShown(`${shown}.`); setFresh(false); }
    else if ('+-*/'.includes(key)) { const total = pending && !fresh ? apply(pending.value, value, pending.op) : value; setShown(format(total)); setPending({ value: total, op: key }); setFresh(true); }
    else if (key === '=') { if (pending) setShown(format(apply(pending.value, value, pending.op))); setPending(null); setFresh(true); }
    else if (key === 'C') { setShown('0'); setPending(null); setFresh(true); } else if (key === 'CE') { setShown('0'); setFresh(true); }
    else if (key === '←') setShown(fresh || shown.length < 2 ? '0' : shown.slice(0, -1));
    else if (key === '±') setShown(format(-value)); else if (key === 'sqrt') { setShown(value < 0 ? 'Invalid input' : format(Math.sqrt(value))); setFresh(true); } else if (key === '1/x') { setShown(format(1 / value)); setFresh(true); } else if (key === '%') { setShown(format(((pending?.value ?? 0) * value) / 100)); setFresh(true); }
    else if (key === 'MC') setStore(0); else if (key === 'MR') { setShown(format(store)); setFresh(true); } else if (key === 'MS') { setStore(value); setFresh(true); } else if (key === 'M+') { setStore(store + value); setFresh(true); }
  };
  const rows = ['MC 7 8 9 / sqrt', 'MR 4 5 6 * %', 'MS 1 2 3 - 1/x', 'M+ 0 ± . + ='].flatMap((row) => row.split(' '));
  return <div className="calc" tabIndex={0} data-autofocus onKeyDown={(event) => { const key = { Enter: '=', Escape: 'C', Backspace: '←', Delete: 'CE', ',': '.' }[event.key] ?? event.key; if (/^(\d|[-+*/.=C%←]|CE)$/.test(key)) { event.preventDefault(); press(key); } }}>
    <output aria-live="polite">{shown}{/^-?\d+$/.test(shown) && '.'}</output>
    <div className="calc-top"><span>{store ? 'M' : ''}</span>{['←', 'CE', 'C'].map((key) => <button key={key} className="btn red" onClick={() => press(key)}>{key === '←' ? 'Backspace' : key}</button>)}</div>
    <div className="calc-keys">{rows.map((key) => <button key={key} className={`btn ${/^(M.|[-+*/=])$/.test(key) ? 'red' : 'blue'}`} onClick={() => press(key)}>{key}</button>)}</div>
  </div>;
}

// ------------------------------------------------------------- Picture viewer
export function Viewer({ id, args }: AppProps) {
  const pictures = allPictures(useContent());
  const single = args.src as string | undefined;
  const [at, setAt] = useState(() => Math.max(0, pictures.findIndex((item) => item.id === args.start)));
  const [show, setShow] = useState(Boolean(args.slideshow));
  const [zoom, setZoom] = useState(1);
  const [turn, setTurn] = useState(0);
  const [failed, setFailed] = useState(false);
  const item = single ? { title: args.name, src: single } : pictures[at];
  useEffect(() => { if (!single) { const index = pictures.findIndex((entry) => entry.id === args.start); if (index >= 0) setAt(index); setShow(Boolean(args.slideshow)); } }, [args]);
  useEffect(() => { setZoom(1); setTurn(0); setFailed(false); updateWindow(id, { title: `${item?.title ?? 'No picture'} - Windows Picture and Fax Viewer` }); }, [item?.src]);
  useEffect(() => { if (!show || single) return; const timer = setInterval(() => setAt((n) => (n + 1) % pictures.length), 3500); return () => clearInterval(timer); }, [show]);
  const go = (step: number) => setAt((at + step + pictures.length) % pictures.length);
  return <div className="viewer" tabIndex={0} data-autofocus onKeyDown={(event) => { if (!single && event.key === 'ArrowRight') go(1); if (!single && event.key === 'ArrowLeft') go(-1); }}>
    <div className="viewer-stage">{item && !failed ? <img src={item.src} alt={item.title} style={{ transform: `scale(${zoom}) rotate(${turn}deg)` }} onError={() => setFailed(true)} /> : <p><Icon name="image" size={64} /><br />Drawing failed. The picture is not available.</p>}</div>
    <div className="viewer-bar">{!single && <><button aria-label="Previous picture" onClick={() => go(-1)}><Glyph name="prev" /></button><button aria-label="Next picture" onClick={() => go(1)}><Glyph name="next" /></button><button aria-pressed={show} aria-label="Slide show" onClick={() => setShow(!show)}><Glyph name={show ? 'pause' : 'play'} /></button><i /></>}<button aria-label="Zoom in" onClick={() => setZoom(Math.min(4, zoom * 1.3))}>+</button><button aria-label="Zoom out" onClick={() => setZoom(Math.max(0.3, zoom / 1.3))}>−</button><button aria-label="Rotate" onClick={() => setTurn(turn + 90)}><Glyph name="rotate" /></button></div>
  </div>;
}

// ---------------------------------------------------------------------- Clock
const inAmman = (now: Date) => new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Amman' }));
export function ClockApp({ id }: AppProps) {
  const [now, setNow] = useState(new Date());
  const [shift, setShift] = useState(0);
  useEffect(() => { const timer = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(timer); }, []);
  const amman = inAmman(now);
  const month = new Date(now.getFullYear(), now.getMonth() + shift, 1);
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const hour = amman.getHours();
  const mood = hour < 7 ? 'Asleep, or compiling something.' : hour < 9 ? 'First coffee in progress.' : hour < 17 ? 'Probably at university. E-mail works.' : hour < 23 ? 'A good time to send a message.' : 'Awake. Should not be.';
  const hand = (angle: number, length: number, width: number, color = '#1b3f8f') => <line x1="50" y1="50" x2={50 + Math.sin((angle * Math.PI) / 180) * length} y2={50 - Math.cos((angle * Math.PI) / 180) * length} stroke={color} strokeWidth={width} strokeLinecap="round" />;
  return <div className="props"><Tabs tabs={[
    { id: 'date', label: 'Date & Time', body: <div className="clock"><Group label="Date"><div className="row"><button className="btn mini" aria-label="Previous month" onClick={() => setShift(shift - 1)}><Glyph name="back" size={10} /></button><b className="grow center">{month.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</b><button className="btn mini" aria-label="Next month" onClick={() => setShift(shift + 1)}><Glyph name="forward" size={10} /></button></div><div className="calendar">{'SMTWTFS'.split('').map((day, i) => <b key={i}>{day}</b>)}{Array.from({ length: month.getDay() }, (_x, i) => <span key={`e${i}`} />)}{Array.from({ length: days }, (_x, i) => <span key={i} className={!shift && i + 1 === now.getDate() ? 'today' : ''}>{i + 1}</span>)}</div></Group>
      <Group label="Time in Amman"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="47" fill="#fff" stroke="#7f9db9" />{Array.from({ length: 12 }, (_x, i) => <rect key={i} x="48.500" y="5" width="3" height="6" fill="#1b3f8f" transform={`rotate(${i * 30} 50 50)`} />)}{hand(hour * 30 + amman.getMinutes() / 2, 24, 4)}{hand(amman.getMinutes() * 6, 36, 3)}{hand(amman.getSeconds() * 6, 40, 1, '#d6301a')}</svg><p className="center"><b>{amman.toLocaleTimeString('en-US')}</b></p></Group></div> },
    { id: 'zone', label: 'Time Zone', body: <><Group label="Is Ahmad awake?"><p>It is <b>{amman.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}</b> in Amman (GMT+3), and <b>{now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}</b> where you are.</p><p>{mood}</p></Group><div className="row"><button className="btn" onClick={() => open('contact')}>Write to Ahmad</button></div></> },
  ]} /><div className="props-buttons"><button className="btn default" onClick={() => closeWindow(id)}>OK</button></div></div>;
}
