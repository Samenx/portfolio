import { useEffect, useRef } from 'react';
import { settings, type Saver } from '@/os/settings';
import { system } from '@/os/system';

type Draw = (ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => void;

const savers: Record<Exclude<Saver, 'none'>, () => Draw> = {
  stars: () => {
    const stars = Array.from({ length: 260 }, () => ({ x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, z: Math.random() }));
    return (ctx, w, h) => {
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff';
      for (const s of stars) {
        s.z -= 0.004; if (s.z <= 0.02) Object.assign(s, { x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, z: 1 });
        const r = (1 - s.z) * 2.6; ctx.globalAlpha = 1 - s.z; ctx.fillRect(w / 2 + (s.x / s.z) * w * 0.4, h / 2 + (s.y / s.z) * h * 0.4, r, r);
      }
      ctx.globalAlpha = 1;
    };
  },
  mystify: () => {
    const shapes = [0, 1].map(() => Array.from({ length: 4 }, () => ({ x: Math.random(), y: Math.random(), dx: (Math.random() - 0.5) * 0.012, dy: (Math.random() - 0.5) * 0.012 })));
    const trails: { x: number; y: number }[][][] = [[], []];
    return (ctx, w, h, t) => {
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
      shapes.forEach((shape, n) => {
        for (const p of shape) { p.x += p.dx; p.y += p.dy; if (p.x < 0 || p.x > 1) p.dx *= -1; if (p.y < 0 || p.y > 1) p.dy *= -1; }
        trails[n].push(shape.map(({ x, y }) => ({ x, y }))); if (trails[n].length > 40) trails[n].shift();
        trails[n].forEach((points, i) => { if (i % 5) return; ctx.globalAlpha = (i + 5) / 45; ctx.strokeStyle = `hsl(${(t / 40 + n * 150) % 360} 90% 60%)`; ctx.lineWidth = 1.5; ctx.beginPath(); points.forEach((p) => ctx.lineTo(p.x * w, p.y * h)); ctx.closePath(); ctx.stroke(); });
      });
      ctx.globalAlpha = 1;
    };
  },
  logo: () => {
    let x = 60, y = 60, dx = 2, dy = 1.6, hue = 210;
    return (ctx, w, h) => {
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
      const size = Math.min(54, w / 9); ctx.font = `bold italic ${size}px "Trebuchet MS", sans-serif`; const tw = ctx.measureText('SAMEN-PC').width;
      x += dx; y += dy; if (x < 0 || x + tw > w) { dx *= -1; hue += 67; } if (y < size || y > h - 10) { dy *= -1; hue += 67; }
      ctx.fillStyle = `hsl(${hue % 360} 85% 62%)`; ctx.fillText('SAMEN-PC', x, y);
    };
  },
  matrix: () => {
    const drops: number[] = [];
    return (ctx, w, h) => {
      ctx.fillStyle = 'rgba(0,0,0,.07)'; ctx.fillRect(0, 0, w, h); ctx.font = '15px monospace';
      for (let i = 0; i < w / 16; i++) {
        drops[i] ??= Math.random() * -60; ctx.fillStyle = Math.random() > 0.96 ? '#dfffe6' : '#18c24a';
        ctx.fillText(String.fromCharCode(0x30a0 + Math.random() * 96), i * 16, drops[i] * 16);
        drops[i] += 0.45; if (drops[i] * 16 > h && Math.random() > 0.97) drops[i] = 0;
      }
    };
  },
};

export function SaverCanvas({ saver, className }: { saver: Saver; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext('2d')!;
    canvas.width = canvas.offsetWidth; canvas.height = canvas.offsetHeight;
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (saver === 'none') return;
    const draw = savers[saver]();
    let frame = 0;
    const loop = (t: number) => { draw(ctx, canvas.width, canvas.height, t); frame = requestAnimationFrame(loop); };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [saver]);
  return <canvas ref={ref} className={className} />;
}

export function Screensaver() {
  const on = system.use((state) => state.saver);
  const { saver, saverMinutes } = settings.use((state) => state);
  useEffect(() => {
    if (on) {
      const since = Date.now();
      const stop = () => { if (Date.now() - since > 500) system.set({ saver: false }); };
      const events = ['pointermove', 'pointerdown', 'keydown'];
      events.forEach((name) => window.addEventListener(name, stop));
      return () => events.forEach((name) => window.removeEventListener(name, stop));
    }
    if (saver === 'none') return;
    let timer = 0;
    const arm = () => { clearTimeout(timer); timer = window.setTimeout(() => system.set({ saver: true }), saverMinutes * 60_000); };
    const events = ['pointermove', 'pointerdown', 'keydown', 'wheel'];
    events.forEach((name) => window.addEventListener(name, arm, { passive: true }));
    arm();
    return () => { clearTimeout(timer); events.forEach((name) => window.removeEventListener(name, arm)); };
  }, [on, saver, saverMinutes]);
  return on ? <SaverCanvas saver={saver === 'none' ? 'stars' : saver} className="saver" /> : null;
}
