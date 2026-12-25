import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { api } from '@/os/api';
import { openFolder } from '@/os/files';
import { memory } from '@/os/settings';
import { sound } from '@/os/sound';
import { ask, closeWindow, msgbox, rememberName, updateWindow } from '@/os/system';
import { MenuBar } from '@/ui/controls';
import { Glyph } from '@/ui/icons';
import type { AppProps } from '.';

const COLORS = ['#000000', '#808080', '#800000', '#808000', '#008000', '#008080', '#000080', '#800080', '#808040', '#004040', '#0080ff', '#004080', '#8000ff', '#804000', '#ffffff', '#c0c0c0', '#ff0000', '#ffff00', '#00ff00', '#00ffff', '#0000ff', '#ff00ff', '#ffff80', '#00ff80', '#80ffff', '#8080ff', '#ff0080', '#ff8040'];
const TOOLS = { pencil: 'Pencil', brush: 'Brush', spray: 'Airbrush', eraser: 'Eraser', fill: 'Fill With Color', line: 'Line', rect: 'Rectangle', oval: 'Ellipse', text: 'Text', pick: 'Pick Color' } as const;
type Tool = keyof typeof TOOLS;
const W = 560;
const H = 380;

export function Paint({ id }: AppProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [tool, setTool] = useState<Tool>('brush');
  const [size, setSize] = useState(4);
  const [color, setColor] = useState('#000000');
  const [back, setBack] = useState('#ffffff');
  const [at, setAt] = useState<[number, number] | null>(null);
  const undo = useRef<ImageData[]>([]);
  const redo = useRef<ImageData[]>([]);
  const [, touch] = useState(0);
  const ctx = () => canvas.current!.getContext('2d', { willReadFrequently: true })!;
  const clear = () => { const c = ctx(); c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); };
  useEffect(clear, []);
  const snapshot = () => { undo.current = [...undo.current.slice(-24), ctx().getImageData(0, 0, W, H)]; redo.current = []; touch((n) => n + 1); };
  const step = (from: typeof undo, to: typeof undo) => { const image = from.current.pop(); if (!image) return; to.current.push(ctx().getImageData(0, 0, W, H)); ctx().putImageData(image, 0, 0); touch((n) => n + 1); };

  const flood = (x: number, y: number, hex: string) => {
    const c = ctx(); const image = c.getImageData(0, 0, W, H); const data = new Uint32Array(image.data.buffer);
    const n = Number.parseInt(hex.slice(1), 16); const paint = (0xff000000 | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0;
    const target = data[y * W + x]; if (target === paint) return;
    const stack = [y * W + x];
    while (stack.length) { const i = stack.pop()!; if (data[i] !== target) continue; data[i] = paint; const px = i % W; if (px) stack.push(i - 1); if (px < W - 1) stack.push(i + 1); if (i >= W) stack.push(i - W); if (i < W * (H - 1)) stack.push(i + W); }
    c.putImageData(image, 0, 0);
  };
  const point = (event: { clientX: number; clientY: number }): [number, number] => { const box = canvas.current!.getBoundingClientRect(); return [Math.max(0, Math.min(W - 1, Math.floor(((event.clientX - box.left) * W) / box.width))), Math.max(0, Math.min(H - 1, Math.floor(((event.clientY - box.top) * H) / box.height)))]; };
  const down = async (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (event.button > 2 || event.button === 1) return;
    const ink = event.button === 2 ? back : color;
    const [x0, y0] = point(event);
    const c = ctx();
    if (tool === 'pick') { const [r, g, b] = c.getImageData(x0, y0, 1, 1).data; const hex = `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`; (event.button === 2 ? setBack : setColor)(hex); return; }
    if (tool === 'text') { const text = await ask('Text', 'What should it say?', '', 60); if (text) { snapshot(); c.fillStyle = ink; c.font = `${12 + size * 3}px Tahoma, Verdana, sans-serif`; c.fillText(text, x0, y0); } return; }
    snapshot();
    if (tool === 'fill') { flood(x0, y0, ink); return; }
    const target = canvas.current!;
    target.setPointerCapture(event.pointerId);
    const base = c.getImageData(0, 0, W, H);
    let last: [number, number] = [x0, y0];
    let spray = 0;
    const stroke = (x: number, y: number) => {
      c.strokeStyle = c.fillStyle = tool === 'eraser' ? '#ffffff' : ink; c.lineCap = c.lineJoin = 'round'; c.lineWidth = tool === 'pencil' ? 1 : tool === 'eraser' ? size * 3 : size;
      if (tool === 'spray') { for (let i = 0; i < 14 + size; i++) { const a = Math.random() * 6.28; const r = Math.random() * size * 3; c.fillRect(x + Math.cos(a) * r, y + Math.sin(a) * r, 1, 1); } }
      else if (tool === 'line' || tool === 'rect' || tool === 'oval') { c.putImageData(base, 0, 0); c.beginPath(); if (tool === 'line') { c.moveTo(x0, y0); c.lineTo(x, y); } else if (tool === 'rect') c.rect(x0, y0, x - x0, y - y0); else c.ellipse((x0 + x) / 2, (y0 + y) / 2, Math.abs(x - x0) / 2, Math.abs(y - y0) / 2, 0, 0, 6.29); c.stroke(); }
      else { c.beginPath(); c.moveTo(...last); c.lineTo(x + 0.01, y); c.stroke(); }
      last = [x, y];
    };
    stroke(x0, y0);
    if (tool === 'spray') spray = window.setInterval(() => stroke(...last), 40);
    const move = (next: PointerEvent) => { for (const item of next.getCoalescedEvents?.() ?? [next]) stroke(...point(item)); };
    const up = () => { clearInterval(spray); target.removeEventListener('pointermove', move); target.removeEventListener('pointerup', up); target.removeEventListener('pointercancel', up); };
    target.addEventListener('pointermove', move); target.addEventListener('pointerup', up); target.addEventListener('pointercancel', up);
  };
  const save = () => { const link = document.createElement('a'); link.href = canvas.current!.toDataURL('image/png'); link.download = 'samen-pc-painting.png'; link.click(); };
  const submit = async () => {
    if (!undo.current.length) return void msgbox({ title: 'Paint', icon: 'info', text: 'The canvas is empty. Very modern, but please draw something first.' });
    const title = await ask('Submit to Gallery', 'What is this masterpiece called?', 'Untitled');
    if (!title?.trim()) return;
    const artist = await ask('Submit to Gallery', 'And the artist?', memory.get().name || 'Anonymous', 40);
    if (!artist?.trim()) return;
    try {
      await api('/drawings', { method: 'POST', body: { title, artist, png: canvas.current!.toDataURL('image/png') } });
      rememberName(artist); sound.win(); updateWindow(id, { title: `${title} - Paint` });
      if (await msgbox({ title: 'Submit to Gallery', icon: 'paint', silent: true, text: `“${title}” was sent to Ahmad.\n\nOnce it is approved, it will hang in My Pictures\\Visitor Paintings.`, buttons: ['See the gallery', 'Keep painting'] }) === 'See the gallery') openFolder('paintings');
    } catch (error) { if (await msgbox({ title: 'Paint', icon: 'error', text: `The gallery did not accept it: ${(error as Error).message}\n\nSave it to your own computer instead?`, buttons: ['Yes', 'No'] }) === 'Yes') save(); }
  };
  const keys = (event: React.KeyboardEvent) => { if (!event.ctrlKey) return; const key = event.key.toLowerCase(); if (key === 'z') step(undo, redo); else if (key === 'y') step(redo, undo); else return; event.preventDefault(); };
  return <div className="column paint" onKeyDown={keys}>
    <MenuBar menus={{ File: [{ label: 'New', run: () => { snapshot(); clear(); } }, { label: 'Submit to Gallery…', icon: 'paint', bold: true, run: () => void submit() }, { label: 'Save to my computer', run: save }, '-', { label: 'Exit', run: () => closeWindow(id) }], Edit: [{ label: 'Undo', hint: 'Ctrl+Z', disabled: !undo.current.length, run: () => step(undo, redo) }, { label: 'Repeat', hint: 'Ctrl+Y', disabled: !redo.current.length, run: () => step(redo, undo) }], Image: [{ label: 'Clear Image', run: () => { snapshot(); clear(); } }, { label: 'Invert Colors', run: () => { snapshot(); const image = ctx().getImageData(0, 0, W, H); for (let i = 0; i < image.data.length; i++) if (i % 4 !== 3) image.data[i] = 255 - image.data[i]; ctx().putImageData(image, 0, 0); } }], Help: [{ label: 'Visitor Paintings', icon: 'pictures', run: () => openFolder('paintings') }] }} />
    <div className="paint-main">
      <div className="paint-tools"><div role="radiogroup" aria-label="Tools">{(Object.keys(TOOLS) as Tool[]).map((key) => <button key={key} role="radio" aria-checked={tool === key} aria-label={TOOLS[key]} title={TOOLS[key]} onClick={() => setTool(key)}><Glyph name={key} size={16} /></button>)}</div><div className="paint-sizes" role="radiogroup" aria-label="Size">{[1, 2, 4, 8, 14].map((value) => <button key={value} role="radio" aria-checked={size === value} aria-label={`${value} pixels`} onClick={() => setSize(value)}><i style={{ height: Math.min(10, value) }} /></button>)}</div></div>
      <div className="paint-canvas"><canvas ref={canvas} width={W} height={H} onPointerDown={(event) => void down(event)} onPointerMove={(event) => setAt(point(event))} onPointerLeave={() => setAt(null)} onContextMenu={(event) => { event.preventDefault(); event.stopPropagation(); }} data-testid="paint-canvas" /></div>
    </div>
    <div className="paint-colors"><span className="paint-current"><i style={{ background: back }} /><i style={{ background: color }} /></span><div>{COLORS.map((value) => <button key={value} aria-label={`Colour ${value}`} style={{ background: value }} onClick={() => setColor(value)} onContextMenu={(event) => { event.preventDefault(); event.stopPropagation(); setBack(value); }} />)}</div><button className="btn" onClick={() => void submit()}>Submit to Gallery</button></div>
    <footer className="statusbar"><span>{TOOLS[tool]}</span><span className="status-r">{at ? `${at[0]}, ${at[1]}` : `${W} x ${H}`}</span></footer>
  </div>;
}
