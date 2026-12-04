import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openPage } from './browser.mjs';

// With the keypad the boards' content stays on the boards in the room (src/game/world.ts), and the
// room is a little closer (src/game/view.ts). Desktop is untouched.

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const boards = `[...document.querySelectorAll('.show')].map((el) => ({
  id: el.id || el.dataset.show || el.className,
  inRoom: !!el.parentElement?.matches('[data-world]'),
  text: el.textContent.trim().length > 0,
  shown: el.getClientRects().length > 0,
  fits: el.scrollHeight <= el.clientHeight + 1,
}))`;

test('upright phone: every board is in the room and not blank', async () => {
  for (const path of ['/', '/about', '/tools', '/credentials', '/contact']) {
    const p = await openPage(path, { mode: 'game', width: 390, height: 844, touch: true });
    try {
      const all = await p.evaluate(boards);
      assert.ok(all.length > 0, `${path} has boards`);
      for (const b of all) {
        assert.ok(b.inRoom, `${path} ${b.id} is in the room`);
        assert.ok(b.text, `${path} ${b.id} has text`);
        assert.ok(b.fits, `${path} ${b.id} text fits its board`);
      }
    } finally {
      await p.close();
    }
  }
});

test('upright phone: the room is zoomed in a little', async () => {
  const p = await openPage('/', { mode: 'game', width: 390, height: 844, touch: true });
  try {
    const [w] = await p.evaluate('gameState().view');
    assert.ok(w <= 210, `${w} art px across`);
  } finally {
    await p.close();
  }
});

test('desktop scale unchanged', async () => {
  const p = await openPage('/', { mode: 'game', width: 1469, height: 887 });
  try {
    // Recorded on this branch before the change (Task 6, Step 2).
    assert.deepEqual(await p.evaluate('gameState().view'), [368, 222]);
  } finally {
    await p.close();
  }
});

test('rotating keeps boards in the room and releases keys', async () => {
  const p = await openPage('/', { mode: 'game', width: 390, height: 844, touch: true });
  try {
    const c = await p.evaluate(`(() => { const r = document.querySelector('.pad-stick').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
    await p.touch('touchStart', [{ ...c, id: 1 }]);
    await p.touch('touchMove', [{ x: c.x + 45, y: c.y, id: 1 }]);
    await wait(200);
    await p.resize(844, 390);
    await p.touch('touchEnd');
    await wait(300);
    const a = (await p.evaluate('gameState()')).x;
    await wait(300);
    const b = (await p.evaluate('gameState()')).x;
    assert.ok(Math.abs(b - a) < 2, `he keeps going after the turn: ${a} → ${b}`);
    const all = await p.evaluate(boards);
    assert.ok(all.every((x) => x.inRoom), 'boards still in the room');
  } finally {
    await p.close();
  }
});

const fill = `(() => {
  const s = document.querySelector('[data-stage]').getBoundingClientRect();
  const c = document.querySelector('[data-canvas]').getBoundingClientRect();
  return { tall: c.height / s.height, gapBelow: s.bottom - c.bottom };
})()`;

test('on its side the room fills most of the height (phone and tablet)', async () => {
  for (const [width, height] of [[844, 390], [1180, 820]]) {
    const p = await openPage('/', { mode: 'game', width, height, touch: true });
    try {
      const { tall } = await p.evaluate(fill);
      assert.ok(tall >= 0.8, `${width}x${height}: the room is ${Math.round(tall * 100)}% of the height`);
    } finally {
      await p.close();
    }
  }
});

test('upright the room stands on the deck, with no gap under it', async () => {
  const p = await openPage('/', { mode: 'game', width: 390, height: 844, touch: true });
  try {
    const { gapBelow } = await p.evaluate(fill);
    assert.ok(gapBelow <= 1, `${gapBelow}px between the room and the deck`);
  } finally {
    await p.close();
  }
});
