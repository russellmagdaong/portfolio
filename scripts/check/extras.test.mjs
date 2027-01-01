import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BASE, openPage } from './browser.mjs';

// The stamps (src/game/stamps.ts), the sound switch (src/game/sound.ts), the phone's top bar, the
// first text screen and the sitemap.

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

test('going into places collects their stamps, and the last one shows the thanks', async () => {
  const p = await openPage('/projects', { mode: 'game' });
  try {
    const state = () => p.evaluate(`({ count: document.querySelector('.hud [data-stamp-count]').textContent, got: [...document.querySelectorAll('[data-stamp][data-got]')].map((e) => e.dataset.stamp), done: !document.querySelector('[data-stamps-done]').hidden })`);
    assert.deepEqual(await state(), { count: '1/6', got: ['arcade'], done: false });
    await p.navigate(`${BASE}/map`);
    await wait(400);
    assert.equal((await state()).count, '1/6', 'the street itself has none');
    await p.evaluate(`localStorage.setItem('stamps', '["home","school","arcade","store","trophy-shop"]'), 1`);
    await p.navigate(`${BASE}/contact`);
    await wait(400);
    const end = await state();
    assert.equal(end.count, '6/6');
    assert.equal(end.done, true);
  } finally {
    await p.close();
  }
});

test('the text version collects no stamps', async () => {
  const p = await openPage('/projects', { mode: 'text' });
  try {
    assert.equal(await p.evaluate(`localStorage.getItem('stamps')`), null);
  } finally {
    await p.close();
  }
});

test('sound is off until asked for, and the switch is remembered', async () => {
  const p = await openPage('/projects', { mode: 'game' });
  try {
    await p.evaluate(`window.made = 0; window.last = null; const A = AudioContext; window.AudioContext = class extends A { constructor() { super(); window.made++; window.last = this; } }; 1`);
    const pressed = () => p.evaluate(`document.querySelector('.hud [data-sound]').getAttribute('aria-pressed')`);
    const click = () => p.evaluate(`document.querySelector('.hud [data-sound]').click(), new Promise((r) => setTimeout(r, 300))`);
    assert.equal(await pressed(), 'false');
    assert.equal(await p.evaluate('made'), 0, 'nothing is made before it is asked for');
    await click();
    assert.equal(await pressed(), 'true');
    assert.equal(await p.evaluate('made'), 1);
    assert.equal(await p.evaluate(`localStorage.getItem('sound')`), 'on');
    await click();
    assert.equal(await pressed(), 'false');
    assert.equal(await p.evaluate('last.state'), 'suspended');
  } finally {
    await p.close();
  }
});

test("a phone's top bar keeps every button on the screen", async () => {
  const p = await openPage('/', { mode: 'game', width: 390, height: 844, touch: true });
  try {
    for (const w of [360, 390, 430]) {
      await p.resize(w, 844);
      for (const path of ['/', '/credentials']) {
        await p.navigate(BASE + path);
        const right = await p.evaluate(`Math.max(...[...document.querySelectorAll('.hud-top .hud-btn')].map((e) => e.getBoundingClientRect().right))`);
        assert.ok(right > 0 && right <= w - 8, `${path} at ${w}: ends at ${right}`);
      }
    }
  } finally {
    await p.close();
  }
});

test('the first text screen leads to the projects and the contact form', async () => {
  const p = await openPage('/', { mode: 'text' });
  try {
    const r = await p.evaluate(`[...document.querySelectorAll('.t-front-cta a')].map((a) => ({ href: a.getAttribute('href'), seen: a.getBoundingClientRect().bottom <= innerHeight }))`);
    for (const href of ['#sec-projects', '#sec-contact']) assert.ok(r.find((a) => a.href === href)?.seen, href);
  } finally {
    await p.close();
  }
});

test('the sitemap lists every page', async () => {
  const xml = await (await fetch(`${BASE}/sitemap.xml`)).text();
  assert.equal(xml.match(/<loc>/g)?.length, 7);
});
