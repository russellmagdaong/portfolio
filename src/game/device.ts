/**
 * Which keypad a screen gets (Russell, 2026-12-04; docs/superpowers/specs/2026-12-04-mobile-keypad-design.md):
 * on a touch screen held upright and up to 820px wide, the deck under the room ('upright'); on any
 * other touch screen (a phone or tablet on its side, a wide upright tablet), grips either side of
 * the room ('handheld'); with a mouse, none, whatever the window's size. Marked on <html> as
 * data-pad for the styles (src/styles/pad.css).
 */
export type PadLayout = 'upright' | 'handheld' | null;

const coarse = matchMedia('(pointer: coarse)');
const upright = matchMedia('(orientation: portrait) and (max-width: 820px)');

export function padLayout(): PadLayout {
  if (!coarse.matches) return null;
  return upright.matches ? 'upright' : 'handheld';
}

const listeners: ((layout: PadLayout) => void)[] = [];
let last: PadLayout = null;

const apply = () => {
  const layout = padLayout();
  const root = document.documentElement;
  if (layout) root.dataset.pad = layout;
  else delete root.dataset.pad;
  if (layout === last) return;
  last = layout;
  listeners.forEach((fn) => fn(layout));
};

/** Calls `fn` whenever the layout changes (the phone turned, a mouse plugged in). */
export function onPadLayout(fn: (layout: PadLayout) => void) {
  listeners.push(fn);
}

coarse.addEventListener('change', apply);
upright.addEventListener('change', apply);
apply();
