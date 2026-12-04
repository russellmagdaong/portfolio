import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openPage } from './browser.mjs';

// The keypad on screen (src/components/game/Pad.astro, src/styles/pad.css): a steel deck under the
// room on a phone held upright, grips either side of it on its side, nothing with a mouse.

const box = (sel) => `(() => { const el = document.querySelector(${JSON.stringify(sel)}); if (!el) return null; const r = el.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height }; })()`;
const shown = (sel) => `(() => { const el = document.querySelector(${JSON.stringify(sel)}); return !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden'; })()`;

test('phone upright: the deck shows, is at most 36% of the height, and its grid does not scroll', async () => {
  const p = await openPage('/', { mode: 'game', width: 390, height: 844, touch: true });
  try {
    const r = await p.evaluate(`(() => {
      const pad = document.querySelector('[data-pad-root]');
      const g = pad.querySelector('[data-pad-grid]');
      return {
        h: pad.getBoundingClientRect().height,
        cols: getComputedStyle(g).gridTemplateColumns.split(' ').length,
        scrolls: g.scrollHeight > g.clientHeight + 1 || g.scrollWidth > g.clientWidth + 1,
        here: (() => { const el = document.querySelector('.here'); return !!el && el.getClientRects().length > 0; })(),
      };
    })()`);
    assert.ok(r.h > 0 && r.h <= 844 * 0.36, `deck is ${r.h}px`);
    assert.equal(r.cols, 3);
    assert.equal(r.scrolls, false);
    assert.equal(r.here, false, 'the old list under the room is gone');
    assert.equal(await p.evaluate(shown('.hud-bottom')), false, 'no Back to street button in the room');
    assert.equal(await p.evaluate(shown('.hud-text')), false, 'Change UI lives on the deck');
    const stage = await p.evaluate(box('[data-stage]'));
    const pad = await p.evaluate(box('[data-pad-root]'));
    assert.ok(pad.top >= stage.bottom - 1, 'the deck is under the room');
    const dock = await p.evaluate(box('.dock'));
    assert.ok(dock.bottom <= stage.bottom + 1, 'what is left of the dock (open panels) lies over the room, not under it');
    assert.equal(await p.evaluate(shown('[data-pad-goto]')), false, 'no GO TO upright: the grid is always there');
  } finally {
    await p.close();
  }
});

test('phone sideways: grips either side of the room, GO TO closed', async () => {
  const p = await openPage('/', { mode: 'game', width: 844, height: 390, touch: true });
  try {
    const stage = await p.evaluate(box('[data-stage]'));
    const left = await p.evaluate(box('.pad-left'));
    const right = await p.evaluate(box('.pad-right'));
    assert.ok(left.right <= stage.left + 1, `left grip ends at ${left.right}, room starts at ${stage.left}`);
    assert.ok(right.left >= stage.right - 1, `right grip starts at ${right.left}, room ends at ${stage.right}`);
    assert.equal(await p.evaluate(shown('[data-pad-grid]')), false, 'the grid waits behind GO TO');
    assert.equal(await p.evaluate(shown('[data-pad-goto]')), true);
    assert.equal(await p.evaluate(shown('.pad-stick')), true);
  } finally {
    await p.close();
  }
});

test('tablet sideways: the same grips, a little bigger', async () => {
  const p = await openPage('/', { mode: 'game', width: 1180, height: 820, touch: true });
  try {
    const stage = await p.evaluate(box('[data-stage]'));
    const left = await p.evaluate(box('.pad-left'));
    assert.ok(left.right <= stage.left + 1);
    assert.ok(left.width >= 104);
  } finally {
    await p.close();
  }
});

test('A and B letters are centred in their buttons', async () => {
  const p = await openPage('/', { mode: 'game', width: 390, height: 844, touch: true });
  try {
    const r = await p.evaluate(`[...document.querySelectorAll('.pad-btn')].map((b) => {
      const s = b.querySelector('svg').getBoundingClientRect();
      const t = b.querySelector('.pad-letter').getBoundingClientRect();
      return { dx: Math.abs(s.left + s.width / 2 - (t.left + t.width / 2)), dy: Math.abs(s.top + s.height / 2 - (t.top + t.height / 2)) };
    })`);
    assert.equal(r.length, 2);
    for (const c of r) {
      assert.ok(c.dx <= 2, `off by ${c.dx}px across`);
      assert.ok(c.dy <= 2, `off by ${c.dy}px down`);
    }
  } finally {
    await p.close();
  }
});

test('the keypad is steel, and its controls are big enough for thumbs', async () => {
  const p = await openPage('/', { mode: 'game', width: 390, height: 844, touch: true });
  try {
    assert.equal(await p.evaluate(`getComputedStyle(document.querySelector('[data-pad-root]')).backgroundColor`), 'rgb(26, 25, 38)');
    const stick = await p.evaluate(box('.pad-stick'));
    assert.ok(stick.width >= 96, `stick is ${stick.width}px`);
    const small = await p.evaluate(`[...document.querySelectorAll('[data-pad-root] button')].filter((b) => b.getClientRects().length && (b.getBoundingClientRect().height < 44 || b.getBoundingClientRect().width < 44)).map((b) => b.textContent.trim())`);
    assert.deepEqual(small, []);
  } finally {
    await p.close();
  }
});

test('upright: an open panel sits over the room, not over the deck', async () => {
  const p = await openPage('/', { mode: 'game', width: 390, height: 844, touch: true });
  try {
    await p.evaluate(`document.querySelector('[data-pad-grid] [data-go="mirror"]').click()`);
    for (let i = 0; i < 60 && !(await p.evaluate(`document.documentElement.hasAttribute('data-panel-open')`)); i++) await new Promise((r) => setTimeout(r, 100));
    const panel = await p.evaluate(box('.gpanel[data-open]'));
    const pad = await p.evaluate(box('[data-pad-root]'));
    assert.ok(panel, 'the mirror opened');
    assert.ok(panel.bottom <= pad.top + 1, `panel ends at ${panel.bottom}, deck starts at ${pad.top}`);
  } finally {
    await p.close();
  }
});

test('desktop has no keypad', async () => {
  for (const [width, height] of [[1469, 887], [390, 844]]) {
    const p = await openPage('/', { mode: 'game', width, height });
    try {
      assert.equal(await p.evaluate(shown('[data-pad-root]')), false, `no keypad at ${width}x${height}`);
      if (width > 1000) assert.equal(await p.evaluate(shown('.hud-text')), true, 'Change UI stays in the HUD');
    } finally {
      await p.close();
    }
  }
});
