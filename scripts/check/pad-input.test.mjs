import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { openPage } from './browser.mjs';

// The keypad presses the game's own keys (src/game/input.ts), and the stick's push picks which
// (src/game/stick.ts): a dead zone, a short push walks, a full push runs, up/down need a firm push.
let page;
before(async () => (page = await openPage('/', { mode: 'game' })));
after(async () => page?.close());

const keys = (dx, dy) => page.evaluate(`import('/src/game/stick.ts').then((m) => m.stickKeys(${dx}, ${dy}, 40))`);

test('stick: centre is nothing', async () => assert.deepEqual(await keys(5, 5), []));
test('stick: a short push right walks', async () => assert.deepEqual((await keys(15, 0)).sort(), ['ArrowRight', 'ShiftLeft']));
test('stick: a full push right runs', async () => assert.deepEqual(await keys(40, 0), ['ArrowRight']));
test('stick: mostly-right with a little down stays horizontal', async () => assert.deepEqual(await keys(38, 12), ['ArrowRight']));
test('stick: a firm push up', async () => assert.deepEqual(await keys(0, -30), ['ArrowUp']));

test('pressKey jumps him', async () => {
  // The page's own copy of the module: after an edit the dev server serves it as input.ts?t=...,
  // and a plain import would be a second copy the game never listens to.
  const z = await page.evaluate(`import(performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/src/game/input.ts')) ?? '/src/game/input.ts').then(async (m) => {
    m.pressKey('Space');
    await new Promise((r) => setTimeout(r, 120));
    m.releaseKey('Space');
    return gameState().z;
  })`);
  assert.ok(z > 0, `he is in the air (z = ${z})`);
});
