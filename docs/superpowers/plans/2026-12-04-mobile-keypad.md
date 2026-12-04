# Mobile Keypad Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** On touch screens the game shows its content in the room (never blank boards), is played with a pixel-art keypad (stick, A, B, quick-access grid), and lets the player ZOOM IN on a board to read it.

**Architecture:** A keypad (`Pad.astro` + `src/game/pad.ts`) presses the game's existing keys through new `pressKey`/`releaseKey` in `src/game/input.ts`, so `scene.ts`/`hub.ts` movement is unchanged. Which layout shows (upright deck, handheld grips, or none) comes from one place, `src/game/device.ts`, mirrored by CSS media queries in `src/styles/pad.css`. Zoom is a whole-number change to `View.scale` (`src/game/view.ts`), so pixels stay crisp and in-world boards follow.

**Tech Stack:** Astro 7, TypeScript, plain CSS (Tailwind present but the game styles are plain CSS), canvas 2D. Checks: `npm run check` (node:test driving headless Edge against the running dev server, `scripts/check/browser.mjs`).

**Spec:** `docs/superpowers/specs/2026-12-04-mobile-keypad-design.md`

## Global Constraints

- The keypad shows only with `(pointer: coarse)`. Desktop (fine pointer) plays exactly as now, at any window size, including the narrow-window dock layout.
- Upright layout = `(pointer: coarse) and (orientation: portrait) and (max-width: 820px)`. Every other coarse-pointer screen (phone or tablet on its side, wider upright tablet) = handheld layout.
- Keypad look: steel HUD plate `#1a1926`, top edge `#3a3545`, bottom `#0d0b1a`, rivets; stick knob `#ff4d6d` / rim `#a3203f` / lit `#ffb3c1` in a dark well; A `#ffe24d` (rim `#b39a1e`, lit `#fff6b3`); B `#ff4d6d`; letters centred; labels in `var(--font-pixel)` (Jersey 10). Hard pixel edges, no rounded/glossy/gradient UI, no glows.
- Upright deck at most a third of the viewport height (check: ≤ 36%).
- Quick access never scrolls: a 3-column grid (upright, and the GO TO panel sideways).
- Boards are never blank on a touch screen; ZOOM IN only enlarges.
- Zoom changes `View.scale` by whole numbers only; never a CSS transform on the stage.
- Reduced motion: stick spring-back and zoom are instant.
- Deck and grips stay inside `env(safe-area-inset-*)`.
- No `Co-Authored-By` or "Generated with" lines in commits.
- Russell's hand-made art files (`art/*.aseprite`) are not touched; keypad art is SVG drawn in code.

## Review Focus

1. **Two fingers at once** (stick held while tapping A): he must keep running and jump. → Task 4 test `stick held and A pressed together`.
2. **Rotating the phone mid-game** (upright → sideways): the layout switches, boards stay in the room, no key stays stuck down. → Task 6 test `rotating keeps boards in the room and releases keys`.
3. **Zoomed in, then a quick-access tap or HOME**: zoom must end first, never leaving the view stuck at a big scale on the street. → Task 7 test `quick access while zoomed zooms out`.
4. **A panel open (mirror, a project) while using the stick**: moving away closes it as on desktop; the stick must not type into the letter form. → Task 4 test `pad keys do not reach the letter form`.
5. **Desktop untouched**: no keypad, same HUD, same scale at 1469×887 and in a narrow fine-pointer window. → Task 3 test `desktop has no keypad`, Task 6 test `desktop scale unchanged`.

---

### Task 0: Branch

- [ ] **Step 1:** `git switch -c mobile-keypad` (main has unrelated uncommitted work: `src/pages/index.astro`, `src/styles/game.css`, the TV/jeep changes; leave it as is, do not stage it in this plan's commits — stage only the files each task names).

### Task 1: Touch pages in the checks, and the layout decision

**Files:**
- Modify: `scripts/check/browser.mjs` (`openPage` options)
- Create: `src/game/device.ts`
- Test: `scripts/check/pad-layout.test.mjs`

**Interfaces:**
- Produces: `openPage(path, { ..., touch?: boolean })` — `touch: true` sets `mobile: true`, `deviceScaleFactor: 3`, `Emulation.setTouchEmulationEnabled({ enabled: true, maxTouchPoints: 5 })` before navigating, so `(pointer: coarse)` and `(hover: none)` match.
- Produces: `export type PadLayout = 'upright' | 'handheld' | null;` `export function padLayout(): PadLayout;` `export function onPadLayout(fn: (l: PadLayout) => void): void;` in `src/game/device.ts`; also sets `document.documentElement.dataset.pad` to `upright`/`handheld` (removed when null) on load and on change.

- [ ] **Step 1: Write the failing test** `scripts/check/pad-layout.test.mjs`:

```js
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
    try { assert.equal(await page.evaluate('document.documentElement.dataset.pad'), want); }
    finally { await page.close(); }
  });
```

- [ ] **Step 2:** Run `node --test scripts/check/pad-layout.test.mjs` (dev server running). Expected: FAIL (`dataset.pad` undefined everywhere).
- [ ] **Step 3:** Add the `touch` option to `openPage`; implement `src/game/device.ts` with `matchMedia` for the two queries in Global Constraints; import it for its side effect at the top of `src/game/main.ts`.
- [ ] **Step 4:** Run the test. Expected: PASS (6 tests).
- [ ] **Step 5:** Commit `scripts/check/browser.mjs src/game/device.ts src/game/main.ts scripts/check/pad-layout.test.mjs` — "Decide the keypad layout from the screen: upright deck, handheld, or none".

### Task 2: Keys the keypad can press, and the stick's mapping

**Files:**
- Modify: `src/game/input.ts`
- Create: `src/game/stick.ts` (no imports, pure)
- Test: `scripts/check/pad-input.test.mjs`

**Interfaces:**
- Produces in `input.ts`: `export function pressKey(code: string): void` (runs `onPress` listeners with `(code, { pad: true })` unless already held, then adds to `held`; widen `type Press` here to `(code: string, event: KeyboardEvent | { pad: true }) => void`); `export function releaseKey(code: string): void`. Both respect the same guards as `keydown` (not while `document.querySelector('dialog[open]')`). `releaseAll()` already clears `held`; keypad keys share it.
- Produces in `stick.ts`: `export function stickKeys(dx: number, dy: number, radius: number): string[]` — returns key codes from `KEYS` values, written as literals: `'ArrowLeft' | 'ArrowRight' | 'ArrowUp' | 'ArrowDown' | 'ShiftLeft'`. Rules: distance < 0.25·radius → `[]`; horizontal when |dx| ≥ 0.25·radius; vertical when |dy| ≥ 0.5·radius (stairs and depth need a deliberate push); add `'ShiftLeft'` (walk) when the push is under 0.6·radius.

- [ ] **Step 1: Write the failing test** (the dev server serves TS modules, so the page imports them):

```js
const keys = (dx, dy) => page.evaluate(`import('/src/game/stick.ts').then((m) => m.stickKeys(${dx}, ${dy}, 40))`);
test('stick: centre is nothing', async () => assert.deepEqual(await keys(5, 5), []));
test('stick: a short push right walks', async () => assert.deepEqual((await keys(15, 0)).sort(), ['ArrowRight', 'ShiftLeft']));
test('stick: a full push right runs', async () => assert.deepEqual(await keys(40, 0), ['ArrowRight']));
test('stick: mostly-right with a little down stays horizontal', async () => assert.deepEqual(await keys(38, 12), ['ArrowRight']));
test('stick: a firm push up', async () => assert.deepEqual(await keys(0, -30), ['ArrowUp']));
test('pressKey jumps him', async () => {
  const z = await page.evaluate(`import('/src/game/input.ts').then(async (m) => { m.pressKey('Space'); await new Promise((r) => setTimeout(r, 120)); m.releaseKey('Space'); return gameState().z; })`);
  assert.ok(z > 0, 'he is in the air');
});
```
(`page = openPage('/', { mode: 'game' })` in `before`.)

- [ ] **Step 2:** Run it. Expected: FAIL (`stickKeys` / `pressKey` not exported).
- [ ] **Step 3:** Implement `pressKey`/`releaseKey` in `input.ts` (factor the shared listener call out of the `keydown` handler) and `stickKeys` in `stick.ts`.
- [ ] **Step 4:** Run it. Expected: PASS.
- [ ] **Step 5:** Commit `src/game/input.ts src/game/stick.ts scripts/check/pad-input.test.mjs` — "Let on-screen controls press the game's keys".

### Task 3: The keypad on screen (markup, pixel art, both layouts)

**Files:**
- Create: `src/components/game/pixel.ts` (build-time SVG of pixel discs and pills)
- Create: `src/components/game/Pad.astro`
- Create: `src/styles/pad.css`
- Modify: `src/layouts/Game.astro` (render `<Pad here={here} kind={config.kind} />` after `.stage` inside `.shell`; import `pad.css`)
- Modify: `src/styles/game.css` (wrap the upright dock block at line ~719 and the in-scene `.hud-bottom` / `.hud-text` / `.dock` rules so they apply only when `html:not([data-pad])`)
- Test: `scripts/check/pad-look.test.mjs`

**Interfaces:**
- Produces in `pixel.ts`: `export function discSvg(d: number, colours: { fill: string; rim: string; lit: string; edge?: string }, scale: number): string` and `export function pillSvg(w: number, h: number, scale: number): string` — `<svg shape-rendering="crispEdges">` of 1-art-px rects (merged runs), same disc rule as the mockup (`.superpowers/brainstorm/867-1796393840/content/keypad-steel-v4.html`): outline at r−1, dark rim on the lower part (`dy > 0.45r`), lit arc top-left.
- Produces in `Pad.astro` (all `data-` hooks Task 4 binds):
  - root `<div class="pad" data-pad-root role="group" aria-label="Game controls">`
  - `<div class="pad-go" data-pad-grid>` with one `<button type="button" class="pad-go-btn" data-go={id} data-go-to={spots?.join(',')}>{label}</button>` per `here` item (`data-go` keeps today's wiring in `scene.ts:400` / `hub.ts:341` working)
  - `<div class="pad-stick" data-pad-stick><span class="pad-knob" data-pad-knob /></div>` (well = `discSvg(26, …)`, knob = `discSvg(14, …)`)
  - `<button class="pad-btn pad-a" data-pad-key="Space" aria-label="Jump">A</button>`, `<button class="pad-btn pad-b" data-pad-key="KeyE" aria-label="Use">B</button>`
  - pills: `<button data-pad-key="Escape" class="pad-pill">{kind === 'hub' ? 'HOME' : 'STREET'}</button>`, `<button data-change-ui class="pad-pill">CHANGE UI</button>`, and (handheld only, CSS-hidden upright) `<button data-pad-goto class="pad-pill" aria-expanded="false">GO TO</button>`
- `here` items gain an optional `spots?: string[]` (Game.astro `Props`).

**Layout rules (pad.css):**
- `html:not([data-pad]) .pad { display: none }`.
- Upright (`html[data-pad="upright"]`): `.shell` grid rows `auto minmax(0,1fr) auto` → HUD (stays in stage), stage, pad. Pad: grid `[go] [stick | pills | B A]`; `.pad-go` `grid-template-columns: repeat(3, 1fr)`, no overflow. Hide `.dock`, `.hud-bottom`, `.hud-text`, `.dock-switch`, `.here`.
- Handheld (`html[data-pad="handheld"]`): `.shell` columns `var(--grip) minmax(0,1fr) var(--grip)` with `--grip: clamp(104px, 14vw, 180px)` (grows on tablets, same arrangement); left grip: GO TO + STREET/HOME pills on top, stick at the bottom; right grip: CHANGE UI pill on top, B/A at the bottom. `.pad-go` becomes a panel over the stage (`position: fixed`, inset to the stage's box, `hidden` until GO TO), same 3 columns.
- Controls sized for thumbs: stick well ≥ 96px, A/B ≥ 56px, every tap target ≥ 44px.
- Panels (mirror, a project, the letter form) on pad layouts: `.panels` sits over the stage's box (upright: between the HUD and the deck; handheld: between the grips), scrolling inside itself; the deck stays visible and usable under/beside it.
- Padding from `env(safe-area-inset-left/right/bottom)` on the deck and grips.

- [ ] **Step 1: Write the failing test** `scripts/check/pad-look.test.mjs`:

```js
test('phone upright: the deck shows, is at most 36% of the height, and its grid does not scroll', async () => {
  const p = await openPage('/', { mode: 'game', width: 390, height: 844, touch: true });
  try {
    const r = await p.evaluate(`(() => { const pad = document.querySelector('[data-pad-root]'); const g = pad.querySelector('[data-pad-grid]');
      return { h: pad.getBoundingClientRect().height, cols: getComputedStyle(g).gridTemplateColumns.split(' ').length,
        scrolls: g.scrollHeight > g.clientHeight + 1 || g.scrollWidth > g.clientWidth + 1,
        dock: getComputedStyle(document.querySelector('.dock')).display, back: !!document.querySelector('.hud-bottom')?.offsetParent }; })()`);
    assert.ok(r.h <= 844 * 0.36, `deck is ${r.h}px`);
    assert.equal(r.cols, 3); assert.equal(r.scrolls, false); assert.equal(r.dock, 'none'); assert.equal(r.back, false);
  } finally { await p.close(); }
});
test('phone sideways: grips either side of the room, GO TO closed', async () => { /* left grip right edge ≤ stage left; right grip left edge ≥ stage right; [data-pad-grid] hidden */ });
test('A and B letters are centred in their buttons', async () => { /* text box centre within 2px of the svg centre, both axes */ });
test('the keypad is steel', async () => { /* .pad background-color rgb(26, 25, 38) */ });
test('upright: an open panel sits over the room, not over the deck', async () => { /* tap Mirror, wait for the panel: its box is inside the stage's box and the deck's top ≥ the panel's bottom */ });
test('desktop has no keypad', async () => { /* 1469×887 and 390×844 without touch: [data-pad-root] display none; .hud-text visible at 1469 */ });
```

- [ ] **Step 2:** Run it. Expected: FAIL (no `[data-pad-root]`).
- [ ] **Step 3:** Implement `pixel.ts`, `Pad.astro`, `pad.css`, the Game.astro and game.css changes above.
- [ ] **Step 4:** Run it, plus `node --test scripts/check/hud.test.mjs` (HUD unchanged on desktop). Expected: PASS. Screenshot 390×844 and 844×390 (`page.screenshot('pad-upright')`, `'pad-handheld'`) and compare with the mockups.
- [ ] **Step 5:** Commit the files above — "Draw the keypad: steel deck upright, handheld grips on its side".

### Task 4: Make the keypad play

**Files:**
- Create: `src/game/pad.ts`
- Modify: `src/game/main.ts` (call `bindPad()` after the game starts)
- Test: `scripts/check/pad-play.test.mjs`

**Interfaces:**
- Consumes: `pressKey`, `releaseKey`, `releaseAll` (Task 2), `stickKeys` (Task 2), `padLayout`/`onPadLayout` (Task 1), the `data-pad-*` hooks (Task 3).
- Produces: `export function bindPad(): void` — idempotent.
  - Stick: `pointerdown` on `[data-pad-stick]` captures the pointer; `pointermove` computes `dx, dy` from the well's centre (clamped to its radius), moves the knob (`translate`, whole CSS px), and diffs `stickKeys(...)` against the keys it holds (press the new, release the gone). `pointerup`/`pointercancel`/`lostpointercapture` release all its keys and return the knob (no transition under reduced motion).
  - `[data-pad-key]` buttons: `pointerdown` → `pressKey(code)`; `pointerup`/`pointercancel`/`pointerleave` → `releaseKey(code)`. Each control tracks its own `pointerId`, so two fingers work at once.
  - `[data-pad-goto]`: toggles `[data-pad-grid]` `hidden` and `aria-expanded`; a tap on a `.pad-go-btn` closes it (the button's own `data-go` click still runs).
  - `onPadLayout` change and `game-mode` false → release everything and reset the knob.
  - B with a panel open closes it (in `scene.ts`/`hub.ts` `onPress`: `KEYS.use` while `ui.panels.current` and the key came from the pad → `ui.panels.close()`; the pad's presses arrive with `{ pad: true }` as the second argument, from Task 2).
  - On the deck: `touch-action: none` (stick, A, B) and `manipulation` (grid, pills); `contextmenu` and `selectstart` prevented on the deck.

- [ ] **Step 1: Write the failing test** `scripts/check/pad-play.test.mjs` (upright touch page on `/`; drive real touches with `Input.dispatchTouchEvent` — add a `touch(points)` helper to the `openPage` return value in `browser.mjs` that sends `touchStart`/`touchMove`/`touchEnd`):

```js
test('dragging the stick right runs him right', async () => { /* x before; touchStart at well centre, touchMove +45px, wait 400ms; gameState().x increased by > 20; touchEnd */ });
test('a short push walks (slower than a full push)', async () => { /* distance over 400ms at +15px < distance at +45px */ });
test('stick held and A pressed together', async () => { /* finger 1 on stick at +45px, finger 2 tap on A; within 300ms gameState().z > 0 and x still increasing */ });
test('letting go stops him and centres the knob', async () => { /* after touchEnd, x unchanged over 300ms; knob translate is none/0 */ });
test('STREET warps out of a room', async () => { /* tap the pill on /; within 3s location.pathname === '/map' */ });
test('GO TO opens the grid sideways and a pick closes it', async () => { /* 844×390: tap GO TO → grid visible; tap "Poster" → grid hidden, gameState().target set */ });
test('B closes an open panel', async () => { /* tap Mirror, wait for the panel, tap B: ui panel closed (dataset.panelOpen undefined) */ });
test('pad keys do not reach the letter form', async () => { /* /contact: open the counter (Write) panel, focus its textarea, tap A: textarea value unchanged and no jump */ });
```

- [ ] **Step 2:** Run it. Expected: FAIL.
- [ ] **Step 3:** Implement `pad.ts`; call `bindPad()` from `main.ts` once `run` resolves.
- [ ] **Step 4:** Run it, then `npm run check`. Expected: all PASS.
- [ ] **Step 5:** Commit — "Play with the keypad: stick runs and takes stairs, A jumps, B uses".

### Task 5: Quick access for every room

**Files:**
- Modify: `src/pages/index.astro`, `src/pages/about.astro`, `src/pages/tools.astro`, `src/pages/credentials.astro`, `src/pages/contact.astro` (`here` lists)
- Modify: `src/game/scene.ts` (the `ui.goButtons` handler at ~line 400)
- Modify: `src/layouts/Game.astro` (the desktop `.here` list renders only items without `spots`, so desktop keeps today's single "Mirror" button and others keep none — desktop unchanged)
- Test: `scripts/check/pad-go.test.mjs`

**Interfaces:**
- `here` per page (ids are the spot ids `standAt` already resolves: `opens` for objects, the `show:` name, a prop's `tip`):
  - `/`: `corkboard` Corkboard, `mirror` Mirror, `poster` Poster, `pc` PC, `hobbies` Hobbies with `spots: ['music','games','video','ctf','hackathons']`
  - `/about`: `about` About, `profile` Profile, `thesis` Thesis
  - `/tools`: `tools-games` Games, `tools-web` Web, `tools-backend-and-data` Backend, `tools-also-comfortable-in` Also
  - `/credentials`: `achievements` Awards, `certs-certifications` Certs, `certs-ctfs` CTFs, `certs-hackathons` Hackathons, `certs-academic` Academic
  - `/contact`: `socials` Socials, `contact` Write a letter, `testimonials` Testimonials
  - `/projects`, `/map`: unchanged.
  Order each list left to right as the things stand in the room (by slice `x`), as above.
  The desktop-only label "Mirror: de-pixelate me" stays for desktop; the pad shows the short label. Add `short?: string` to the item type for this; Pad uses `short ?? label`.
- `scene.ts` go-button rule: an object (`things`) → walk and use, as now. Otherwise resolve the id (and every id in `data-go-to`) to slices with the same lookup `standAt` uses (`show:` name, prop `tip`); walk to `frontOf` of the union box of those slices and stop (no panel, no zoom). Unknown id → `ui.panels.open(id)` as now.

- [ ] **Step 1: Write the failing test:**

```js
const labels = { '/': ['Corkboard','Mirror','Poster','PC','Hobbies'], '/about': ['About','Profile','Thesis'],
  '/tools': ['Games','Web','Backend','Also'], '/credentials': ['Awards','Certs','CTFs','Hackathons','Academic'],
  '/contact': ['Socials','Write a letter','Testimonials'] };
for (const [path, want] of Object.entries(labels))
  test(`quick access on ${path}`, async () => { /* touch upright page: [...grid buttons].map(textContent) deepEqual want */ });
test('Hobbies walks him among the props and stops', async () => { /* tap Hobbies, wait until target null (≤ 6s): 434 ≤ x ≤ 554; no panel open */ });
test('Poster walks to the poster and opens nothing', async () => { /* wait: |x − (214 + 48)| ≤ 12; document.documentElement.dataset.panelOpen undefined */ });
test('Mirror still opens the mirror', async () => { /* tap Mirror: panel "mirror" opens */ });
test('desktop keeps its Here list', async () => { /* 1469×887 '/': .here-btn texts deepEqual ['Mirror: de-pixelate me'] */ });
```

- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement the lists, the `spots`/`short` props, and the go-button rule.
- [ ] **Step 4:** Run, then `npm run check`. Expected: PASS.
- [ ] **Step 5:** Commit — "Quick access to every board, walking him there".

### Task 6: Content stays in the room, and the room zoomed in a little

**Files:**
- Modify: `src/game/world.ts` (`sync()`: keep blocks in the stage when `gameOn() && (!UPRIGHT.matches || padLayout() !== null)`; re-sync on `onPadLayout`)
- Modify: `src/game/view.ts` (`resize()`: when `padLayout() === 'upright'`, `minW = 200`; add `zoomSteps` — see Task 7 — defaulting to 0)
- Modify: `src/styles/game.css` / page styles if a board's text overflows its board at the upright scale (the art-size letter rule currently under `@media (max-height: 500px)` applies to `html[data-pad]` as well)
- Test: `scripts/check/pad-room.test.mjs`

- [ ] **Step 1: Write the failing test:**

```js
test('upright phone: every board is in the room and not blank', async () => { /* '/' touch 390×844: every [data-world] child .show has text, parent is [data-world], and its text box stays inside its own box (scrollHeight ≤ clientHeight + 1) */ });
test('upright phone: the room is zoomed in a little', async () => { /* gameState().view[0] ≤ 210 */ });
test('desktop scale unchanged', async () => { /* 1469×887 '/': view[0] equals the value recorded on main before this task (record it in Step 2) */ });
test('rotating keeps boards in the room and releases keys', async () => { /* hold stick right, switch metrics to 844×390, release: boards still in [data-world]; after 300ms x stops changing */ });
```

- [ ] **Step 2:** Run (and note desktop `view[0]` for the desktop test before changing code). Expected: first two FAIL.
- [ ] **Step 3:** Implement the `world.ts`, `view.ts`, CSS changes.
- [ ] **Step 4:** Run, then `npm run check`; screenshot every room upright and sideways (`pad-room-<page>-<layout>`) and look at each for overflowing or clipped board text.
- [ ] **Step 5:** Commit — "Keep the boards' content in the room on phones and tablets".

### Task 7: ZOOM IN on a board

**Files:**
- Modify: `src/game/view.ts` (`zoomSteps`, `focus`)
- Modify: `src/game/scene.ts` (board in reach, ZOOM button, B toggles, camera hold, zoom-out rules)
- Modify: `src/layouts/Game.astro` (`<button type="button" class="prompt zoom-tag" data-zoom hidden>ZOOM IN</button>` in the stage, scenes only)
- Modify: `src/game/layers.ts` (`Ui.zoom: HTMLButtonElement | null`), `src/game/main.ts` (fill it)
- Modify: `src/styles/pad.css` (`.zoom-tag`: yellow `#ffe24d` plate, `#0d0b1a` text and 3px edge, pixel font, ≥ 44px tall)
- Test: `scripts/check/pad-zoom.test.mjs`

**Interfaces:**
- `View`: `zoomSteps: number` (0..3) used in `resize()` as `scale = base + zoomSteps`; `setZoom(steps: number): void` (sets and calls `resize()`).
- `scene.ts`:
  - `boardHere(): Slice | null` — the nearest `show:` slice within `REACH` of him (same distance rule as `spotHere`), only when `padLayout() !== null`.
  - Zoom in: `steps = min(3, max(1, floor(viewPxWide * 0.9 / board.width) − base))` where `viewPxWide` is the stage width in device px over `base` scale → the board fills about 90% of the width. Camera: `camX`/`camY` centred on the board, clamped to the world, no easing while zoomed.
  - ZOOM button: shown while `boardHere()` and not zoomed (text `ZOOM IN`), and while zoomed (text `ZOOM OUT`); placed with `view.toStage` above the board's top edge, clear of `ui.prompt`. Click toggles.
  - `KEYS.use` (B / E) at a board with no `near` thing: toggles zoom. With a `near` thing, B uses it, as now.
  - Zoom out (setZoom(0), camera eases back) when: ZOOM OUT / B again; any move key pressed; a go button clicked (before walking); `warpOut`/`exitNow`/`leave`; `onPadLayout` change.
  - `gameState()` adds `zoom: view.zoomSteps`.

- [ ] **Step 1: Write the failing test:**

```js
test('in front of the poster, ZOOM IN shows', async () => { /* touch upright '/': gamePut(262, <floor y>, 0); [data-zoom] visible, text ZOOM IN */ });
test('ZOOM IN enlarges the board until it fills most of the width', async () => { /* tap it: gameState().zoom ≥ 1; poster .show box width ≥ 0.7 × stage width; its centre within 10% of the stage centre */ });
test('B zooms back out', async () => { /* tap B: zoom === 0 */ });
test('moving zooms out', async () => { /* zoom in, push stick: zoom === 0 */ });
test('quick access while zoomed zooms out', async () => { /* zoom in, tap PC: zoom === 0 before he arrives */ });
test('no ZOOM IN on desktop', async () => { /* 1469×887 at the poster: [data-zoom] hidden */ });
test('reduced motion: zoom is instant', async () => { /* reducedMotion: true; zoom in; same frame check zoom ≥ 1 and board centred */ });
```

- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement as in Interfaces.
- [ ] **Step 4:** Run, then `npm run check`; screenshot zoomed on each board upright and sideways and read every one: the text must be comfortably readable (letters ≥ 11 CSS px tall).
- [ ] **Step 5:** Commit — "Zoom in on a board to read it".

### Task 8: Words for the keypad

**Files:**
- Modify: `src/components/game/Controls.astro` (the compact `data-input="touch"` list and the full `controls-touch` list)
- Modify: `src/game/scene.ts` (~line 665 prompt, ~655 exit tag), `src/game/hub.ts` (~line 628 door tag)
- Modify: `src/layouts/Game.astro` (stage `aria-label`: add the keypad sentence when touch: done in `device.ts` by setting `aria-label` on `[data-stage]` for pad layouts)
- Test: `scripts/check/pad-words.test.mjs`

**Copy (exact):**
- Corkboard, touch (`cork-list[data-input="touch"]`), five `<li>`, with `<b>` on the first word(s): `Stick run · push up/down at stairs`; `A jump`; `B use · go in · zoom in`; `Go to walk to a thing`; `Home back to the street`. (No arrow glyphs: the wall's font has none.)
- Controls panel (`controls-touch`): replace the five `<li>` with: "**Stick**: drag to run; a short push walks. Push up or down to step to the back or front of a room, or onto the stairs on the street." / "**A** jumps. **B** uses what you are next to: a cabinet, the mirror, the door, the jeepney. At a board, **B** zooms in so you can read it; **B** again zooms out." / "**Go to** (the grid, or **GO TO** with the phone on its side) walks you to a thing in the room." / "**STREET** warps you out of a room; on the street, **HOME** warps you back to your room. **Change UI** switches to the text version." / "Tapping the room still works too."
- Prompts on pad layouts: thing in reach `B ${near.prompt}` (with `B` in a `<kbd class="pad-cap">`), door `B Exit to the street`, street door `B Go in`. Desktop wording unchanged; phones without the keypad do not exist after Task 1 (every coarse pointer gets a pad).

- [ ] **Step 1: Write the failing test:** touch upright `/`: the corkboard's touch list text (whitespace-normalised) deepEquals the five lines above; at the mirror (`gamePut`), `[data-prompt]` text is `B De-pixelate`; desktop `/` at the mirror: prompt is `E De-pixelate`.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Change the copy and prompts.
- [ ] **Step 4:** Run, then `npm run check`. Expected: PASS.
- [ ] **Step 5:** Commit — "Teach the keypad on the corkboard and in the prompts".

### Task 9: Whole-site pass

- [ ] **Step 1:** `npm run check` — all pass.
- [ ] **Step 2:** Screenshots at 390×844 and 844×390 (touch), 1180×820 (touch, tablet), 1469×887 (desktop) of `/`, `/map`, `/about`, `/projects`, `/tools`, `/credentials`, `/contact`; compare desktop against `main` (same pictures, apart from the TV/jeep work already on main).
- [ ] **Step 3:** Update memory `warp-and-mode-chooser` / a new `mobile-keypad` memory with what shipped.
- [ ] **Step 4:** Commit any fixes — "Tidy the keypad after a full pass".
