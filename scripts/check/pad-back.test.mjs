import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openPage } from './browser.mjs';

// The keypad's B, standing (2026-12-05): closes a window, else zooms out, else leaves by a room's
// door when he is at it. It never warps him out of a room or off the street.

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const phone = (path) => openPage(path, { mode: 'game', width: 390, height: 844, touch: true });
const mod = (name) =>
  `import(performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/src/game/${name}.ts')) ?? '/src/game/${name}.ts')`;
// Press, wait here, let go (a timer awaited inside the page can stall while a window closes).
const pressB = async (p) => {
  await p.evaluate(`${mod('input')}.then((m) => { m.pressKey('PadB'); return 1; })`);
  await wait(80);
  await p.evaluate(`${mod('input')}.then((m) => { m.releaseKey('PadB'); return 1; })`);
};
const until = async (p, expr, ms = 8000) => {
  for (let t = 0; t < ms; t += 100) {
    if (await p.evaluate(expr)) return true;
    await wait(100);
  }
  return false;
};
const goTo = async (p, id) => {
  await p.evaluate(`document.querySelector('[data-pad-grid] [data-go="${id}"]').click()`);
  for (let t = 0; t < 8000; t += 100) {
    await wait(100);
    if (t > 300 && !(await p.evaluate('gameState().target'))) break;
  }
  await wait(200);
};
const panelOpen = (p) => p.evaluate(`document.documentElement.hasAttribute('data-panel-open')`);

test('B closes an open window', async () => {
  const p = await phone('/');
  try {
    await p.evaluate(`document.querySelector('[data-pad-grid] [data-go="mirror"]').click()`);
    assert.ok(await until(p, `!!document.querySelector('#mirror[data-open]')`), 'the mirror opened');
    await wait(400);
    await pressB(p);
    assert.ok(await until(p, `!document.documentElement.hasAttribute('data-panel-open')`, 2000), 'B closed it');
    assert.equal(await p.evaluate('location.pathname'), '/');
  } finally {
    await p.close();
  }
});

test('B zooms out', async () => {
  const p = await phone('/');
  try {
    await goTo(p, 'poster');
    await p.evaluate(`document.querySelector('[data-zoom]').click()`);
    assert.ok(await until(p, 'gameState().zoom > 0', 2000), 'zoomed in');
    await pressB(p);
    assert.ok(await until(p, 'gameState().zoom === 0', 2000), 'B zoomed out');
    assert.equal(await panelOpen(p), false);
  } finally {
    await p.close();
  }
});

test("B at a room's door leaves by it", async () => {
  // He comes into the PC repair shop at its door.
  const p = await phone('/tools');
  try {
    await until(p, `!document.querySelector('[data-exit]').hidden`, 3000);
    await pressB(p);
    assert.ok(await until(p, `location.pathname === '/map'`, 10000), 'out on the street');
  } finally {
    await p.close();
  }
});

test('B standing in the middle of a room does nothing', async () => {
  const p = await phone('/');
  try {
    await wait(1500);
    await p.evaluate('gamePut(262, gameState().y)');
    await wait(300);
    await pressB(p);
    await wait(1500);
    assert.equal(await p.evaluate('location.pathname'), '/', 'still in the room');
    assert.equal(await panelOpen(p), false);
    assert.equal((await p.evaluate('gameState()')).zoom, 0);
  } finally {
    await p.close();
  }
});

test('B on the street does not warp him home', async () => {
  const p = await phone('/map');
  try {
    await wait(1500);
    await pressB(p);
    await wait(2000);
    assert.equal(await p.evaluate('location.pathname'), '/map');
  } finally {
    await p.close();
  }
});
