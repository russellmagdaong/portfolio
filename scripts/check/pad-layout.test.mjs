import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openPage } from './browser.mjs';

// Which keypad layout a screen gets (src/game/device.ts): the upright deck, the handheld grips, or
// none on a fine pointer, whatever the window's size.
const cases = [
  ['phone upright', { width: 390, height: 844, touch: true }, 'upright'],
  ['phone sideways', { width: 844, height: 390, touch: true }, 'handheld'],
  ['tablet sideways', { width: 1180, height: 820, touch: true }, 'handheld'],
  ['tablet upright', { width: 820, height: 1180, touch: true }, 'upright'],
  ['desktop', { width: 1469, height: 887 }, undefined],
  ['narrow desktop window', { width: 390, height: 844 }, undefined],
];

for (const [name, opts, want] of cases)
  test(`pad layout: ${name}`, async () => {
    const page = await openPage('/', { mode: 'game', ...opts });
    try {
      assert.equal(await page.evaluate('document.documentElement.dataset.pad'), want);
    } finally {
      await page.close();
    }
  });
