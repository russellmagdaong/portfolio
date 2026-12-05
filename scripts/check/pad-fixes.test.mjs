import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openPage } from './browser.mjs';

// Russell's fixes after playing on his phone (2026-12-05): the mirror fits without scrolling, A
// uses and B jumps, a board too big for the room pops up to read, and the zoom button shows A.

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const phone = (path, size = { width: 390, height: 844 }) => openPage(path, { mode: 'game', touch: true, ...size });
const centre = (p, sel) =>
  p.evaluate(`(() => { const r = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
const tap = async (p, sel) => {
  const c = await centre(p, sel);
  await p.touch('touchStart', [{ ...c, id: 5 }]);
  await wait(60);
  await p.touch('touchEnd');
  await wait(150);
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

for (const size of [{ width: 390, height: 844 }, { width: 844, height: 390 }])
  test(`the mirror fits without scrolling (${size.width}x${size.height})`, async () => {
    const p = await phone('/', size);
    try {
      await p.evaluate(`document.querySelector('[data-pad-grid] [data-go="mirror"]').click()`);
      assert.ok(await until(p, `!!document.querySelector('#mirror[data-open]')`), 'the mirror opened');
      await wait(400);
      const r = await p.evaluate(`(() => {
        const panel = document.querySelector('#mirror');
        const body = panel.querySelector('.gpanel-body');
        const btn = panel.querySelector('.mirror-btn').getBoundingClientRect();
        const box = panel.getBoundingClientRect();
        return { scrolls: body.scrollHeight > body.clientHeight + 1, btnInside: btn.bottom <= box.bottom + 1 && btn.top >= box.top };
      })()`);
      assert.equal(r.scrolls, false, 'the mirror scrolls');
      assert.equal(r.btnInside, true, 'DE-PIXELATE is in view');
    } finally {
      await p.close();
    }
  });

test('A jumps and X is use', async () => {
  const p = await phone('/');
  try {
    assert.equal(await p.evaluate(`document.querySelector('.pad-a').dataset.padKey`), 'Space');
    assert.equal(await p.evaluate(`document.querySelector('.pad-x').dataset.padKey`), 'KeyE');
    const c = await centre(p, '.pad-a');
    await p.touch('touchStart', [{ ...c, id: 2 }]);
    let jumped = false;
    for (let t = 0; t < 400 && !jumped; t += 30) {
      jumped = (await p.evaluate('gameState()')).z > 0;
      await wait(30);
    }
    await p.touch('touchEnd');
    assert.ok(jumped, 'A jumped');
  } finally {
    await p.close();
  }
});

test('the chalkboard too big for the room pops up with A, and A closes it', async () => {
  const p = await phone('/about');
  try {
    await goTo(p, 'about');
    assert.equal(await p.evaluate(`document.querySelector('[data-zoom]').textContent.replace(/\\s+/g, ' ').trim()`), 'A READ');
    await tap(p, '.pad-x');
    assert.ok(await until(p, `!!document.querySelector('.show-home[data-open] [data-show="about"]')`, 3000), 'the chalkboard popped up');
    const r = await p.evaluate(`(() => {
      const s = document.querySelector('[data-stage]').getBoundingClientRect();
      const b = document.querySelector('.show-home[data-open]').getBoundingClientRect();
      return { inside: b.left >= s.left - 1 && b.right <= s.right + 1, text: document.querySelector('.show-home[data-open]').textContent };
    })()`);
    assert.ok(r.inside, 'the popup fits across the screen');
    assert.ok(r.text.includes('Computer Science'), 'the chalkboard text is in the popup');
    await tap(p, '.pad-x');
    assert.ok(await until(p, `!document.documentElement.hasAttribute('data-panel-open')`, 3000), 'A closed it');
    assert.equal(await p.evaluate(`document.querySelector('[data-show="about"]').parentElement.matches('[data-world]')`), true, 'back on the wall');
  } finally {
    await p.close();
  }
});

test('the zoom button shows the A key', async () => {
  const p = await phone('/');
  try {
    await goTo(p, 'poster');
    assert.equal(await p.evaluate(`document.querySelector('[data-zoom] kbd.pad-cap')?.textContent`), 'A');
    assert.equal(await p.evaluate(`document.querySelector('[data-zoom]').textContent.replace(/\\s+/g, ' ').trim()`), 'A ZOOM IN');
    assert.equal(await panelOpen(p), false);
  } finally {
    await p.close();
  }
});
