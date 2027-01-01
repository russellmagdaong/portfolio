/**
 * The street's sound, made in code (no files to load): rain outside and muffled indoors, the arcade's
 * hum and stray bleeps, his footsteps. Off until the visitor turns it on ([data-sound]), and kept
 * on from page to page. Browsers only let a page make sound after a click or a key, so on a new page it
 * starts again at the first one. Silent in the text version, the chooser and a hidden tab.
 */
import { gameOn } from './view';

const KEY = 'sound';
const LEVEL = 0.6;

let on = false;
let place: string | null = null;
let ctx: AudioContext | null = null;
let master: GainNode;
let noise: AudioBuffer;
let bleeps = 0;

/** Two seconds of white noise, looped for the rain and cut short for the steps. */
const makeNoise = (audio: AudioContext) => {
  const buffer = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
};

const gain = (audio: AudioContext, value: number) => {
  const node = audio.createGain();
  node.gain.value = value;
  return node;
};

const filter = (audio: AudioContext, type: BiquadFilterType, frequency: number) => {
  const node = audio.createBiquadFilter();
  node.type = type;
  node.frequency.value = frequency;
  return node;
};

const build = () => {
  const audio = new AudioContext();
  ctx = audio;
  master = gain(audio, LEVEL);
  master.connect(audio.destination);
  noise = makeNoise(audio);

  const outside = place === 'street';
  const rain = audio.createBufferSource();
  rain.buffer = noise;
  rain.loop = true;
  rain.connect(filter(audio, 'highpass', outside ? 500 : 120)).connect(filter(audio, 'lowpass', outside ? 5200 : 620)).connect(gain(audio, outside ? 0.07 : 0.05)).connect(master);
  rain.start();

  if (place === 'arcade') {
    const hum = filter(audio, 'lowpass', 220);
    hum.connect(gain(audio, 0.06)).connect(master);
    for (const frequency of [55, 110.6]) {
      const osc = audio.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = frequency;
      osc.connect(hum);
      osc.start();
    }
  }
};

/** A few notes from one of the cabinets, far across the room. */
const bleep = () => {
  if (!ctx || ctx.state !== 'running') return;
  const notes = [523, 659, 784, 988, 1047];
  const count = 2 + Math.floor(Math.random() * 3);
  for (let i = 0; i < count; i++) {
    const at = ctx.currentTime + i * 0.09;
    const osc = ctx.createOscillator();
    const level = gain(ctx, 0);
    osc.type = 'square';
    osc.frequency.value = notes[Math.floor(Math.random() * notes.length)];
    level.gain.setValueAtTime(0.014, at);
    level.gain.exponentialRampToValueAtTime(0.0001, at + 0.08);
    osc.connect(level).connect(master);
    osc.start(at);
    osc.stop(at + 0.09);
  }
};

/** Plays or pauses, to match the switch and what is on screen. */
const sync = () => {
  const play = on && gameOn() && !document.hidden;
  if (play && !ctx) build();
  if (play) void ctx?.resume();
  else void ctx?.suspend();
  clearInterval(bleeps);
  if (play && place === 'arcade') bleeps = window.setInterval(() => Math.random() < 0.5 && bleep(), 2400);
};

let lastTag = '';
let lastFrame = -1;
/** Each frame, from the room or the street: a step lands twice in every walk or run cycle. */
export function footsteps(tag: string, frame: number, frames: number) {
  if (tag === lastTag && frame === lastFrame) return;
  [lastTag, lastFrame] = [tag, frame];
  if (!ctx || ctx.state !== 'running' || (tag !== 'run' && tag !== 'walk')) return;
  if (frame !== 0 && frame !== Math.floor(frames / 2)) return;
  const step = ctx.createBufferSource();
  const level = gain(ctx, tag === 'run' ? 0.2 : 0.12);
  step.buffer = noise;
  level.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.07);
  step.connect(filter(ctx, 'lowpass', 480 + Math.random() * 240)).connect(level).connect(master);
  step.start(0, Math.random() * 1.8, 0.08);
}

export function initSound(here: string | null) {
  place = here;
  try {
    on = localStorage.getItem(KEY) === 'on';
  } catch {}
  const buttons = document.querySelectorAll<HTMLButtonElement>('button[data-sound]');
  const show = () =>
    buttons.forEach((button) => {
      button.setAttribute('aria-pressed', String(on));
      const word = button.querySelector('[data-sound-word]');
      if (word) word.textContent = on ? 'on' : 'off';
    });
  buttons.forEach((button) =>
    button.addEventListener('click', () => {
      on = !on;
      try {
        localStorage.setItem(KEY, on ? 'on' : 'off');
      } catch {}
      show();
      sync();
    }),
  );
  show();
  const wake = () => on && ctx?.state !== 'running' && sync();
  window.addEventListener('pointerdown', wake, { capture: true });
  window.addEventListener('keydown', wake, { capture: true });
  document.addEventListener('visibilitychange', sync);
  document.addEventListener('game-mode', sync);
  // The chooser (Change UI, the jeepney) opens over the game.
  document.addEventListener('change-ui', () => void ctx?.suspend());
  document.querySelectorAll('[data-change-ui]').forEach((b) => b.addEventListener('click', () => void ctx?.suspend()));
}
