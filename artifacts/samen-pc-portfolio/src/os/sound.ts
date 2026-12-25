// All sounds are synthesised, so there are no audio files to download.
import { settings } from './settings';

let context: AudioContext | undefined;
let master: GainNode | undefined;

export function audio() {
  if (!context) {
    context = new AudioContext();
    master = context.createGain();
    master.connect(context.destination);
    const sync = () => { const { muted, volume } = settings.get(); master!.gain.value = muted ? 0 : volume * 0.5; };
    sync();
    const set = settings.set;
    settings.set = (next) => { set(next); sync(); };
  }
  if (context.state === 'suspended') void context.resume();
  return { context, master: master! };
}

type Note = [frequency: number, start: number, length: number, gain?: number, type?: OscillatorType];

function play(notes: Note[]) {
  // Before the first click browsers refuse audio; stay silent instead of queueing.
  if (!navigator.userActivation?.hasBeenActive) return;
  try {
    const { context: ctx, master: out } = audio();
    for (const [frequency, start, length, gain = 0.25, type = 'sine'] of notes) {
      const at = ctx.currentTime + 0.02 + start;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = type;
      osc.frequency.value = frequency;
      env.gain.setValueAtTime(0, at);
      env.gain.linearRampToValueAtTime(gain, at + 0.012);
      env.gain.exponentialRampToValueAtTime(0.0001, at + length);
      osc.connect(env).connect(out);
      osc.start(at);
      osc.stop(at + length + 0.05);
    }
  } catch { /* audio is decoration */ }
}

const bell = (f: number, at: number, length: number, gain = 0.2): Note[] => [[f, at, length, gain], [f * 2, at, length * 0.6, gain * 0.35], [f * 3.01, at, length * 0.3, gain * 0.12]];

export const sound = {
  startup: () => play([...bell(392, 0, 1.6, 0.14), ...bell(587.3, 0.18, 1.6, 0.14), ...bell(880, 0.42, 1.8, 0.15), ...bell(739.9, 0.85, 2, 0.14), ...bell(587.3, 1.2, 2.6, 0.14), [146.8, 0, 3.6, 0.16, 'triangle'], [220, 0.4, 3.2, 0.09, 'triangle'], [293.7, 1.2, 2.8, 0.09, 'triangle']]),
  shutdown: () => play([...bell(880, 0, 1), ...bell(587.3, 0.28, 1.1), ...bell(440, 0.56, 1.3), ...bell(293.7, 0.9, 1.9), [146.8, 0.9, 2, 0.12, 'triangle']]),
  logon: () => play([...bell(523.3, 0, 0.7), ...bell(784, 0.13, 0.9)]),
  error: () => play([[220, 0, 0.5, 0.24, 'triangle'], [277.2, 0, 0.5, 0.16, 'triangle'], [329.6, 0, 0.45, 0.12, 'triangle'], [110, 0, 0.6, 0.24]]),
  ding: () => play(bell(830.6, 0, 0.7, 0.25)),
  balloon: () => play([...bell(1174.7, 0, 0.35, 0.13), ...bell(1568, 0.08, 0.45, 0.13)]),
  click: () => play([[1900, 0, 0.025, 0.08, 'square']]),
  minimize: () => play([[700, 0, 0.07, 0.08], [480, 0.05, 0.09, 0.08]]),
  restore: () => play([[480, 0, 0.07, 0.08], [700, 0.05, 0.09, 0.08]]),
  mail: () => play([...bell(988, 0, 0.35, 0.16), ...bell(1318.5, 0.12, 0.6, 0.16)]),
  trash: () => play([[180, 0, 0.09, 0.1, 'sawtooth'], [140, 0.07, 0.1, 0.1, 'sawtooth'], [230, 0.14, 0.07, 0.07, 'sawtooth']]),
  boom: () => play([[70, 0, 0.8, 0.5, 'sawtooth'], [47, 0, 1.1, 0.5, 'square'], [110, 0, 0.3, 0.3, 'square']]),
  win: () => play([[523.3, 0, 0.2], [659.3, 0.12, 0.2], [784, 0.24, 0.2], [1046.5, 0.36, 0.6]]),
  eat: () => play([[660, 0, 0.06, 0.12, 'square'], [990, 0.05, 0.07, 0.12, 'square']]),
  beep: () => play([[1000, 0, 0.12, 0.12, 'square']]),
};
