# ABXY gamepad on touch screens — design

Russell, 2026-12-05. Follows `2026-12-04-mobile-keypad-design.md`, which is shipped on main.

## Why

Russell played the keypad on his phone and found it "very difficult to use". He wants the right
side to read like a game controller he already knows: four face buttons in a diamond (A, B, X, Y)
instead of two. Touch screens only (phones and tablets); desktop stays exactly as it is.

## Goals

- Four face buttons in a controller diamond: **Y** top, **X** left, **B** right, **A** bottom.
- Controller colours: A green, B red, X blue, Y yellow. Letters centred. Same pixel style and
  steel plate as the current keypad (`src/components/game/pixel.ts`).
- What each does, in rooms and on the street:
  - **A: jump.**
  - **B: slide while running, back otherwise.**
    - **Slide:** he is moving (the stick pushed past its dead zone), so he slides, using the
      `slide` tag already in `src/assets/sprites/russell.json` (8 frames).
    - **Back:** in priority order, B closes an open popup or panel, else zooms out, else (in a
      room, at its exit) leaves by the door, else does nothing. On the street, B only closes things;
      X goes in at a door.
    - B never warps. Warping stays on the STREET / HOME pill. *(my call: B is also the slide
      button, and a mistimed slide must not throw you out of the room.)*
  - **X: interact.** Use, go in, zoom in, zoom out, read: everything the current A does,
    including closing a popup that is open.
  - **Y: Go to.** Opens the quick-access grid over the room; Y again or a pick closes it.
- **Upright phone:**
  - The always-on grid leaves the deck; Go to opens over the room from Y, as sideways does now.
  - The deck holds the stick, the STREET/HOME and CHANGE UI pills, and the diamond, and stays at
    most 36% of the height.
  - The room and its top bar sit higher, with no band between the room and the deck.
- **Sideways phone and tablet:** stick and pills on the left grip; CHANGE UI and the diamond on
  the right. The GO TO pill goes (Y replaces it).
- **Tablets:** the stick and the face buttons are about 1.5× their phone size, as far as the
  grips allow *(my call)*. Every button stays at least 44 px.
- **Words:**
  - Prompts show the X cap in blue: "X Play", "X Exit to the street", "X Read", "X Zoom in";
    "X Go in" on the street.
  - How to play (corkboard) and the Controls panel list Stick, A, B, X, Y, STREET.

- **Desktop gets one addition: Ctrl slides** (Russell, 2026-12-05). ControlLeft or ControlRight
  while running is the same slide as touch's B. Nothing else on desktop changes, except one
  addition to the keyboard How to play and the Controls key rows: "Ctrl slide" *(my call:
  otherwise nobody finds it)*.
  - Risk: browsers own Ctrl shortcuts. Ctrl+W (close tab) cannot be blocked by a page.
  - While the game has focus and he is moving, the game blocks Ctrl+D, Ctrl+S, Ctrl+A and
    Ctrl+E (they would bookmark, save, select all, or open search mid-run).

## Non-goals and anti-goals

- **No other change to desktop.** Fine pointers keep the keyboard (plus Ctrl), the Here list,
  the HUD and every other word. No gamepad API, no physical controller support.
- No new art: the slide frames already exist.
- Not a redesign of the stick, the pills or the room zoom.
- A failure even if it works: B warping him out of a room; a deck taller than a third of an
  upright phone; any pixel of desktop changing apart from the Ctrl line.

## Approach (chosen)

| Option | Trade-off |
|---|---|
| **B and Y keypad-only; A and X press the game's existing keys** (chosen) | A = Space, X = E, so everything already built keeps working. B sends a keypad-only signal that only touch play hears; Y never reaches the game. Desktop is untouched by construction. |
| B presses Escape | Escape also warps from anywhere in a room. Stopping that would mean special cases in the keyboard's path, risking desktop. |

## Decided details

- **Slide on the keyboard.** `KEYS.slide = ['ControlLeft', 'ControlRight']` in `input.ts`. In
  rooms and on the street, a slide key while moving slides; standing, it does nothing (Esc stays
  desktop's back).
- **The keypad-only signal.** `pressKey('PadB')` (a code no keyboard sends) through
  `src/game/input.ts`, with listeners receiving `{ pad: true }` as now.
  - `scene.ts` and `hub.ts` handle `PadB`: slide if moving, else back, as above.
  - "Moving" means a move key is held, or he is walking to a target with speed over WALK / 2.
- **Slide** (my calls, matching the runner's feel in `src/components/Runner.astro`):
  - It lasts 0.5 s. He keeps his direction and starts at his current speed (at least RUN),
    easing to a stop by the end.
  - It plays the `slide` tag once. Other keys are ignored while sliding, except that a jump
    queued during the last 0.1 s fires as it ends.
  - In the air, B does nothing.
  - The slide only moves him. There is nothing to slide under in the rooms.
- **Y.** It is handled in `src/game/pad.ts`, like the current GO TO pill, and toggles
  `[data-pad-grid][data-open]`. The grid's styling is the sideways overlay, now used upright too.
- **The X cap colour.** Every prompt's `kbd.pad-cap` turns blue with the letter X, the zoom/read
  plate included (Russell: "all pop up control guides the same color as the button"). Since then
  every cap, and How to play's A/B/X/Y, is the button's own pixel disc (`padCap` in
  `src/components/game/pixel.ts`) with a near-black letter; How to play calls Y's grid "Quick Access".
- **Tests.** Update `scripts/check/pad-*.test.mjs` to the new mapping. New checks:
  - the diamond's order and colours;
  - B slides while running, and backs out standing;
  - B never leaves the room except at the door;
  - Y opens and closes the grid in both orientations;
  - tablet buttons are bigger than a phone's;
  - the upright deck is ≤ 36% with no gap above it;
  - Ctrl slides on desktop;
  - desktop is otherwise unchanged (view [368, 222], Here list, keyboard copy apart from Ctrl).

## Left to the builder

- Exact pixel sizes of the diamond within the 36% deck. The order and colours are fixed.
- Whether the upright pills sit in a column or a row beside the stick.
- The slide's easing curve, within the 0.5 s and the stop at the end.
