import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openPage } from './browser.mjs';

// The keypad taught where the visitor looks: the corkboard's How to play, and the prompt over him.

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const norm = (s) => s.replace(/\s+/g, ' ').trim();
/** The prompt over him at the mirror, walked there by its own quick-access or Here button. */
const mirrorPrompt = async (p) => {
  await p.evaluate(`gamePut(${164 + 16}, gameState().y)`);
  for (let t = 0; t < 3000; t += 100) {
    await wait(100);
    const text = await p.evaluate(`(() => { const e = document.querySelector('[data-prompt]'); return e.hidden ? null : e.textContent; })()`);
    if (text) return norm(text);
  }
  return null;
};

/** Every pad cap inside `sel`: its letter, its colour, and whether its disc is the pad button's own pixel art. */
const capsIn = (p, sel) =>
  p.evaluate(`[...document.querySelectorAll(${JSON.stringify(sel)} + ' kbd.pad-cap')].map((cap) => {
    const letter = cap.textContent.trim();
    const button = document.querySelector('.pad-btn.pad-' + letter.toLowerCase() + ' svg');
    const art = (svg) => svg && svg.getAttribute('viewBox') + svg.innerHTML;
    const span = cap.querySelector('span');
    return { letter, same: !!button && art(cap.querySelector('svg')) === art(button), ink: span && getComputedStyle(span).color };
  })`);
const INK = 'rgb(13, 11, 26)';

test('the corkboard teaches the keypad', async () => {
  const p = await openPage('/', { mode: 'game', width: 390, height: 844, touch: true });
  try {
    const lines = await p.evaluate(`[...document.querySelectorAll('[data-show="corkboard"] .cork-list[data-input="touch"] li')].map((li) => li.textContent)`);
    assert.deepEqual(lines.map(norm), ['Stick run · push up/down at stairs', 'A jump', 'B slide · back', 'X use · go in · zoom in', 'Y Quick Access', 'Street warp out']);
  } finally {
    await p.close();
  }
});

test('the Controls panel teaches the keypad', async () => {
  const p = await openPage('/', { mode: 'game', width: 390, height: 844, touch: true });
  try {
    const text = norm(await p.evaluate(`document.querySelector('.controls-touch').textContent`));
    for (const bit of ['Stick: drag to run; a short push walks.', 'A jumps.', 'B slides while you run; standing, it backs out: closes a window, zooms out, or leaves by the door.', 'X uses what you are next to', 'X zooms in so you can read it', 'Y opens Quick Access, which walks you to a thing in the room.', 'STREET warps you out of a room', 'Tapping the room still works too.'])
      assert.ok(text.includes(bit), `missing: ${bit}`);
  } finally {
    await p.close();
  }
});

test('How to play shows each button as the pad draws it, with a black letter', async () => {
  const p = await openPage('/', { mode: 'game', width: 390, height: 844, touch: true });
  try {
    for (const sel of ['[data-show="corkboard"] .cork-list[data-input="touch"]', '.controls-touch']) {
      const caps = await capsIn(p, sel);
      assert.deepEqual([...new Set(caps.map((c) => c.letter))].sort(), ['A', 'B', 'X', 'Y'], sel);
      for (const c of caps) assert.deepEqual({ same: c.same, ink: c.ink }, { same: true, ink: INK }, `${sel} ${c.letter}`);
    }
  } finally {
    await p.close();
  }
});

test('every cap is drawn in whole pixels (two or more to an art pixel); on a wall board it grows with the text', async () => {
  const p = await openPage('/', { mode: 'game', width: 390, height: 844, touch: true });
  try {
    await mirrorPrompt(p);
    const sizes = await p.evaluate(`[...document.querySelectorAll('kbd.pad-cap')].filter((c) => c.getClientRects().length && !c.closest('.in-world')).map((c) => { const r = c.querySelector('svg').getBoundingClientRect(); return [r.width, r.height]; })`);
    assert.ok(sizes.length >= 1, `caps seen: ${sizes.length}`);
    for (const [w, h] of sizes) assert.ok(w === h && w >= 28 && w % 14 === 0, `cap ${w}x${h}`);
    // On a wall board the caps grow with its text, which the board fits to itself: they must not crowd it out.
    const cork = await p.evaluate(`(() => { const li = document.querySelector('[data-show="corkboard"] .cork-list[data-input="touch"] li:nth-child(2)'); const t = parseFloat(getComputedStyle(li).fontSize); const c = li.querySelector('kbd.pad-cap').getBoundingClientRect().height; return { t, c }; })()`);
    assert.ok(cork.t >= 8, `corkboard text ${cork.t}px`);
    assert.ok(cork.c <= cork.t * 2, `corkboard cap ${cork.c}px for ${cork.t}px text`);
  } finally {
    await p.close();
  }
});

test('on the street, Go in carries the X button itself with a black letter', async () => {
  const p = await openPage('/map', { mode: 'game', width: 390, height: 844, touch: true });
  try {
    await wait(1500);
    const c = await p.evaluate(`(() => { const r = document.querySelector('[data-pad-stick]').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
    await p.touch('touchStart', [{ ...c, id: 1 }]);
    await p.touch('touchMove', [{ x: c.x + 60, y: c.y, id: 1 }]);
    for (let t = 0; t < 8000; t += 50) {
      await wait(50);
      if (await p.evaluate(`(() => { const l = document.querySelector('[data-label]'); return !l.hidden && l.textContent.includes('Go in'); })()`)) break;
    }
    await p.touch('touchEnd');
    await wait(300);
    const caps = await capsIn(p, '[data-label]');
    assert.deepEqual(caps, [{ letter: 'X', same: true, ink: INK }]);
  } finally {
    await p.close();
  }
});

test('with the keypad the prompt says X; on desktop it says E', async () => {
  const pad = await openPage('/', { mode: 'game', width: 390, height: 844, touch: true });
  const desk = await openPage('/', { mode: 'game', width: 1469, height: 887 });
  try {
    const d = await mirrorPrompt(desk);
    const b = await mirrorPrompt(pad);
    assert.ok(d?.startsWith('E '), `desktop: ${d}`);
    assert.equal(b, 'X ' + d.slice(2));
    assert.equal(await pad.evaluate(`document.querySelector('[data-prompt] kbd')?.className`), 'pad-cap pad-cap-x');
  } finally {
    await pad.close();
    await desk.close();
  }
});

test('with the keypad the door says X Exit to the street', async () => {
  // He comes into the PC repair shop at its door.
  const p = await openPage('/tools', { mode: 'game', width: 390, height: 844, touch: true });
  try {
    let text = null;
    for (let t = 0; t < 3000 && !text; t += 100) {
      await wait(100);
      text = await p.evaluate(`(() => { const e = document.querySelector('[data-exit]'); return e.hidden ? null : e.textContent; })()`);
    }
    assert.equal(norm(text ?? ''), 'X Exit to the street');
  } finally {
    await p.close();
  }
});

test('desktop: How to play gains Ctrl slide, and nothing else changes', async () => {
  const p = await openPage('/', { mode: 'game', width: 1469, height: 887 });
  try {
    const lines = await p.evaluate(`[...document.querySelectorAll('[data-show="corkboard"] .cork-list[data-input="keys"] li')].map((li) => li.textContent)`);
    assert.deepEqual(lines.map(norm), [
      'A D or arrows run · Shift walk',
      'W S back and front',
      'Space jump · Ctrl slide · E use',
      'Click the floor to go there',
      'The door: out to the street',
      'Esc: warp to the street (or home)',
    ]);
    const rows = (await p.evaluate(`[...document.querySelectorAll('.controls-keys li')].map((li) => li.textContent)`)).map(norm);
    assert.ok(rows.some((r) => r.startsWith('Ctrl') && r.endsWith('Slide while running')), rows.join(' | '));
    assert.equal(rows.length, 7);
  } finally {
    await p.close();
  }
});
