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

test('the corkboard teaches the keypad', async () => {
  const p = await openPage('/', { mode: 'game', width: 390, height: 844, touch: true });
  try {
    const lines = await p.evaluate(`[...document.querySelectorAll('[data-show="corkboard"] .cork-list[data-input="touch"] li')].map((li) => li.textContent)`);
    assert.deepEqual(lines.map(norm), ['Stick run · push up/down at stairs', 'A use · go in · zoom in', 'B jump', 'Go to walk to a thing', 'Street warp out']);
  } finally {
    await p.close();
  }
});

test('the Controls panel teaches the keypad', async () => {
  const p = await openPage('/', { mode: 'game', width: 390, height: 844, touch: true });
  try {
    const text = norm(await p.evaluate(`document.querySelector('.controls-touch').textContent`));
    for (const bit of ['Stick: drag to run; a short push walks.', 'A uses what you are next to', 'A zooms in so you can read it', 'B jumps.', 'GO TO with the phone on its side', 'STREET warps you out of a room', 'Tapping the room still works too.'])
      assert.ok(text.includes(bit), `missing: ${bit}`);
  } finally {
    await p.close();
  }
});

test('with the keypad the prompt says A; on desktop it says E', async () => {
  const pad = await openPage('/', { mode: 'game', width: 390, height: 844, touch: true });
  const desk = await openPage('/', { mode: 'game', width: 1469, height: 887 });
  try {
    const d = await mirrorPrompt(desk);
    const b = await mirrorPrompt(pad);
    assert.ok(d?.startsWith('E '), `desktop: ${d}`);
    assert.equal(b, 'A ' + d.slice(2));
    assert.equal(await pad.evaluate(`document.querySelector('[data-prompt] kbd')?.className`), 'pad-cap');
  } finally {
    await pad.close();
    await desk.close();
  }
});

test('with the keypad the door says A Exit to the street', async () => {
  // He comes into the PC repair shop at its door.
  const p = await openPage('/tools', { mode: 'game', width: 390, height: 844, touch: true });
  try {
    let text = null;
    for (let t = 0; t < 3000 && !text; t += 100) {
      await wait(100);
      text = await p.evaluate(`(() => { const e = document.querySelector('[data-exit]'); return e.hidden ? null : e.textContent; })()`);
    }
    assert.equal(norm(text ?? ''), 'A Exit to the street');
  } finally {
    await p.close();
  }
});
