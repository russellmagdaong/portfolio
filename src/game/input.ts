/**
 * The keyboard. Keys only reach the game while focus is not in a panel, a form
 * or a dialog, so typing a message or using a gallery never moves the player.
 */

const held = new Set<string>();

export const KEYS = {
  left: ['ArrowLeft', 'KeyA'],
  right: ['ArrowRight', 'KeyD'],
  up: ['ArrowUp', 'KeyW'],
  down: ['ArrowDown', 'KeyS'],
  run: ['ShiftLeft', 'ShiftRight'],
  jump: ['Space'],
  use: ['KeyE', 'Enter', 'NumpadEnter'],
  back: ['Escape'],
  // A slide while running (src/game/slide.ts). Standing, it does nothing.
  slide: ['ControlLeft', 'ControlRight'],
};

/** Codes that are Ctrl itself, which comes with ctrlKey set on its own keydown. */
const CTRL = new Set(KEYS.slide);
/**
 * The browser shortcuts a slide could set off by accident when a letter key goes down while Ctrl is
 * still held (bookmark, save, select all, search). Blocked only while he is moving; Ctrl+W, closing
 * the tab, is the browser's alone and no page can stop it.
 */
const RUN_SHORTCUTS = new Set(['KeyD', 'KeyS', 'KeyA', 'KeyE']);
let movingForKeys = false;
/** The room or the street, each frame: whether he is moving (so Ctrl shortcuts are blocked). */
export const setMovingForKeys = (moving: boolean) => {
  movingForKeys = moving;
};

export const isDown = (keys: string[]) => keys.some((k) => held.has(k));

/** True when the event happened somewhere the game should keep out of. */
export function elsewhere(target: EventTarget | null) {
  if (!(target instanceof Element)) return false;
  return Boolean(
    target.closest('input, textarea, select, [contenteditable], [data-panel], dialog, [data-keys-own]'),
  );
}

/** A key pressed: on the keyboard (its event), or on the keypad (src/game/pad.ts, { pad: true }). */
type Press = (code: string, event: KeyboardEvent | { pad: true }) => void;
const listeners: Press[] = [];

export function onPress(listener: Press) {
  listeners.push(listener);
}

let bound = false;
export function bindKeys() {
  if (bound) return;
  bound = true;
  window.addEventListener('keydown', (event) => {
    // Nor while a popup is open over the game (a certificate up close): its Esc is its own.
    if (elsewhere(event.target) || document.querySelector('dialog[open]')) return;
    if (event.ctrlKey && !CTRL.has(event.code)) {
      const playing = document.documentElement.classList.contains('game');
      // Moving, or pressing to move (running into a wall he does not move, but D still repeats).
      const going = movingForKeys || isDown([...KEYS.left, ...KEYS.right, ...KEYS.up, ...KEYS.down]);
      if (playing && going && RUN_SHORTCUTS.has(event.code)) event.preventDefault();
      return;
    }
    if (event.metaKey || event.altKey) return;
    const game = Object.values(KEYS).some((list) => list.includes(event.code));
    if (!game) return;
    // Space and the arrows would otherwise scroll or press the focused button.
    if (event.code !== 'Escape' && event.code !== 'Enter' && !CTRL.has(event.code)) event.preventDefault();
    if (!event.repeat) listeners.forEach((l) => l(event.code, event));
    held.add(event.code);
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', () => held.clear());
  document.addEventListener('visibilitychange', () => held.clear());
}

/** Forget every held key (when focus moves into a panel, say). */
export const releaseAll = () => held.clear();

/** Whether a popup over the game (a certificate up close) has the keys instead. */
const popupOpen = () => !!document.querySelector('dialog[open]');

/** Whether someone is typing (the letter form): the keypad leaves the game alone then. */
const typing = () => !!document.activeElement?.matches('input, textarea, select, [contenteditable]');

/** A key held down on the keypad: the same as on the keyboard, for the game. */
export function pressKey(code: string) {
  if (popupOpen() || typing() || held.has(code)) return;
  listeners.forEach((l) => l(code, { pad: true }));
  held.add(code);
}

/** A key on the keypad let go. */
export function releaseKey(code: string) {
  held.delete(code);
}
