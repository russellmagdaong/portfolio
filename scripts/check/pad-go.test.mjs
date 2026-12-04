import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openPage } from './browser.mjs';

// Quick access on the keypad: a button for every board and thing in each room, in the order they
// stand, walking him there (src/game/scene.ts). Desktop keeps its own Here list.

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const phone = (path) => openPage(path, { mode: 'game', width: 390, height: 844, touch: true });
const names = (p) => p.evaluate(`[...document.querySelectorAll('[data-pad-grid] .pad-go-btn')].map((b) => b.textContent.trim())`);
const arrive = async (p) => {
  await wait(300);
  for (let t = 0; t < 8000; t += 100) {
    if (!(await p.evaluate('gameState().target'))) return p.evaluate('gameState()');
    await wait(100);
  }
  throw new Error('he never got there');
};

const labels = {
  '/': ['Corkboard', 'Mirror', 'Poster', 'PC', 'Hobbies'],
  '/about': ['About', 'Profile', 'Thesis'],
  '/tools': ['Games', 'Web', 'Backend', 'Also'],
  '/credentials': ['Awards', 'Certs', 'CTFs', 'Hackathons', 'Academic'],
  '/contact': ['Socials', 'Write a letter', 'Testimonials'],
};
for (const [path, want] of Object.entries(labels))
  test(`quick access on ${path}`, async () => {
    const p = await phone(path);
    try {
      assert.deepEqual(await names(p), want);
    } finally {
      await p.close();
    }
  });

test('Hobbies walks him among the props and stops', async () => {
  const p = await phone('/');
  try {
    await p.evaluate(`document.querySelector('[data-pad-grid] [data-go="hobbies"]').click()`);
    const s = await arrive(p);
    assert.ok(s.x >= 434 && s.x <= 554, `he stands at ${s.x}`);
    assert.equal(await p.evaluate(`document.documentElement.hasAttribute('data-panel-open')`), false);
  } finally {
    await p.close();
  }
});

test('Poster walks to the poster and opens nothing', async () => {
  const p = await phone('/');
  try {
    await p.evaluate(`document.querySelector('[data-pad-grid] [data-go="poster"]').click()`);
    const s = await arrive(p);
    assert.ok(Math.abs(s.x - (214 + 48)) <= 12, `he stands at ${s.x}`);
    assert.equal(await p.evaluate(`document.documentElement.hasAttribute('data-panel-open')`), false);
  } finally {
    await p.close();
  }
});

test('Mirror still opens the mirror', async () => {
  const p = await phone('/');
  try {
    await p.evaluate(`document.querySelector('[data-pad-grid] [data-go="mirror"]').click()`);
    let open = false;
    for (let t = 0; t < 8000 && !open; t += 100) {
      open = await p.evaluate(`document.documentElement.hasAttribute('data-panel-open')`);
      await wait(100);
    }
    assert.equal(open, true, 'the mirror opened');
  } finally {
    await p.close();
  }
});

test('desktop keeps its Here list', async () => {
  const p = await openPage('/', { mode: 'game' });
  try {
    assert.deepEqual(await p.evaluate(`[...document.querySelectorAll('.here-btn')].map((b) => b.textContent.trim())`), ['Mirror: de-pixelate me']);
  } finally {
    await p.close();
  }
});
