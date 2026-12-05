import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openPage } from './browser.mjs';

// The slide (2026-12-05): Ctrl while running on a keyboard, the keypad's B while running on a touch
// screen. Half a second, easing to a stop; standing, Ctrl does nothing.

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
// The page's own copy of a module (after an edit the dev server serves it as name.ts?t=...).
const mod = (name) =>
  `import(performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/src/game/${name}.ts')) ?? '/src/game/${name}.ts')`;
const down = (p, code, extra = '') =>
  p.evaluate(`document.body.dispatchEvent(new KeyboardEvent('keydown', { code: '${code}', key: '${code}', bubbles: true, cancelable: true ${extra} }))`);
const up = (p, code) => p.evaluate(`window.dispatchEvent(new KeyboardEvent('keyup', { code: '${code}', key: '${code}' }))`);
const state = (p) => p.evaluate('gameState()');

test('slideSpeed falls from v0 to 0 over half a second', async () => {
  const p = await openPage('/', { mode: 'game', width: 1469, height: 887 });
  try {
    const r = await p.evaluate(`${mod('slide')}.then((m) => [m.SLIDE_S, ...[0, 0.1, 0.25, 0.4, 0.5, 0.6].map((t) => m.slideSpeed(200, t))])`);
    const [s, ...v] = r;
    assert.equal(s, 0.5);
    assert.equal(v[0], 200);
    assert.equal(v[4], 0);
    assert.equal(v[5], 0);
    for (let i = 1; i < v.length; i++) assert.ok(v[i] <= v[i - 1], `never speeds up: ${v}`);
  } finally {
    await p.close();
  }
});

for (const path of ['/', '/map'])
  test(`desktop: Ctrl while running slides (${path})`, async () => {
    const p = await openPage(path, { mode: 'game', width: 1469, height: 887 });
    try {
      await wait(1500); // the warp in
      // Run left first (rooms start with room to the left of the spawn as often as not), then slide.
      await down(p, 'ArrowRight');
      await wait(250);
      const x0 = (await state(p)).x;
      await down(p, 'ControlLeft', ', ctrlKey: true');
      await wait(80);
      const s1 = await state(p);
      assert.equal(s1.slide, true, 'sliding');
      assert.equal(s1.anim, 'slide');
      await up(p, 'ControlLeft');
      await wait(650);
      const s2 = await state(p);
      assert.equal(s2.slide, false, 'the slide ended');
      assert.ok(s2.x !== x0, 'he moved');
      await up(p, 'ArrowRight');
    } finally {
      await p.close();
    }
  });

test('desktop: Ctrl standing does nothing', async () => {
  const p = await openPage('/', { mode: 'game', width: 1469, height: 887 });
  try {
    await wait(1500);
    const x0 = (await state(p)).x;
    await down(p, 'ControlLeft', ', ctrlKey: true');
    await wait(100);
    assert.equal((await state(p)).slide, false);
    await up(p, 'ControlLeft');
    await wait(300);
    assert.equal((await state(p)).x, x0, 'he stayed put');
  } finally {
    await p.close();
  }
});

test('desktop: Ctrl+D while running is blocked', async () => {
  const p = await openPage('/', { mode: 'game', width: 1469, height: 887 });
  try {
    await wait(1500);
    await down(p, 'ArrowLeft');
    await wait(200);
    const allowed = await down(p, 'KeyD', ', ctrlKey: true');
    await up(p, 'ArrowLeft');
    assert.equal(allowed, false, 'the bookmark shortcut was prevented');
    // Standing still, the browser keeps its shortcut.
    await wait(400);
    assert.equal(await down(p, 'KeyD', ', ctrlKey: true'), true, 'standing, Ctrl+D is the browser\'s');
  } finally {
    await p.close();
  }
});

test('touch: B while running slides, and B is a keypad-only key', async () => {
  const p = await openPage('/', { mode: 'game', width: 390, height: 844, touch: true });
  try {
    await wait(1500);
    const r = await p.evaluate(`${mod('input')}.then(async (m) => {
      m.pressKey('ArrowRight');
      await new Promise((r) => setTimeout(r, 250));
      m.pressKey('PadB');
      await new Promise((r) => setTimeout(r, 80));
      const s = gameState();
      m.releaseKey('PadB');
      m.releaseKey('ArrowRight');
      return s;
    })`);
    assert.equal(r.slide, true, 'sliding');
  } finally {
    await p.close();
  }
});
