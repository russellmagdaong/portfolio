/**
 * Street stamps (src/components/game/Stamps.astro): going into a place collects its stamp, kept in
 * this browser. The HUD counts them, and a note says so when one is new.
 */
import { places } from './places';

const KEY = 'stamps';
const NOTE_MS = 3200;

const read = (): string[] => {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(saved) ? places.map((p) => p.id).filter((id) => saved.includes(id)) : [];
  } catch {
    return [];
  }
};

const show = (got: string[]) => {
  const all = got.length === places.length;
  document.querySelectorAll('[data-stamp-count]').forEach((el) => (el.textContent = `${got.length}/${places.length}`));
  document.querySelectorAll<HTMLElement>('[data-stamp]').forEach((el) => {
    const has = got.includes(el.dataset.stamp ?? '');
    el.toggleAttribute('data-got', has);
    const state = el.querySelector('[data-stamp-state]');
    if (state) state.textContent = has ? ': collected' : ': not collected yet';
  });
  document.querySelector('[data-stamps-line]')?.toggleAttribute('hidden', all);
  document.querySelector('[data-stamps-done]')?.toggleAttribute('hidden', !all);
};

/** Counts the stamps so far, and collects this place's once it is seen in the game. */
export function initStamps(here: string | null) {
  const collect = () => {
    const got = read();
    const place = places.find((p) => p.id === here);
    if (!place || got.includes(place.id)) return show(got);
    got.push(place.id);
    try {
      localStorage.setItem(KEY, JSON.stringify(got));
    } catch {}
    show(got);
    const note = document.querySelector<HTMLElement>('[data-stamp-note]');
    if (!note) return;
    note.textContent = got.length === places.length ? 'All six stamps collected!' : `New stamp: ${place.label} (${got.length}/${places.length})`;
    setTimeout(() => (note.textContent = ''), NOTE_MS);
  };
  const root = document.documentElement;
  if (root.classList.contains('game') && !root.classList.contains('choosing')) collect();
  else show(read());
  document.addEventListener('game-mode', (event) => (event as CustomEvent<boolean>).detail && collect());
}
