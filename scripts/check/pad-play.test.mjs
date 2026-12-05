import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openPage } from './browser.mjs';

// Playing with the keypad (src/game/pad.ts): real touches on a phone held upright (and on its side
// for GO TO), read back through the game's own gameState() (src/game/scene.ts).

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const centre = (p, sel) =>
  p.evaluate(`(() => { const r = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
const state = (p) => p.evaluate('gameState()');
const until = async (p, expr, ms = 6000) => {
  for (let t = 0; t < ms; t += 100) {
    if (await p.evaluate(expr)) return true;
    await wait(100);
  }
  return false;
};
const tap = async (p, sel) => {
  const c = await centre(p, sel);
  await p.touch('touchStart', [{ ...c, id: 5 }]);
  await wait(60);
  await p.touch('touchEnd');
  await wait(60);
};
/** How far he gets in `ms` with the stick pushed `dx` px right. */
const push = async (p, dx, ms = 400) => {
  const c = await centre(p, '.pad-stick');
  const before = (await state(p)).x;
  await p.touch('touchStart', [{ ...c, id: 1 }]);
  await p.touch('touchMove', [{ x: c.x + dx, y: c.y, id: 1 }]);
  await wait(ms);
  const after = (await state(p)).x;
  await p.touch('touchEnd');
  await wait(200);
  return after - before;
};
const phone = (path = '/', size = { width: 390, height: 844 }) => openPage(path, { mode: 'game', touch: true, ...size });

test('dragging the stick right runs him right', async () => {
  const p = await phone();
  try {
    const moved = await push(p, 45);
    assert.ok(moved > 20, `he moved ${moved} art px`);
  } finally {
    await p.close();
  }
});

test('a short push walks (slower than a full push)', async () => {
  const p = await phone();
  try {
    const walked = await push(p, 15);
    const ran = await push(p, 45);
    assert.ok(walked > 0, `a short push moves him (${walked})`);
    assert.ok(walked < ran * 0.8, `walk ${walked} vs run ${ran}`);
  } finally {
    await p.close();
  }
});

test('stick held and A (jump) pressed together', async () => {
  const p = await phone();
  try {
    const s = await centre(p, '.pad-stick');
    const a = await centre(p, '.pad-a');
    const x0 = (await state(p)).x;
    await p.touch('touchStart', [{ ...s, id: 1 }]);
    await p.touch('touchMove', [{ x: s.x + 45, y: s.y, id: 1 }]);
    await wait(150);
    await p.touch('touchStart', [{ x: s.x + 45, y: s.y, id: 1 }, { ...a, id: 2 }]);
    let jumped = false;
    for (let t = 0; t < 300 && !jumped; t += 30) {
      jumped = (await state(p)).z > 0;
      await wait(30);
    }
    await p.touch('touchEnd', [{ x: s.x + 45, y: s.y, id: 1 }]);
    await wait(150);
    const x1 = (await state(p)).x;
    await p.touch('touchEnd');
    assert.ok(jumped, 'he jumped while running');
    assert.ok(x1 > x0 + 10, `he kept running (${x0} → ${x1})`);
  } finally {
    await p.close();
  }
});

test('letting go stops him and centres the knob', async () => {
  const p = await phone();
  try {
    await push(p, 45);
    const a = (await state(p)).x;
    await wait(300);
    const b = (await state(p)).x;
    assert.ok(Math.abs(b - a) < 2, `still moving: ${a} → ${b}`);
    const knob = await p.evaluate(`getComputedStyle(document.querySelector('[data-pad-knob]')).getPropertyValue('--kx').trim()`);
    assert.ok(knob === '' || parseFloat(knob) === 0, `knob at ${knob}`);
  } finally {
    await p.close();
  }
});

test('STREET warps out of a room', async () => {
  const p = await phone();
  try {
    await tap(p, '.pad-warp');
    assert.ok(await until(p, `location.pathname === '/map'`, 12000), 'he is on the street');
  } finally {
    await p.close();
  }
});

test('Y opens the grid sideways and a pick closes it', async () => {
  const p = await phone('/', { width: 844, height: 390 });
  try {
    await tap(p, '.pad-y');
    assert.equal(await p.evaluate(`document.querySelector('[data-pad-grid]').getClientRects().length > 0`), true, 'the grid opened');
    assert.equal(await p.evaluate(`document.querySelector('.pad-y').getAttribute('aria-expanded')`), 'true');
    await tap(p, '[data-pad-grid] [data-go="pc"]');
    assert.equal(await p.evaluate(`document.querySelector('[data-pad-grid]').getClientRects().length > 0`), false, 'the grid closed');
    assert.ok((await state(p)).target, 'he is on his way');
  } finally {
    await p.close();
  }
});

test('X closes an open panel', async () => {
  const p = await phone();
  try {
    await p.evaluate(`document.querySelector('[data-pad-grid] [data-go="mirror"]').click()`);
    assert.ok(await until(p, "document.documentElement.hasAttribute('data-panel-open')"), 'the mirror opened');
    await tap(p, '.pad-x');
    assert.ok(await until(p, "!document.documentElement.hasAttribute('data-panel-open')", 4000), 'X closed it');
  } finally {
    await p.close();
  }
});

test('pad keys do not reach the letter form', async () => {
  const p = await phone('/contact');
  try {
    // The counter's quick-access button walks him there and opens the letter form.
    await p.evaluate(`document.querySelector('[data-pad-grid] [data-go="contact"]').click()`);
    assert.ok(await until(p, "document.documentElement.hasAttribute('data-panel-open')", 8000), 'the letter form opened');
    await until(p, `!!document.querySelector('.gpanel[data-open] textarea')`, 4000);
    await p.evaluate(`(() => { const t = document.querySelector('.gpanel[data-open] textarea'); t.value = 'hi'; t.focus(); })()`);
    await tap(p, '.pad-a');
    await tap(p, '.pad-y');
    await wait(150);
    assert.equal(await p.evaluate(`document.activeElement?.tagName`), 'TEXTAREA', 'the form keeps the focus');
    assert.equal(await p.evaluate(`document.querySelector('[data-pad-grid]').hasAttribute('data-open')`), false, 'Y left the grid shut');
    assert.equal(await p.evaluate(`document.querySelector('.gpanel[data-open] textarea').value`), 'hi');
    assert.equal((await state(p)).z, 0, 'he did not jump');
  } finally {
    await p.close();
  }
});
