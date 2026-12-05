/**
 * Makes the keypad (src/components/game/Pad.astro) play: it presses the game's own keys
 * (src/game/input.ts), so the room and the street move him exactly as the keyboard does.
 *
 * - The stick: dragged, its knob follows the finger inside the well and holds the keys
 *   stickKeys() picks (src/game/stick.ts); let go, it springs back and lets them all go.
 * - A (Space), B (PadB, a keypad-only code: slide or back), X (E) and the warp pill hold their key
 *   while pressed ([data-pad-key]).
 * - Y opens the quick-access grid over the room; Y again or a pick closes it. It never reaches the game.
 * Each control follows its own finger, so the stick can be held while A is pressed.
 */
import { pressKey, releaseKey } from './input';
import { stickKeys } from './stick';
import { onPadLayout } from './device';
import { reducedMotion } from './view';

let bound = false;

export function bindPad() {
  const root = document.querySelector<HTMLElement>('[data-pad-root]');
  if (bound || !root) return;
  bound = true;

  // Nothing on the deck selects text, opens a menu, or takes the focus from a form being typed in.
  root.addEventListener('contextmenu', (event) => event.preventDefault());
  root.addEventListener('selectstart', (event) => event.preventDefault());

  const resets: (() => void)[] = [];

  // --- The stick ---
  const stick = root.querySelector<HTMLElement>('[data-pad-stick]');
  const knob = root.querySelector<HTMLElement>('[data-pad-knob]');
  if (stick && knob) {
    let finger: number | null = null;
    let held: string[] = [];
    const hold = (next: string[]) => {
      held.filter((k) => !next.includes(k)).forEach(releaseKey);
      next.filter((k) => !held.includes(k)).forEach(pressKey);
      held = next;
    };
    const place = (event: PointerEvent) => {
      const box = stick.getBoundingClientRect();
      const radius = box.width / 2;
      let dx = event.clientX - (box.left + radius);
      let dy = event.clientY - (box.top + radius);
      // The knob stays inside the well's hollow (a third of the way out at most).
      const reach = Math.hypot(dx, dy);
      if (reach > radius) [dx, dy] = [(dx / reach) * radius, (dy / reach) * radius];
      const travel = radius * 0.34;
      knob.style.setProperty('--kx', `${Math.round((dx / radius) * travel)}px`);
      knob.style.setProperty('--ky', `${Math.round((dy / radius) * travel)}px`);
      hold(stickKeys(dx, dy, radius));
    };
    const letGo = () => {
      finger = null;
      hold([]);
      knob.style.transition = reducedMotion() ? 'none' : 'translate 80ms steps(2, end)';
      knob.style.removeProperty('--kx');
      knob.style.removeProperty('--ky');
    };
    stick.addEventListener('pointerdown', (event) => {
      if (finger !== null) return;
      event.preventDefault();
      finger = event.pointerId;
      stick.setPointerCapture(event.pointerId);
      knob.style.transition = 'none';
      place(event);
    });
    stick.addEventListener('pointermove', (event) => event.pointerId === finger && place(event));
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
      stick.addEventListener(type, (event) => event.pointerId === finger && letGo());
    resets.push(letGo);
  }

  // --- A, B, X, and the warp pill: the key held while the finger is down ---
  root.querySelectorAll<HTMLElement>('[data-pad-key]').forEach((button) => {
    const code = button.dataset.padKey ?? '';
    let finger: number | null = null;
    const up = () => {
      if (finger === null) return;
      finger = null;
      releaseKey(code);
    };
    button.addEventListener('pointerdown', (event) => {
      // Keep the focus where it is (a form being typed in keeps it), and never scroll the page.
      event.preventDefault();
      if (finger !== null) return;
      // B with Go to open closes it, as a controller's B closes a menu, and does nothing else.
      const open = code === 'PadB' ? root.querySelector<HTMLElement>('[data-pad-grid][data-open]') : null;
      if (open) {
        open.removeAttribute('data-open');
        root.querySelector('[data-pad-y]')?.setAttribute('aria-expanded', 'false');
        return;
      }
      finger = event.pointerId;
      button.setPointerCapture(event.pointerId);
      pressKey(code);
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
      button.addEventListener(type, (event) => event.pointerId === finger && up());
    resets.push(up);
  });

  // --- Y: the quick-access grid over the room ---
  const goto = root.querySelector<HTMLButtonElement>('[data-pad-y]');
  const grid = root.querySelector<HTMLElement>('[data-pad-grid]');
  if (goto && grid) {
    const show = (open: boolean) => {
      grid.toggleAttribute('data-open', open);
      goto.setAttribute('aria-expanded', String(open));
    };
    const typing = () => !!document.activeElement?.matches('input, textarea, select, [contenteditable]');
    const toggle = () => {
      if (!typing()) show(!grid.hasAttribute('data-open'));
    };
    // On the finger's touch, keeping the focus where it is (a form being typed in keeps it).
    goto.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      toggle();
    });
    // A screen reader or a keyboard presses it with a click of its own (no pointer before it).
    goto.addEventListener('click', (event) => event.detail === 0 && toggle());
    // A pick closes it (its own [data-go] click walks him there).
    grid.addEventListener('click', (event) => {
      if ((event.target as Element).closest('[data-go]')) show(false);
    });
    resets.push(() => show(false));
  }

  // Turned, or back to the text page: nothing stays held.
  const resetAll = () => resets.forEach((fn) => fn());
  onPadLayout(resetAll);
  document.addEventListener('game-mode', (event) => {
    if (!(event as CustomEvent<boolean>).detail) resetAll();
  });
}
