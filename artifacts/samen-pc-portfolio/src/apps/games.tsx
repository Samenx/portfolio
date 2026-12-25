import { useEffect, useRef, useState } from 'react';
import { api } from '@/os/api';
import { discover, memory } from '@/os/settings';
import { sound } from '@/os/sound';
import { ask, closeWindow, msgbox, rememberName } from '@/os/system';
import { MenuBar, type MenuItem } from '@/ui/controls';
import { Icon } from '@/ui/icons';
import type { AppProps } from '.';

type Score = { name: string; score: number };

/** Offers to save a score. Returns quietly when there is no server. */
async function submitScore(game: string, score: number, unit: string) {
  const name = await ask('High score', `${score} ${unit}. Enter your name for the worldwide table:`, memory.get().name || 'Anonymous', 24);
  if (!name?.trim()) return;
  rememberName(name);
  try {
    await api(`/scores/${game}`, { method: 'POST', body: { name, score } });
    await showScores(game, unit);
  } catch (error) { void msgbox({ title: 'High scores', icon: 'warning', text: `Your score could not be saved online.\n\n${(error as Error).message}` }); }
}
async function showScores(game: string, unit: string) {
  try {
    const { scores } = await api<{ scores: Score[] }>(`/scores/${game}`);
    await msgbox({ title: 'High scores', icon: 'achievements', silent: true, text: scores.length ? scores.map((item, i) => `${i + 1}.  ${item.name}:  ${item.score} ${unit}`).join('\n') : 'Nobody is on the board yet.' });
  } catch (error) { void msgbox({ title: 'High scores', icon: 'warning', text: (error as Error).message }); }
}

// ---------------------------------------------------------------- Minesweeper
const LEVELS = { beginner: { label: 'Beginner', w: 9, h: 9, mines: 10 }, intermediate: { label: 'Intermediate', w: 16, h: 16, mines: 40 }, expert: { label: 'Expert', w: 30, h: 16, mines: 99 } };
type Level = keyof typeof LEVELS;
type Cell = { mine: boolean; near: number; open: boolean; flag: boolean };

const Lcd = ({ value }: { value: number }) => <span className="lcd7" aria-hidden="true">{(value < 0 ? `-${String(-value).padStart(2, '0')}` : String(Math.min(999, value)).padStart(3, '0'))}</span>;

export function Minesweeper({ id }: AppProps) {
  const [level, setLevel] = useState<Level>('beginner');
  const { w, h, mines } = LEVELS[level];
  const blank = (count: number): Cell[] => Array.from({ length: count }, () => ({ mine: false, near: 0, open: false, flag: false }));
  const [cells, setCells] = useState<Cell[]>(() => blank(81));
  const [state, setState] = useState<'ready' | 'on' | 'won' | 'lost'>('ready');
  const [seconds, setSeconds] = useState(0);
  const [boom, setBoom] = useState(-1);
  const [pressing, setPressing] = useState(false);
  const started = useRef(0);
  const held = useRef({ timer: 0, fired: false });
  const around = (i: number) => { const x = i % w; const y = Math.floor(i / w); const out: number[] = []; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && x + dx >= 0 && x + dx < w && y + dy >= 0 && y + dy < h) out.push(i + dy * w + dx); return out; };
  const reset = (next: Level = level) => { setLevel(next); setCells(blank(LEVELS[next].w * LEVELS[next].h)); setState('ready'); setSeconds(0); setBoom(-1); };
  useEffect(() => { if (state !== 'on') return; const timer = setInterval(() => setSeconds(Math.floor((Date.now() - started.current) / 1000)), 250); return () => clearInterval(timer); }, [state]);

  const reveal = (targets: number[], board: Cell[]) => {
    const next = board.map((cell) => ({ ...cell }));
    const queue = targets.filter((i) => !next[i].open && !next[i].flag);
    const hit = queue.find((i) => next[i].mine);
    if (hit !== undefined) { setBoom(hit); setState('lost'); sound.boom(); setCells(next.map((cell) => ({ ...cell, open: cell.open || (cell.mine && !cell.flag) }))); return; }
    while (queue.length) { const i = queue.pop()!; if (next[i].open || next[i].flag) continue; next[i].open = true; if (!next[i].near) queue.push(...around(i).filter((n) => !next[n].open)); }
    if (next.every((cell) => cell.open || cell.mine)) {
      const time = Math.max(1, Math.ceil((Date.now() - started.current) / 1000));
      setSeconds(time); setState('won'); sound.win(); discover('mines');
      setCells(next.map((cell) => ({ ...cell, flag: cell.mine })));
      void submitScore(`mines-${level}`, Math.min(999, time), 'seconds');
      return;
    }
    setCells(next);
  };
  const dig = (i: number) => {
    if (state === 'won' || state === 'lost') return;
    if (state === 'ready') {
      // The first click is always safe, and always opens an area.
      const safe = new Set([i, ...around(i)]);
      const spots = cells.map((_, n) => n).filter((n) => !safe.has(n));
      for (let n = spots.length - 1; n > 0; n--) { const j = Math.floor(Math.random() * (n + 1)); [spots[n], spots[j]] = [spots[j], spots[n]]; }
      const bombs = new Set(spots.slice(0, mines));
      const board = cells.map((cell, n) => ({ ...cell, mine: bombs.has(n), near: around(n).filter((m) => bombs.has(m)).length }));
      started.current = Date.now(); setState('on'); reveal([i], board); return;
    }
    const cell = cells[i];
    if (cell.open) { if (cell.near && around(i).filter((n) => cells[n].flag).length === cell.near) reveal(around(i), cells); return; }
    reveal([i], cells);
  };
  const flag = (i: number) => { if (state === 'won' || state === 'lost' || cells[i].open) return; sound.click(); setCells(cells.map((cell, n) => (n === i ? { ...cell, flag: !cell.flag } : cell))); };
  const left = mines - cells.filter((cell) => cell.flag).length;
  const move = (event: React.KeyboardEvent, i: number) => {
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: w, ArrowUp: -w }[event.key];
    if (step) { (event.currentTarget.parentElement!.children[i + step] as HTMLElement | undefined)?.focus(); event.preventDefault(); event.stopPropagation(); }
    if (event.key === 'f') flag(i);
  };
  return <div className="mines">
    <MenuBar menus={{ Game: [{ label: 'New', hint: 'F2', run: () => reset() }, '-', ...(Object.keys(LEVELS) as Level[]).map((key): MenuItem => ({ label: LEVELS[key].label, checked: key === level, run: () => reset(key) })), '-', { label: 'Best Times…', run: () => void showScores(`mines-${level}`, 'seconds') }, '-', { label: 'Exit', run: () => closeWindow(id) }], Help: [{ label: 'How to play', run: () => void msgbox({ title: 'Minesweeper', icon: 'mines', silent: true, text: 'Click a square to open it. The number says how many mines touch it.\n\nRight-click, press F or hold your finger down to plant a flag. Click an open number to open its neighbours once its flags are placed.' }) }] }} />
    <div className="mines-box">
      <div className="mines-top"><Lcd value={left} /><button aria-label="New game" onClick={() => reset()}><Icon name={state === 'won' ? 'face-won' : state === 'lost' ? 'face-lost' : pressing ? 'face-press' : 'face-ready'} size={20} /></button><Lcd value={seconds} /></div>
      <div className="mines-scroll"><div className="mines-grid" role="grid" aria-label="Minefield" style={{ gridTemplateColumns: `repeat(${w}, max-content)` }} onContextMenu={(event) => { event.preventDefault(); event.stopPropagation(); }} onPointerDown={() => setPressing(true)} onPointerUp={() => setPressing(false)} onPointerLeave={() => setPressing(false)}>
        {cells.map((cell, i) => <button key={i} tabIndex={i ? -1 : 0} className={`${cell.open ? 'open' : ''} n${cell.near} ${i === boom ? 'boom' : ''}`} aria-label={`Row ${Math.floor(i / w) + 1}, column ${(i % w) + 1}: ${cell.open ? (cell.mine ? 'mine' : cell.near || 'empty') : cell.flag ? 'flag' : 'closed'}`}
          onPointerDown={(event) => { held.current.fired = false; if (event.pointerType !== 'mouse') held.current.timer = window.setTimeout(() => { held.current.fired = true; flag(i); navigator.vibrate?.(30); }, 380); }} onPointerUp={() => clearTimeout(held.current.timer)} onPointerCancel={() => clearTimeout(held.current.timer)}
          onClick={() => { if (!held.current.fired) dig(i); }} onContextMenu={(event) => { event.preventDefault(); if (!held.current.fired) { clearTimeout(held.current.timer); held.current.fired = matchMedia('(hover: none)').matches; flag(i); } }} onKeyDown={(event) => move(event, i)}>
          {cell.open ? (cell.mine ? <Icon name="cell-mine" size={14} /> : cell.near || '') : cell.flag ? (state === 'lost' && !cell.mine ? <b className="wrong">X</b> : <Icon name="cell-flag" size={14} />) : ''}
        </button>)}
      </div></div>
    </div>
  </div>;
}

// ---------------------------------------------------------------------- Snake
const SIZE = 20;
export function Snake({ id }: AppProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [state, setState] = useState<'ready' | 'on' | 'paused' | 'over'>('ready');
  const best = memory.use((value) => value.best.snake ?? 0);
  const game = useRef({ body: [[6, 10], [5, 10], [4, 10]], dir: [1, 0], turns: [] as number[][], food: [14, 10], score: 0 });
  const draw = () => {
    const ctx = canvas.current?.getContext('2d'); if (!ctx) return;
    const { body, food } = game.current;
    ctx.fillStyle = '#9bbc0f'; ctx.fillRect(0, 0, 300, 300); ctx.fillStyle = '#8bac0f'; for (let i = 0; i < SIZE; i += 2) ctx.fillRect(i * 15, 0, 15, 300);
    ctx.fillStyle = '#0f380f'; body.forEach(([x, y]) => ctx.fillRect(x * 15 + 1, y * 15 + 1, 13, 13));
    ctx.fillStyle = '#306230'; ctx.fillRect(food[0] * 15 + 3, food[1] * 15 + 3, 9, 9);
    ctx.fillStyle = '#9bbc0f'; ctx.fillRect(body[0][0] * 15 + 9, body[0][1] * 15 + 4, 3, 3);
  };
  const start = () => { game.current = { body: [[6, 10], [5, 10], [4, 10]], dir: [1, 0], turns: [], food: [14, 10], score: 0 }; setScore(0); setState('on'); };
  const turn = (x: number, y: number) => { const { turns, dir } = game.current; const last = turns.at(-1) ?? dir; if (turns.length < 3 && last[0] !== -x && last[1] !== -y) turns.push([x, y]); if (state === 'ready' || state === 'over') start(); else if (state === 'paused') setState('on'); };
  useEffect(draw, []);
  useEffect(() => {
    if (state !== 'on') return;
    let timer = 0;
    const step = () => {
      const g = game.current;
      g.dir = g.turns.shift() ?? g.dir;
      const head = [g.body[0][0] + g.dir[0], g.body[0][1] + g.dir[1]];
      const ate = head[0] === g.food[0] && head[1] === g.food[1];
      const solid = ate ? g.body : g.body.slice(0, -1);
      if (head.some((n) => n < 0 || n >= SIZE) || solid.some(([x, y]) => x === head[0] && y === head[1])) {
        setState('over'); sound.error();
        if (g.score > (memory.get().best.snake ?? 0)) memory.set(({ best: all }) => ({ best: { ...all, snake: g.score } }));
        if (g.score >= 5) void submitScore('snake', g.score, 'points');
        return;
      }
      g.body = [head, ...solid];
      if (ate) { g.score++; setScore(g.score); sound.eat(); const free: number[][] = []; for (let x = 0; x < SIZE; x++) for (let y = 0; y < SIZE; y++) if (!g.body.some(([a, b]) => a === x && b === y)) free.push([x, y]); g.food = free[Math.floor(Math.random() * free.length)] ?? [0, 0]; }
      draw();
      timer = window.setTimeout(step, Math.max(60, 150 - g.score * 3));
    };
    timer = window.setTimeout(step, 150);
    return () => clearTimeout(timer);
  }, [state]);
  const keys = (event: React.KeyboardEvent) => {
    const dirs: Record<string, [number, number]> = { ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1], ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0] };
    if (dirs[event.key]) { turn(...dirs[event.key]); event.preventDefault(); }
    if (event.key === ' ' || event.key === 'p') { if (state === 'on') setState('paused'); else if (state === 'paused') setState('on'); else start(); event.preventDefault(); }
  };
  const swipe = useRef<[number, number]>([0, 0]);
  return <div className="snake" onKeyDown={keys} tabIndex={0} data-autofocus onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget) && state === 'on') setState('paused'); }}>
    <MenuBar menus={{ Game: [{ label: 'New', run: start }, { label: 'High Scores…', run: () => void showScores('snake', 'points') }, '-', { label: 'Exit', run: () => closeWindow(id) }], Help: [{ label: 'How to play', run: () => void msgbox({ title: 'Snake', icon: 'snake', silent: true, text: 'Arrow keys, WASD or swipe to turn. Space pauses.\n\nThe snake eats compiler warnings. It is the only thing that does.' }) }] }} />
    <div className="snake-top"><span>Score <b>{score}</b></span><span>Best <b>{Math.max(best, score)}</b></span></div>
    <div className="snake-field" onPointerDown={(event) => { swipe.current = [event.clientX, event.clientY]; }} onPointerUp={(event) => { const dx = event.clientX - swipe.current[0]; const dy = event.clientY - swipe.current[1]; if (Math.abs(dx) + Math.abs(dy) < 20) { if (state !== 'on') { if (state === 'paused') setState('on'); else start(); } } else if (Math.abs(dx) > Math.abs(dy)) turn(Math.sign(dx), 0); else turn(0, Math.sign(dy)); }}>
      <canvas ref={canvas} width={300} height={300} aria-label="Snake playing field" />
      {state !== 'on' && <p>{state === 'over' ? `Segmentation fault. ${score} eaten.` : state === 'paused' ? 'Paused' : 'Snake'}<small>{state === 'paused' ? 'Press space or tap' : 'Press an arrow key or tap to play'}</small></p>}
    </div>
  </div>;
}
