import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openPage } from './browser.mjs';

// ZOOM IN with the keypad (src/game/scene.ts, src/game/view.ts): at a board a button brings it up
// close enough to read comfortably; B, moving, or going somewhere else puts the room back.

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const centre = (p, sel) =>
  p.evaluate(`(() => { const r = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
const tap = async (p, sel) => {
  const c = await centre(p, sel);
  await p.touch('touchStart', [{ ...c, id: 5 }]);
  await wait(60);
  await p.touch('touchEnd');
  await wait(120);
};
const zoom = async (p) => (await p.evaluate('gameState()')).zoom;
const zoomShown = (p) => p.evaluate(`(() => { const b = document.querySelector('[data-zoom]'); return !!b && !b.hidden && b.getClientRects().length > 0 ? b.textContent.trim() : null; })()`);
/** Opens '/' and walks him to the poster with its quick-access button. */
const atPoster = async (opts = {}) => {
  const p = await openPage('/', { mode: 'game', width: 390, height: 844, touch: true, ...opts });
  await p.evaluate(`document.querySelector('[data-pad-grid] [data-go="poster"]').click()`);
  for (let t = 0; t < 8000; t += 100) {
    await wait(100);
    if (t > 300 && !(await p.evaluate('gameState().target'))) break;
  }
  await wait(200);
  return p;
};
const posterFill = (p) =>
  p.evaluate(`(() => {
    const s = document.querySelector('[data-stage]').getBoundingClientRect();
    const b = document.querySelector('[data-show="poster"]').getBoundingClientRect();
    return { fill: b.width / s.width, off: Math.abs(b.left + b.width / 2 - (s.left + s.width / 2)) / s.width };
  })()`);

test('in front of the poster, ZOOM IN shows', async () => {
  const p = await atPoster();
  try {
    assert.equal(await zoomShown(p), 'X ZOOM IN');
  } finally {
    await p.close();
  }
});

test('the X cap on ZOOM IN is the X button itself, with a black letter, like every prompt', async () => {
  const p = await atPoster();
  try {
    const cap = await p.evaluate(`(() => {
      const cap = document.querySelector('[data-zoom] kbd.pad-cap');
      const art = (svg) => svg && svg.getAttribute('viewBox') + svg.innerHTML;
      return { same: art(cap.querySelector('svg')) === art(document.querySelector('.pad-btn.pad-x svg')), ink: getComputedStyle(cap.querySelector('span')).color, round: getComputedStyle(cap).borderRadius };
    })()`);
    assert.deepEqual(cap, { same: true, ink: 'rgb(13, 11, 26)', round: '0px' });
  } finally {
    await p.close();
  }
});

test('the ZOOM IN plate is not redrawn every frame while he stands there', async () => {
  const p = await atPoster();
  try {
    await p.evaluate(`window.__zoomWrites = 0; new MutationObserver((m) => (window.__zoomWrites += m.length)).observe(document.querySelector('[data-zoom]'), { childList: true })`);
    await wait(600);
    assert.equal(await p.evaluate('window.__zoomWrites'), 0);
  } finally {
    await p.close();
  }
});

test('ZOOM IN enlarges the board until it fills most of the width', async () => {
  const p = await atPoster();
  try {
    await tap(p, '[data-zoom]');
    await wait(200);
    assert.ok((await zoom(p)) >= 1, 'zoomed in');
    const { fill, off } = await posterFill(p);
    assert.ok(fill >= 0.7, `poster is ${Math.round(fill * 100)}% of the width`);
    assert.ok(off <= 0.1, `poster is ${Math.round(off * 100)}% off centre`);
    assert.equal(await zoomShown(p), 'X ZOOM OUT');
  } finally {
    await p.close();
  }
});

test('A zooms back out', async () => {
  const p = await atPoster();
  try {
    await tap(p, '[data-zoom]');
    assert.ok((await zoom(p)) >= 1);
    await tap(p, '.pad-x');
    assert.equal(await zoom(p), 0);
  } finally {
    await p.close();
  }
});

test('A at a board zooms in', async () => {
  const p = await atPoster();
  try {
    await tap(p, '.pad-x');
    assert.ok((await zoom(p)) >= 1);
  } finally {
    await p.close();
  }
});

test('moving zooms out', async () => {
  const p = await atPoster();
  try {
    await tap(p, '[data-zoom]');
    assert.ok((await zoom(p)) >= 1);
    const c = await centre(p, '.pad-stick');
    await p.touch('touchStart', [{ ...c, id: 1 }]);
    await p.touch('touchMove', [{ x: c.x + 45, y: c.y, id: 1 }]);
    await wait(150);
    await p.touch('touchEnd');
    assert.equal(await zoom(p), 0);
  } finally {
    await p.close();
  }
});

test('quick access while zoomed zooms out', async () => {
  const p = await atPoster();
  try {
    await tap(p, '[data-zoom]');
    assert.ok((await zoom(p)) >= 1);
    await p.evaluate(`document.querySelector('[data-pad-grid] [data-go="pc"]').click()`);
    const s = await p.evaluate('gameState()');
    assert.equal(s.zoom, 0);
    assert.ok(s.target, 'he is still on his way');
  } finally {
    await p.close();
  }
});

test('no ZOOM IN on desktop', async () => {
  const p = await openPage('/', { mode: 'game', width: 1469, height: 887 });
  try {
    await p.evaluate(`document.querySelector('[data-zoom]') && gamePut(262, gameState().y)`);
    await wait(300);
    assert.equal(await zoomShown(p), null);
  } finally {
    await p.close();
  }
});

test('reduced motion: zoom is instant', async () => {
  const p = await atPoster({ reducedMotion: true });
  try {
    await p.evaluate(`document.querySelector('[data-zoom]').click()`);
    await wait(50);
    assert.ok((await zoom(p)) >= 1);
    const { off } = await posterFill(p);
    assert.ok(off <= 0.1, `poster is ${Math.round(off * 100)}% off centre`);
  } finally {
    await p.close();
  }
});

test('a zoomed board stays inside the room, and a board too big to zoom offers no ZOOM IN', async () => {
  for (const [path, id] of [['/about', 'about'], ['/about', 'profile'], ['/credentials', 'certs-ctfs']]) {
    const p = await openPage(path, { mode: 'game', width: 390, height: 844, touch: true });
    try {
      await p.evaluate(`document.querySelector('[data-pad-grid] [data-go="${id}"]').click()`);
      for (let t = 0; t < 8000; t += 100) {
        await wait(100);
        if (t > 300 && !(await p.evaluate('gameState().target'))) break;
      }
      await wait(200);
      if ((await zoomShown(p)) === null) continue;
      await p.evaluate(`document.querySelector('[data-zoom]').click()`);
      await wait(200);
      const inside = await p.evaluate(`(() => {
        const s = document.querySelector('[data-stage]').getBoundingClientRect();
        const b = document.querySelector('[data-show="${id}"]').getBoundingClientRect();
        return b.left >= s.left - 1 && b.right <= s.right + 1 && b.top >= s.top - 1 && b.bottom <= s.bottom + 1;
      })()`);
      assert.ok(inside, `${path} ${id} fits the room zoomed`);
    } finally {
      await p.close();
    }
  }
});
