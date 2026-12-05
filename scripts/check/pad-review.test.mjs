import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openPage } from './browser.mjs';

// Fixes from the branch review (2026-12-05): Ctrl shortcuts stay blocked against a wall, a Go to
// pick closes what is open, B closes the Go to grid, and B twice at the door still leaves.

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const mod = (name) =>
  `import(performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/src/game/${name}.ts')) ?? '/src/game/${name}.ts')`;
const down = (p, code, extra = '') =>
  p.evaluate(`document.body.dispatchEvent(new KeyboardEvent('keydown', { code: '${code}', key: '${code}', bubbles: true, cancelable: true ${extra} }))`);
const up = (p, code) => p.evaluate(`window.dispatchEvent(new KeyboardEvent('keyup', { code: '${code}', key: '${code}' }))`);
const until = async (p, expr, ms = 8000) => {
  for (let t = 0; t < ms; t += 100) {
    if (await p.evaluate(expr)) return true;
    await wait(100);
  }
  return false;
};
const tap = async (p, sel) => {
  const c = await p.evaluate(`(() => { const r = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  await p.touch('touchStart', [{ ...c, id: 9 }]);
  await wait(60);
  await p.touch('touchEnd');
  await wait(200);
};
const pressB = async (p) => {
  await p.evaluate(`${mod('input')}.then((m) => { m.pressKey('PadB'); return 1; })`);
  await wait(80);
  await p.evaluate(`${mod('input')}.then((m) => { m.releaseKey('PadB'); return 1; })`);
};
const gridOpen = (p) => p.evaluate(`document.querySelector('[data-pad-grid]').hasAttribute('data-open')`);

test('desktop: running into a wall, Ctrl+D is still blocked', async () => {
  const p = await openPage('/', { mode: 'game', width: 1469, height: 887 });
  try {
    await wait(1500);
    await down(p, 'ArrowLeft');
    // Run until he stops against the room's left end.
    let last = null;
    for (let t = 0; t < 6000; t += 200) {
      await wait(200);
      const x = (await p.evaluate('gameState()')).x;
      if (x === last) break;
      last = x;
    }
    await wait(200);
    const allowed = await down(p, 'KeyD', ', ctrlKey: true');
    await up(p, 'ArrowLeft');
    assert.equal(allowed, false, 'the bookmark shortcut was prevented');
  } finally {
    await p.close();
  }
});

test('a Go to pick closes the window that is open', async () => {
  // The chalkboard read up close (X at READ) has no thing of its own to walk away from.
  const p = await openPage('/about', { mode: 'game', width: 390, height: 844, touch: true });
  try {
    await p.evaluate(`document.querySelector('[data-pad-grid] [data-go="about"]').click()`);
    for (let t = 0; t < 8000; t += 100) {
      await wait(100);
      if (t > 300 && !(await p.evaluate('gameState().target'))) break;
    }
    await tap(p, '.pad-x');
    assert.ok(await until(p, `!!document.querySelector('.show-home[data-open]')`, 3000), 'the chalkboard popped up');
    const other = await p.evaluate(`[...document.querySelectorAll('[data-pad-grid] [data-go]')].map((b) => b.dataset.go).find((id) => id !== 'about')`);
    await p.evaluate(`document.querySelector('[data-pad-grid] [data-go="${other}"]').click()`);
    assert.ok(await until(p, `!document.querySelector('.show-home[data-open]')`, 2000), 'the chalkboard went back');
  } finally {
    await p.close();
  }
});

test('B closes the Go to grid, and does nothing else', async () => {
  // At the PC repair shop's door, where B would otherwise leave.
  const p = await openPage('/tools', { mode: 'game', width: 390, height: 844, touch: true });
  try {
    await until(p, `!document.querySelector('[data-exit]').hidden`, 3000);
    await tap(p, '.pad-y');
    assert.equal(await gridOpen(p), true, 'Y opened the grid');
    await tap(p, '.pad-b');
    assert.equal(await gridOpen(p), false, 'B closed it');
    await wait(1500);
    assert.equal(await p.evaluate('location.pathname'), '/tools', 'he did not leave');
  } finally {
    await p.close();
  }
});

test('B twice at the door still leaves', async () => {
  const p = await openPage('/tools', { mode: 'game', width: 390, height: 844, touch: true });
  try {
    await until(p, `!document.querySelector('[data-exit]').hidden`, 3000);
    await pressB(p);
    await wait(100);
    await pressB(p);
    assert.ok(await until(p, `location.pathname === '/map'`, 10000), 'out on the street');
  } finally {
    await p.close();
  }
});
