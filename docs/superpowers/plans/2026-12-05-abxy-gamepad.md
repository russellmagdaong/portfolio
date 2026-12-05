# ABXY Gamepad Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the touch keypad's A/B pair with a controller diamond (A jump, B slide/back, X interact, Y Go to) on phones and tablets, and add Ctrl-to-slide on desktop.

**Architecture:** A and X press the game's existing keys (Space, E) through `pressKey`. B presses a keypad-only code, `PadB`, which only the room and street listen for. Y is handled in `pad.ts` and never reaches the game. The slide is a small pure module shared by the room and the street; Ctrl reaches it through a new `KEYS.slide`.

**Tech Stack:** Astro 7, TypeScript canvas game (`src/game/*`), CSS, node:test + headless Edge (`scripts/check/browser.mjs`).

**Spec:** `docs/superpowers/specs/2026-12-05-abxy-gamepad-design.md`

## Global Constraints

- Touch layouts only (`html[data-pad]`, set by `src/game/device.ts`). On desktop, the only change is Ctrl slides, plus one "Ctrl slide" mention in the keyboard How to play and the Controls key rows. Desktop view stays [368, 222] at 1469×887. The Here list, HUD and every other word are unchanged.
- Diamond: Y top, X left, B right, A bottom. Colours: A green, B red, X blue, Y yellow. Letters centred; pixel art from `src/components/game/pixel.ts`; steel plate.
- B never warps. Standing B, in priority order: close a panel, then zoom out, then (in a room, at its exit) leave by the door, else nothing. On the street, B only closes a panel.
- Slide: 0.5 s; starts at max(current speed, RUN) in his facing direction and eases to 0 by the end; plays the `slide` tag once, fitted to 0.5 s. No other input while sliding, except a jump pressed in the last 0.1 s, which fires as it ends. No slide in the air or when standing.
- Upright deck ≤ 36% of the height, with no gap between the room and the deck. The always-on grid and the GO TO pill go; Y opens the grid over the room in every layout.
- Tablets (`min-width: 700px` and `min-height: 600px`): stick and face buttons about 1.5× a phone's. Every button ≥ 44 px.
- No Co-Authored-By / Generated-with lines in commits. Never touch `art/`.
- Run browser tests one file at a time when running several (`node --test --test-concurrency=1 …`). `npm run check` has 18 failures that predate this work; compare names, and rerun EBUSY start-up failures alone.

## Review Focus

1. **B pressed at the moment he stops running:** "moving" must be read from this frame's input or target, not last frame's position. Otherwise B both slides and backs out, or neither.
2. **Ctrl held while a move key autorepeats** (Ctrl+D, Ctrl+S, Ctrl+A or Ctrl+E fired by repeat): blocked while the game has focus and he is moving. Ctrl+W can't be blocked; accepted in the spec.
3. **Y with a panel open, or while zoomed:** the grid opens over the room. A pick zooms out, closes the panel and walks him (`go()` already zooms out). Y again closes the grid.
4. **Turning the phone while the grid is open or mid-slide:** the grid closes, nothing stays held, and the slide ends cleanly (existing `onPadLayout` resets plus the slide state).
5. **The letter form focused:** B and Y do nothing (`pressKey`'s typing guard covers B; Y must check the same).

---

### Task 1: Slide (Ctrl on desktop, PadB while moving on touch)

**Files:**
- Create: `src/game/slide.ts`
- Modify: `src/game/input.ts` (`KEYS.slide`; block Ctrl+D/S/A/E while moving), `src/game/scene.ts`, `src/game/hub.ts` (start, run and end a slide; `gameState().slide`, `gameState().anim`)
- Test: `scripts/check/pad-slide.test.mjs`

**Interfaces:**
- Produces:
  - `SLIDE_S = 0.5`;
  - `slideSpeed(v0: number, t: number): number`, which is `v0` at t = 0, 0 at t ≥ SLIDE_S, and non-increasing;
  - `KEYS.slide = ['ControlLeft', 'ControlRight']`;
  - the code `'PadB'`, sent with `pressKey('PadB')`;
  - `gameState()` gains `slide: boolean` and `anim: string` (the current tag), in both scene and hub;
  - `setMovingForKeys(moving: boolean)` exported from `input.ts`, which the scene and hub call each frame so the Ctrl-shortcut guard knows when he is moving.

- [ ] **Step 1: Write the failing tests** (`pad-slide.test.mjs`):
  - `slideSpeed` falls from v0 to 0 over 0.5 s: import the module through the page's own URL (as `pad-input.test.mjs` does); check values at 0, 0.25, 0.5 and 0.6, and that they never increase.
  - desktop: running right and tapping Ctrl slides: hold ArrowRight, press ControlLeft. Within 100 ms `gameState().slide === true` and `anim === 'slide'`. After 700 ms `slide === false`, and x moved more than in the same time walking.
  - desktop: Ctrl standing does nothing: `slide` stays false.
  - desktop: Ctrl+D while running is blocked: `dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyD', key: 'd', ctrlKey: true, cancelable: true, bubbles: true }))` on the stage while moving returns false (defaultPrevented).
  - touch: B while running slides: hold the stick right; `pressKey('PadB')` via the page's own input module; `slide === true`.
  - street (`/map`, desktop): running plus Ctrl slides.
- [ ] **Step 2: Run** `node --test scripts/check/pad-slide.test.mjs`. Expected: FAIL (no slide).
- [ ] **Step 3: Implement.**
  - `slide.ts`: an ease-out quad.
  - In `update()` of scene and hub, a slide state `{ t, v0, dir }`. While it is set:
    - stepX = dir × slideSpeed × dt and dy = 0, through the same `blocked` check;
    - ignore move keys, targets and `jumpQueued`, except a jump queued while t ≥ SLIDE_S − 0.1, which is kept for when it ends;
    - play `anim.play('slide', { loop: false, restart: true })` once, then advance it with `anim.update(dt × 1000 × k)`, where k = (the tag's total ms) / 500;
    - end at t ≥ SLIDE_S.
  - Start a slide on `onPress` of `KEYS.slide` or `'PadB'` when grounded, not warping, and moving this frame: a move key held, or a target with speed > WALK / 2. Set v0 = max(last frame's speed, RUN) and dir = facing.
  - A slide ends early on warp, leaving, or a layout change.
  - In `input.ts`'s keydown handler: when `ctrlKey` and the code is one of KeyD, KeyS, KeyA or KeyE, the game is on, the target is not an input, and `movingForKeys` is true, call `preventDefault()`.
- [ ] **Step 4: Run** the test file. Expected: PASS. Then `node --test --test-concurrency=1 scripts/check/pad-*.test.mjs`. Expected: PASS.
- [ ] **Step 5: Commit** "Slide: Ctrl while running on a keyboard, and the keypad's B".

### Task 2: B backs out (standing)

**Files:**
- Modify: `src/game/scene.ts`, `src/game/hub.ts` (the `onPress` branch for `'PadB'` when not starting a slide)
- Test: `scripts/check/pad-back.test.mjs`

**Interfaces:**
- Consumes: `'PadB'` and the moving rule from Task 1.
- Produces: nothing new.

- [ ] **Step 1: Write the failing tests** (touch 390×844):
  - B closes the mirror: open it via `[data-go="mirror"]`, `pressKey('PadB')`, panel closed.
  - B zooms out: at the poster, zoom in, B, `zoom === 0`.
  - B at a room's exit leaves: `/tools` (he arrives at the door), B, path becomes `/map` within 8 s.
  - B standing mid-room with nothing open does nothing: `/`, `gamePut(262, y)`, B, wait 1 s; still on `/`, no panel, zoom 0.
  - B on the street does not warp: `/map`, B, wait 1 s; still on `/map`.
- [ ] **Step 2: Run** `node --test scripts/check/pad-back.test.mjs`. Expected: FAIL.
- [ ] **Step 3: Implement** the priority order from the Global Constraints. In a room: `ui.panels.current` → close; else `zoomed` → `zoomOut()`; else `atExit()` → `exitNow()`. On the street: close a panel only.
- [ ] **Step 4: Run** it, then the pad files. Expected: PASS.
- [ ] **Step 5: Commit** "B backs out on touch screens: closes, zooms out, leaves at the door, never warps".

### Task 3: The diamond (markup, look, Y, upright and tablet layout)

**Files:**
- Modify: `src/components/game/Pad.astro`, `src/styles/pad.css`, `src/game/pad.ts`
- Modify tests to the new mapping: `scripts/check/pad-look.test.mjs`, `pad-play.test.mjs`, `pad-zoom.test.mjs`, `pad-fixes.test.mjs`, `pad-go.test.mjs` (grid opened with Y first where it clicked grid buttons upright)
- Test: `scripts/check/pad-diamond.test.mjs`

**Interfaces:**
- Consumes: `'PadB'`.
- Produces:
  - `.pad-diamond` containing four buttons:
    - `.pad-btn.pad-y[data-pad-y]` (aria-label "Y: go to", aria-expanded);
    - `.pad-btn.pad-x[data-pad-key="KeyE"]` ("X: use");
    - `.pad-btn.pad-b[data-pad-key="PadB"]` ("B: slide or back");
    - `.pad-btn.pad-a[data-pad-key="Space"]` ("A: jump").
  - Colours as fills: A `#3fbf4f` (rim `#1f7a2c`, lit `#a6f0ae`); B `#ff4d6d` (`#a3203f`, `#ffb3c1`); X `#3f7fff` (`#1f3fa3`, `#a6c4ff`); Y `#ffe24d` (`#b39a1e`, `#fff6b3`).
  - `[data-pad-goto]` and the upright always-on grid are removed. `[data-pad-grid]` stays, hidden until `[data-open]`.

- [ ] **Step 1: Write the failing tests** (`pad-diamond.test.mjs`):
  - order: Y's centre above X/B and A below them, X left of B, at 390×844 and 844×390;
  - each button's svg fill colour matches the four above (read the main disc rect's `fill`);
  - letters centred within 2 px;
  - Y opens the grid upright and sideways, `aria-expanded` follows, and Y again closes it;
  - a pick closes it and walks him;
  - Y does nothing while the letter form textarea is focused;
  - upright deck ≤ 36% of 844, the room's bottom edge within 1 px of the deck's top (no band), and `[data-pad-grid]` hidden at rest;
  - tablet 1180×820: `.pad-a` width ≥ 1.4× its width at 844×390, and the stick likewise;
  - every pad button ≥ 44 px;
  - desktop 1469×887: no `.pad`, Here list `['Mirror: de-pixelate me']`.
- [ ] **Step 2: Run** `node --test scripts/check/pad-diamond.test.mjs`. Expected: FAIL.
- [ ] **Step 3: Implement.**
  - Markup: the right half holds the CHANGE UI pill and `.pad-diamond`, a 3×3 grid with the buttons in cells (1,2) Y, (2,1) X, (2,3) B, (3,2) A.
  - Upright: the deck is `stick | pills | diamond` on one row. Phone face buttons are 56 px, the stick stays 104 px.
  - Handheld: same diamond on the right grip. Tablets get grips `clamp(116px, 22vw, 270px)`, face buttons 84 px and a stick of 156 px.
  - `pad.ts`: Y toggles the grid, using the same `show()` as the old GO TO, with the typing guard; it is added to the layout and game-mode resets.
  - Update the old tests: wherever they used `.pad-a` for use → `.pad-x`; `.pad-b` for jump → `.pad-a`; clicks on grid buttons upright open the grid with Y first, or click through `evaluate` as now (a hidden button still clicks in `evaluate`); remove the GO TO pill assertions.
- [ ] **Step 4: Run** `node --test --test-concurrency=1 scripts/check/pad-*.test.mjs`. Expected: PASS. Screenshot `/`, `/map` and `/about` at 390×844, 844×390, 1180×820 and 820×1180, and look at each.
- [ ] **Step 5: Commit** "The keypad becomes a controller: A jump, B slide or back, X use, Y go to".

### Task 4: Words

**Files:**
- Modify: `src/game/scene.ts`, `src/game/hub.ts` (pad prompts use an X cap), `src/styles/pad.css` (`kbd.pad-cap` blue `#3f7fff`, white letter; the zoom plate keeps its dark cap), `src/components/game/Controls.astro`
- Modify test: `scripts/check/pad-words.test.mjs`, `pad-fixes.test.mjs` (READ / ZOOM plate text "X READ", "X ZOOM IN")

**Copy (exact):**
- Corkboard touch list: `Stick run · push up/down at stairs`; `A jump`; `B slide · back`; `X use · go in · zoom in`; `Y go to a thing`; `Street warp out`.
- Controls touch list:
  - "**Stick**: drag to run; a short push walks. Push up or down to step to the back or front of a room, or onto the stairs on the street."
  - "**A** jumps. **B** slides while you run; standing, it backs out: closes a window, zooms out, or leaves by the door."
  - "**X** uses what you are next to: a cabinet, the mirror, the door, the jeepney. At a board, **X** zooms in so you can read it (or opens it, if it is too big for the screen); **X** again puts it back."
  - "**Y** opens Go to, which walks you to a thing in the room."
  - "**STREET** warps you out of a room; on the street, **HOME** warps you back to your room. **Change UI** switches to the text version."
- Desktop corkboard keys list: the third line becomes `<b>Space</b> jump · <b>Ctrl</b> slide · <b>E</b> use`. Desktop Controls rows gain `{ keys: ['Ctrl'], what: 'Slide while running' }` after Space. Nothing else on desktop changes.
- Prompts: `X ${prompt}`, `X Exit to the street`, `X Go in`; plate `X ZOOM IN` / `X ZOOM OUT` / `X READ`.

- [ ] **Step 1: Update the tests** to the copy above, plus desktop: the corkboard keys list deepEquals the six old lines with the Ctrl change only, and the Controls rows include Ctrl.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Change** the copy and the caps.
- [ ] **Step 4: Run** the pad files one at a time. Expected: PASS.
- [ ] **Step 5: Commit** "Teach the controller: X prompts, How to play, and Ctrl on the keyboard".

### Task 5: Whole-site pass

- [ ] **Step 1:** `npm run check`; the failures are the 18 old ones (by name), with any EBUSY rerun alone.
- [ ] **Step 2:** Screenshots at 390×844, 844×390, 1180×820 and 820×1180 (touch) and 1469×887 (desktop) of `/`, `/map`, `/about`, `/projects` and `/contact`. Desktop matches main except the Ctrl lines.
- [ ] **Step 3:** Update memory `mobile-keypad.md` with the controller mapping.
- [ ] **Step 4:** Commit any fixes: "Tidy the controller after a full pass".
