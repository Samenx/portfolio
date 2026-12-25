// Small working models of each project. They run on sample data in the
// visitor's browser, and each one says so.
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { msgbox } from '@/os/system';
import { Group } from '@/ui/controls';
import { Icon } from '@/ui/icons';

const Note = ({ children }: { children: string }) => <p className="demo-note"><Icon name="info" /> {children}</p>;

// ----------------------------------------------------------------------- SEER
const FISH = [
  { name: 'Sardine', temp: [21, 24], depth: [5, 45] },
  { name: 'Emperor (Shaari)', temp: [23, 27], depth: [10, 60] },
  { name: 'Grouper (Hamour)', temp: [22, 26], depth: [25, 100] },
  { name: 'Yellowfin tuna', temp: [24, 28], depth: [70, 220] },
];
const COLS = 46;
const ROWS = 30;
/** Sample sea: the shore curves down the left, water warms toward the south. */
function water(x: number, y: number) {
  const shore = 0.2 + 0.07 * Math.sin(y * 5) + 0.04 * Math.sin(y * 13 + 1);
  const off = x - shore;
  const swirl = Math.sin(x * 9 + y * 4) * Math.cos(y * 7 - x * 3);
  return { land: off < 0, depth: Math.max(1, off * 260 + swirl * 22), temp: 21.5 + y * 4.4 + swirl * 1.3 - off * 1.2, turbidity: Math.max(0.4, 7 - off * 12 + swirl * 1.4), ph: 8.1 + swirl * 0.08 };
}
const within = (value: number, [low, high]: number[], slack: number) => (value < low ? Math.max(0, 1 - (low - value) / slack) : value > high ? Math.max(0, 1 - (value - high) / slack) : 1);

export function Seer() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [fish, setFish] = useState(1);
  const [buoy, setBuoy] = useState({ x: 0.42, y: 0.55 });
  const [tick, setTick] = useState(0);
  const score = (x: number, y: number, kind = FISH[fish]) => { const sea = water(x, y); return sea.land ? 0 : within(sea.temp, kind.temp, 2.5) * within(sea.depth, kind.depth, 40); };
  useEffect(() => { const timer = setInterval(() => setTick((n) => n + 1), 1200); return () => clearInterval(timer); }, []);
  useEffect(() => {
    const ctx = canvas.current!.getContext('2d')!;
    const w = canvas.current!.width; const h = canvas.current!.height; const cw = w / COLS; const ch = h / ROWS;
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const x = (c + 0.5) / COLS; const y = (r + 0.5) / ROWS; const sea = water(x, y); const s = score(x, y);
      ctx.fillStyle = sea.land ? ((r + c) % 2 ? '#d9c48b' : '#d3bd82') : s > 0.05 ? `hsl(${205 - s * 160} ${70 + s * 20}% ${34 + s * 20}%)` : `hsl(212 70% ${Math.max(18, 40 - sea.depth / 10)}%)`;
      ctx.fillRect(c * cw, r * ch, cw + 0.5, ch + 0.5);
    }
    ctx.strokeStyle = '#ffffff22'; ctx.beginPath(); for (let i = 1; i < 8; i++) { ctx.moveTo((i * w) / 8, 0); ctx.lineTo((i * w) / 8, h); ctx.moveTo(0, (i * h) / 8); ctx.lineTo(w, (i * h) / 8); } ctx.stroke();
    ctx.fillStyle = '#5a4715'; ctx.font = 'bold 12px Tahoma, sans-serif'; ctx.fillText('SHORE', 12, 22);
  }, [fish]);
  const sea = water(buoy.x, buoy.y);
  const jitter = (scale: number) => Math.sin(tick * 1.7 + scale * 9) * scale;
  const ranked = FISH.map((kind) => ({ kind, s: score(buoy.x, buoy.y, kind) })).sort((a, b) => b.s - a.s);
  const place = (clientX: number, clientY: number) => { const box = canvas.current!.getBoundingClientRect(); const x = (clientX - box.left) / box.width; const y = (clientY - box.top) / box.height; if (!water(x, y).land) setBuoy({ x: Math.min(0.98, x), y: Math.max(0.03, Math.min(0.97, y)) }); };
  const best = () => { let top = { x: 0.5, y: 0.5, s: -1 }; for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const x = (c + 0.5) / COLS; const y = (r + 0.5) / ROWS; const s = score(x, y); if (s > top.s) top = { x, y, s }; } setBuoy(top); };
  return <div className="demo">
    <Note>A simulation with made-up water. Click the sea to move the buoy.</Note>
    <div className="seer">
      <div className="seer-map">
        <canvas ref={canvas} width={552} height={360} onPointerDown={(event) => place(event.clientX, event.clientY)} aria-label="Sea map. Brighter areas suit the chosen fish." />
        <span className="buoy" style={{ left: `${buoy.x * 100}%`, top: `${buoy.y * 100}%` }}><i /><i /></span>
        <div className="seer-legend"><span>Poor</span><i /><span>Good spot</span></div>
      </div>
      <div className="seer-side">
        <label>Looking for<select value={fish} onChange={(event) => setFish(Number(event.target.value))}>{FISH.map((kind, i) => <option key={kind.name} value={i}>{kind.name}</option>)}</select></label>
        <button className="btn" onClick={best}>Find best spot</button>
        <dl className="lcd"><dt>TEMP</dt><dd>{(sea.temp + jitter(0.06)).toFixed(1)} °C</dd><dt>DEPTH</dt><dd>{sea.depth.toFixed(0)} m</dd><dt>TURBIDITY</dt><dd>{(sea.turbidity + jitter(0.1)).toFixed(1)} NTU</dd><dt>pH</dt><dd>{(sea.ph + jitter(0.01)).toFixed(2)}</dd></dl>
        <ul className="seer-rank">{ranked.map(({ kind, s }) => <li key={kind.name}><span>{kind.name}</span><progress max={1} value={s} /><b>{Math.round(s * 100)}%</b></li>)}</ul>
      </div>
    </div>
    <Group label="How the real system is wired"><ol className="flow">{[['camera', 'Sensors + GPS', 'temperature, pH, TDS, waves'], ['chip', 'ESP32', 'central controller'], ['web', 'Node.js', 'receives readings'], ['database', 'SQL', 'stores and compares'], ['seer', 'React app', 'shows the map']].map(([icon, name, what]) => <li key={name}><Icon name={icon === 'camera' ? 'network' : icon} size={32} /><b>{name}</b><small>{what}</small></li>)}</ol></Group>
  </div>;
}

// --------------------------------------------------------------------- GHARSA
const PLANTS = [
  { name: 'Snake plant', temp: [15, 32], hum: [30, 50], tip: 'Forgives you for forgetting it.', hue: 100 },
  { name: 'Aloe vera', temp: [13, 27], hum: [30, 50], tip: 'Bright light, very little water.', hue: 140 },
  { name: 'Monstera', temp: [18, 30], hum: [60, 80], tip: 'Mist it in dry Amman summers.', hue: 125 },
  { name: 'Peace lily', temp: [18, 27], hum: [50, 70], tip: 'Droops dramatically when thirsty.', hue: 110 },
  { name: 'Mint', temp: [13, 25], hum: [45, 70], tip: 'Give it its own pot, and make tea.', hue: 90 },
  { name: 'Boston fern', temp: [16, 24], hum: [65, 85], tip: 'Keep it in the bathroom.', hue: 80 },
  { name: 'Pothos', temp: [16, 30], hum: [40, 70], tip: 'Grows whether you help or not.', hue: 95 },
  { name: 'Jasmine', temp: [15, 26], hum: [40, 65], tip: 'The smell of a Jordanian evening.', hue: 70 },
];
export function Gharsa() {
  const [temp, setTemp] = useState(23);
  const [hum, setHum] = useState(45);
  const rows = PLANTS.map((plant) => ({ plant, fit: Math.round(within(temp, plant.temp, 10) * within(hum, plant.hum, 35) * 100) })).sort((a, b) => b.fit - a.fit);
  return <div className="demo">
    <Note>A small model of GHARSA's main idea: match the plant to the room. Ranges are typical care values.</Note>
    <Group label="Your room"><div className="sliders"><label>Temperature <input type="range" min={5} max={40} value={temp} onChange={(event) => setTemp(Number(event.target.value))} /><b>{temp} °C</b></label><label>Humidity <input type="range" min={10} max={95} value={hum} onChange={(event) => setHum(Number(event.target.value))} /><b>{hum}%</b></label><div className="row">{[['Amman, August', 32, 30], ['Living room', 22, 45], ['Bathroom', 23, 75], ['Aqaba balcony', 38, 40]].map(([label, t, h]) => <button key={label} className="btn" onClick={() => { setTemp(Number(t)); setHum(Number(h)); }}>{label}</button>)}</div></div></Group>
    <ul className="plants">{rows.map(({ plant, fit }) => <li key={plant.name} className={fit >= 95 ? 'good' : fit < 40 ? 'bad' : ''}><span className="plant-pic" style={{ filter: `hue-rotate(${plant.hue - 110}deg)` }}><Icon name="gharsa" size={42} /></span><div><b>{plant.name}</b><small>{plant.temp.join('–')} °C, {plant.hum.join('–')}% humidity</small><small>{plant.tip}</small></div><strong>{fit >= 95 ? 'Perfect' : fit >= 70 ? 'Good' : fit >= 40 ? 'Risky' : 'No'}<small>{fit}%</small></strong></li>)}</ul>
  </div>;
}

// ------------------------------------------------------------------ OS kernel
const STAGES = [
  ['Firmware', '0xFFFF0', 'POST complete, looking for a boot sector', 'The CPU wakes up at a fixed address and runs the firmware. It checks the hardware, then loads the first sector of the disk.'],
  ['Boot sector', '0x07C00', 'Signature 0x55AA found, jumping', 'Exactly 512 bytes of Assembly. Just enough room to load something bigger, and not one byte more.'],
  ['Protected mode', '0x07E00', 'GDT loaded, CR0.PE = 1', 'The processor starts in 16-bit mode, as if it were still 1978. A descriptor table and one flag bring it to 32 bits.'],
  ['C entry point', '0x10000', 'Stack ready, calling kernel_main()', 'C needs a stack before it can call a function. Assembly sets one up, then hands over.'],
  ['Screen output', '0xB8000', 'VGA text buffer mapped, 80x25', 'There is no printf here. Text appears by writing characters straight into video memory.'],
  ['Interrupts', '0x00000', 'IDT loaded, keyboard on IRQ1', 'A table tells the CPU which function to call when a key is pressed or something divides by zero.'],
] as const;
export function Kernel() {
  const [stage, setStage] = useState(0);
  const [running, setRunning] = useState(true);
  useEffect(() => { if (!running) return; const timer = setTimeout(() => (stage < STAGES.length ? setStage(stage + 1) : setRunning(false)), 650); return () => clearTimeout(timer); }, [stage, running]);
  const [picked, setPicked] = useState(0);
  return <div className="demo">
    <Note>The road every small x86 kernel has to take. Click a stage to see what happens there.</Note>
    <div className="kernel">
      <pre className="vga" aria-live="polite">{'SYSTEM DIAGNOSTIC UTILITY                             [ F5 = RUN AGAIN ]\n' + '─'.repeat(72) + '\n'}{STAGES.slice(0, stage).map(([name, address, log]) => `${address.padEnd(9)} ${name.toUpperCase().padEnd(16)} ${log.padEnd(40)}[OK]\n`).join('')}{stage >= STAGES.length ? '\nKernel is alive. Now the hard part starts.\n> _' : '_'}</pre>
      <div className="memmap">{STAGES.map(([name, address], i) => <button key={name} className={`${i < stage ? 'done' : ''} ${i === picked ? 'on' : ''}`} onClick={() => setPicked(i)}><code>{address}</code>{name}</button>)}</div>
      <Group label={STAGES[picked][0]}><p>{STAGES[picked][3]}</p></Group>
      <div className="row"><button className="btn" onClick={() => { setStage(0); setRunning(true); }}>Run again</button><button className="btn" onClick={() => void msgbox({ title: 'Triple fault', icon: 'error', text: 'Skipping a stage causes a fault, inside a fault, inside a fault.\n\nThe CPU gives up and restarts. Every kernel developer knows this screen: there is no screen.' })}>Skip a stage</button></div>
    </div>
  </div>;
}

// ------------------------------------------------------------------------ LFS
const PACKAGES = ['Binutils (pass 1)', 'GCC (pass 1)', 'Linux API headers', 'Glibc', 'Libstdc++', 'M4', 'Ncurses', 'Bash', 'Coreutils', 'Diffutils', 'Findutils', 'Gawk', 'Grep', 'Gzip', 'Make', 'Tar', 'Xz', 'Binutils (pass 2)', 'GCC (pass 2)', 'chroot: Perl', 'chroot: Python', 'chroot: Util-linux', 'Final Glibc', 'Final GCC', 'Linux kernel', 'GRUB'];
export function Lfs() {
  const [log, setLog] = useState<string[]>([]);
  const [at, setAt] = useState(0);
  const [on, setOn] = useState(true);
  const screen = useRef<HTMLPreElement>(null);
  useEffect(() => {
    if (!on || at >= PACKAGES.length * 4) return;
    const name = PACKAGES[Math.floor(at / 4)];
    const slug = name.replace(/chroot: |Final | \(.*\)/g, '').toLowerCase().replaceAll(' ', '-');
    const line = [`lfs:/mnt/lfs/sources$ tar -xf ${slug}.tar.xz && cd ${slug}`, `  ./configure --prefix=/usr --host=$LFS_TGT   ... ok`, `  CC  main.o  util.o  lib.o  [make -j$(nproc)]`, `  make install   ... ${name} done`][at % 4];
    const timer = setTimeout(() => { setLog((lines) => [...lines, line].slice(-120)); setAt(at + 1); }, 170);
    return () => clearTimeout(timer);
  }, [at, on]);
  useEffect(() => { screen.current?.scrollTo(0, screen.current.scrollHeight); }, [log]);
  const done = Math.floor(at / 4);
  return <div className="demo lfs">
    <Note>The order in which a Linux From Scratch system is built, replayed very fast. The real thing takes days.</Note>
    <pre ref={screen} className="tty">{log.join('\n')}{done >= PACKAGES.length ? '\n\nWelcome to a Linux you built yourself.\nlfs login: samen_' : '\n█'}</pre>
    <div className="lfs-bar"><progress max={PACKAGES.length} value={done} /><span>{done} of {PACKAGES.length} packages</span><button className="btn" onClick={() => setOn(!on)}>{on ? 'Pause' : 'Continue'}</button><button className="btn" onClick={() => { setLog([]); setAt(0); setOn(true); }}>make clean</button></div>
    <ul className="chips packages">{PACKAGES.map((name, i) => <li key={name} className={i < done ? 'done' : i === done ? 'now' : ''}>{name}</li>)}</ul>
  </div>;
}

// -------------------------------------------------------------------- Mentora
type Course = { id: number; title: string; mentor: string; seats: number };
export function Mentora() {
  const [rows, setRows] = useState<Course[]>([{ id: 1, title: 'Data Structures', mentor: 'Rana', seats: 12 }, { id: 2, title: 'Intro to SQL', mentor: 'Yousef', seats: 20 }, { id: 3, title: 'Linux Basics', mentor: 'Lina', seats: 8 }]);
  const [log, setLog] = useState<string[]>(['SELECT * FROM courses;']);
  const [editing, setEditing] = useState<Course | null>(null);
  const [query, setQuery] = useState('');
  const next = useMemo(() => Math.max(0, ...rows.map((row) => row.id)) + 1, [rows]);
  const quote = (value: string) => `'${value.replaceAll("'", "''")}'`;
  const run = (sql: string) => setLog((lines) => [sql, ...lines].slice(0, 30));
  const save = (event: FormEvent) => {
    event.preventDefault();
    if (!editing?.title.trim()) return;
    if (editing.id) { setRows(rows.map((row) => (row.id === editing.id ? editing : row))); run(`UPDATE courses SET title = ${quote(editing.title)}, mentor = ${quote(editing.mentor)}, seats = ${editing.seats} WHERE id = ${editing.id};`); }
    else { setRows([...rows, { ...editing, id: next }]); run(`INSERT INTO courses (title, mentor, seats) VALUES (${quote(editing.title)}, ${quote(editing.mentor)}, ${editing.seats});`); }
    setEditing(null);
  };
  return <div className="demo">
    <Note>A working CRUD table with sample rows. Change something and read the SQL it would send.</Note>
    <div className="row"><button className="btn" onClick={() => setEditing({ id: 0, title: '', mentor: '', seats: 10 })}>New course</button><label className="grow">Search <input value={query} onChange={(event) => setQuery(event.target.value)} onBlur={() => query && run(`SELECT * FROM courses WHERE title LIKE ${quote(`%${query}%`)};`)} /></label></div>
    {editing && <form className="crud-form" onSubmit={save}><label>Title <input required autoFocus maxLength={60} value={editing.title} onChange={(event) => setEditing({ ...editing, title: event.target.value })} /></label><label>Mentor <input required maxLength={40} value={editing.mentor} onChange={(event) => setEditing({ ...editing, mentor: event.target.value })} /></label><label>Seats <input type="number" min={1} max={500} value={editing.seats} onChange={(event) => setEditing({ ...editing, seats: Number(event.target.value) })} /></label><button className="btn default">Save</button><button type="button" className="btn" onClick={() => setEditing(null)}>Cancel</button></form>}
    <div className="sunken table-wrap"><table><thead><tr><th>id</th><th>title</th><th>mentor</th><th>seats</th><th><span className="sr">Actions</span></th></tr></thead><tbody>{rows.filter((row) => row.title.toLowerCase().includes(query.toLowerCase())).map((row) => <tr key={row.id}><td>{row.id}</td><td>{row.title}</td><td>{row.mentor}</td><td>{row.seats}</td><td><button className="link" onClick={() => setEditing(row)}>Edit</button> <button className="link" onClick={() => { setRows(rows.filter((item) => item !== row)); run(`DELETE FROM courses WHERE id = ${row.id};`); }}>Delete</button></td></tr>)}</tbody></table></div>
    <Group label="Query log"><pre className="sql">{log.join('\n')}</pre></Group>
  </div>;
}
