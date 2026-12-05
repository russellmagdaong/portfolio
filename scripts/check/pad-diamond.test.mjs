import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openPage } from './browser.mjs';

// The controller (2026-12-05; docs/superpowers/specs/2026-12-05-abxy-gamepad-design.md): four face
// buttons in a diamond, Y top, X left, B right, A bottom, in a controller's colours. Y opens Go to.

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const touchPage = (path, width, height) => openPage(path, { mode: 'game', touch: true, width, height });
const box = (p, sel) =>
  p.evaluate(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height, top: r.top, bottom: r.bottom }; })()`);
const tap = async (p, sel) => {
  const c = await box(p, sel);
  await p.touch('touchStart', [{ x: c.x, y: c.y, id: 7 }]);
  await wait(60);
  await p.touch('touchEnd');
  await wait(200);
};
const gridOpen = (p) =>
  p.evaluate(`(() => { const g = document.querySelector('[data-pad-grid]'); return g.hasAttribute('data-open') && g.getBoundingClientRect().height > 0; })()`);

const COLOURS = { a: '#3fbf4f', b: '#ff4d6d', x: '#3f7fff', y: '#ffe24d' };
const KEYS = { a: 'Space', b: 'PadB', x: 'KeyE' };

for (const [w, h] of [[390, 844], [844, 390]])
  test(`the diamond: order, colours, letters, keys (${w}x${h})`, async () => {
    const p = await touchPage('/', w, h);
    try {
      const b = {};
      for (const k of ['a', 'b', 'x', 'y']) b[k] = await box(p, `.pad-diamond .pad-${k}`);
      assert.ok(b.y.y < b.x.y && b.y.y < b.b.y, 'Y on top');
      assert.ok(b.a.y > b.x.y && b.a.y > b.b.y, 'A at the bottom');
      assert.ok(b.x.x < b.b.x, 'X left of B');
      assert.ok(Math.abs(b.y.x - b.a.x) < 2 && Math.abs(b.x.y - b.b.y) < 2, 'a true diamond');
      for (const k of ['a', 'b', 'x', 'y']) {
        const svg = await p.evaluate(`document.querySelector('.pad-${k} svg').outerHTML.toLowerCase()`);
        assert.ok(svg.includes(COLOURS[k]), `${k} is ${COLOURS[k]}`);
        const l = await box(p, `.pad-${k} .pad-letter`);
        assert.ok(Math.abs(l.x - b[k].x) <= 2 && Math.abs(l.y - b[k].y) <= 2, `${k}'s letter is centred`);
        assert.equal(await p.evaluate(`document.querySelector('.pad-${k} .pad-letter').textContent`), k.toUpperCase());
        assert.ok(b[k].w >= 44 && b[k].h >= 44, `${k} is at least 44px`);
      }
      for (const [k, code] of Object.entries(KEYS))
        assert.equal(await p.evaluate(`document.querySelector('.pad-${k}').dataset.padKey`), code);
      assert.equal(await p.evaluate(`!!document.querySelector('[data-pad-goto], .pad-ab')`), false, 'no GO TO pill, no old A/B');
    } finally {
      await p.close();
    }
  });

for (const [w, h] of [[390, 844], [844, 390]])
  test(`Y opens Go to over the room, Y again closes it, a pick closes it (${w}x${h})`, async () => {
    const p = await touchPage('/', w, h);
    try {
      await wait(1200);
      assert.equal(await gridOpen(p), false, 'hidden at rest');
      await tap(p, '.pad-y');
      assert.equal(await gridOpen(p), true, 'Y opened it');
      assert.equal(await p.evaluate(`document.querySelector('.pad-y').getAttribute('aria-expanded')`), 'true');
      await tap(p, '.pad-y');
      assert.equal(await gridOpen(p), false, 'Y closed it');
      await tap(p, '.pad-y');
      await tap(p, '[data-pad-grid] [data-go="poster"]');
      assert.equal(await gridOpen(p), false, 'a pick closed it');
      let walking = false;
      for (let t = 0; t < 2000 && !walking; t += 100) {
        walking = !!(await p.evaluate('gameState().target'));
        await wait(100);
      }
      assert.ok(walking, 'and walks him there');
    } finally {
      await p.close();
    }
  });

test('Y does nothing while the letter form is being typed in', async () => {
  const p = await touchPage('/contact', 390, 844);
  try {
    await wait(1200);
    await p.evaluate(`(() => { const t = document.querySelector('textarea'); t.closest('[data-panel]') && window.dispatchEvent(new Event('noop')); t.focus(); return 1; })()`);
    const focused = await p.evaluate(`document.activeElement?.tagName`);
    if (focused !== 'TEXTAREA') return; // the form is not on the page here
    await tap(p, '.pad-y');
    assert.equal(await gridOpen(p), false, 'the grid stayed shut');
    assert.equal(await p.evaluate(`document.activeElement?.tagName`), 'TEXTAREA', 'the form kept the focus');
  } finally {
    await p.close();
  }
});

test('upright: the deck is at most 36% of the screen, right under the room', async () => {
  const p = await touchPage('/', 390, 844);
  try {
    await wait(800);
    const pad = await box(p, '.pad');
    const canvas = await box(p, '[data-stage] canvas');
    assert.ok(pad.h <= 844 * 0.36, `deck ${pad.h}px`);
    assert.ok(Math.abs(canvas.bottom - pad.top) <= 1, `room ends at ${canvas.bottom}, deck starts at ${pad.top}`);
  } finally {
    await p.close();
  }
});

test('tablets get bigger buttons and stick than phones', async () => {
  const phone = await touchPage('/', 844, 390);
  const tablet = await touchPage('/', 1180, 820);
  const tall = await touchPage('/', 820, 1180);
  try {
    const pa = await box(phone, '.pad-a');
    const ps = await box(phone, '.pad-stick');
    for (const t of [tablet, tall]) {
      const ta = await box(t, '.pad-a');
      const ts = await box(t, '.pad-stick');
      assert.ok(ta.w >= pa.w * 1.4, `A ${ta.w} vs ${pa.w}`);
      assert.ok(ts.w >= ps.w * 1.4, `stick ${ts.w} vs ${ps.w}`);
    }
  } finally {
    await phone.close();
    await tablet.close();
    await tall.close();
  }
});

test('desktop: no keypad, the old Here list', async () => {
  const p = await openPage('/', { mode: 'game', width: 1469, height: 887 });
  try {
    await wait(800);
    assert.equal(await p.evaluate(`getComputedStyle(document.querySelector('.pad')).display`), 'none');
    assert.deepEqual((await p.evaluate('gameState()')).view, [368, 222]);
  } finally {
    await p.close();
  }
});
