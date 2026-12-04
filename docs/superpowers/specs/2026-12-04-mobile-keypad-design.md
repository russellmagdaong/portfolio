# Mobile game: keypad controls, content back in the room

Date: 2026-12-04. Status: design, approved approach 1 (see Approaches). Mockups: `.superpowers/brainstorm/867-1796393840/content/` (`keypad-steel-v4.html`, `layout-v7.html`).

## Why

On a phone, the game "has too much empty content" (Russell). Held upright today, the boards and poster on the room's walls are blank, because `src/game/world.ts` moves their content out of the scene into a scrolling dock under it (`src/styles/game.css`, the `(orientation: portrait) and (max-width: 820px)` block). The scene reads as an empty room with a web page under it. Russell wants the phone game to look and play like the desktop game: content on the walls, and a game controller instead of a text dock.

## Goals

- **Content stays in the room on every phone layout.** Boards, the poster, the corkboard, the PC screen show their content on the wall at all times, upright and sideways, like desktop. Never blank.
- **A keypad replaces the dock.** Upright: the bottom part of the screen. Sideways: the phone becomes a handheld, with grips left and right of the room.
- **ZOOM IN to read.** When he stands at a board, a ZOOM IN button appears in the scene; it zooms the view on that board until its writing is comfortable to read. ZOOM OUT (same spot) or walking away zooms back.
- **Quick access walks him there.** One button per thing (or building, on the street); tapping one walks him to it and stops in front of it, as if the player had walked there.
- **The room gets more of the screen.** The keypad is compact (about a third of the height upright) and the room is zoomed in a little to fill what it gains.

## Non-goals

- The text version (`src/components/text/*`, `text.css`) is not part of this.
- Desktop (fine pointer, wide window) plays exactly as now: keyboard, mouse, current HUD.
- No analog movement (speed from stick distance). See Approaches.

## Anti-goals (a failure even if it works)

- Any blank board or poster in the game on a phone.
- Quick access that scrolls.
- Soft or half-pixel art from the zoom (the pixels stay crisp).
- Desktop movement, stairs, doors, jeepney or warp behaving differently than today.
- A rounded, glossy "mobile UI kit" look. The keypad is pixel art in the game's palette and font.

## Approaches considered

1. **The keypad presses the game's existing keys** (chosen by Russell). Stick holds left/right (and up/down at stairs), A = Space, B = E, through the same input state `src/game/input.ts` keeps for the keyboard. Game logic for running, stairs, doors, jeep and warp is untouched. Zoom raises the view's whole-number pixel scale and centres the camera on the board; boards already place themselves from the view's scale, so they follow. Trade-off: movement is digital (walk or run, no in-between).
2. **A real analog stick**: push distance sets speed. More console-like, but changes the movement code in `scene.ts` and `hub.ts`, shared with desktop. Rejected: risk to desktop for a feel gain.
3. **Zoom with a CSS transform on the stage**: smooth zoom, no view changes, but pixels land between screen pixels and board text blurs. Rejected: breaks the pixel look.

## What Russell decided

**Look of the keypad.** The steel HUD plate: the same material as the HUD's buttons (`--hud-bg` `#1a1926`, light top edge `#3a3545`, dark bottom `#0d0b1a`), rivets in the corners. All controls drawn as pixel art with hard edges, in the game's palette; labels in Jersey 10 (`--font-pixel`).

**Joystick.** Seen from above: a red knob (`#ff4d6d`, rim `#a3203f`, lit edge `#ffb3c1`) in a round dark well, "a circle in a circle". The knob slides the way it is dragged and springs back to the middle on release.

**A and B.** Round pixel buttons like a handheld's, B lower-left of A. A yellow (`#ffe24d`), B red (`#ff4d6d`), the letter centred in each.

**Upright layout.** HUD on top (as now), the room, then the deck. The deck holds, top to bottom: the quick-access grid; a row of stick (left), Home and Change UI as two small pill buttons (middle), B and A (right). The deck takes about a third of the height; the room is zoomed in a little to fill the rest.

**Quick access.** A fixed 3-column grid that never scrolls; rows as needed (2 for every page as planned below).

**Sideways layout.** The handheld: a left grip with the stick and two pills (GO TO, HOME), the room in the middle, a right grip with a CHANGE UI pill and B/A. There is no room for the grid sideways, so GO TO opens the same 3-column grid as a panel over the room; tapping an item closes it and walks him there.

**Zoom.** A ZOOM IN button appears in the scene when he is near or in front of a board (any `show:` slice). It zooms the view onto that board.

**How to play on phones.** The corkboard's touch variant describes the keypad (approved wording):

```
How to play
Stick        run · push up/down at stairs
A            jump
B            use · go in · zoom in
Go to        walk to a thing (grid / GO TO)
Home         back to the street
```

Desktop keeps its keyboard version.

## Calls made in the conversation (Russell can still override)

- **Hobbies grouped**: the five hobby props (guitar, console, camera, flag, trophy) share one quick-access button, "Hobbies", which walks him to the middle of their group. Home then has 5: Corkboard, Mirror, Poster, PC, Hobbies.
- **B does what E does**, plus zoom: at a board, B = ZOOM IN / ZOOM OUT (the floating button is the visible hint). Elsewhere: use the thing in reach, go through the door, board the jeepney.
- **Getting out of a zoom**: ZOOM OUT in the same spot, or B again, or moving him (stick, A, quick access) zooms back out first. Nobody gets stuck zoomed in.
- **A quick-access tap walks and stops.** It does not open or zoom by itself, so it feels like walking there. Exception: things that open a panel when used (the mirror, NOVA's cabinets) keep their current quick-access behaviour, which walks there and uses them.
- **Tap-to-walk stays** as a shortcut (people will try it) but the board does not teach it; the keypad is the way to play.
- **The dock's text goes away** on phones (its content lives on the boards). The "Back to street" button in the scene goes away on phones (HOME on the deck replaces it). Change UI moves to the deck.
- **Panels on an upright phone** (the mirror, a project's write-up, the letter form): with the dock gone, an open panel sits over the room (as it already does sideways), the deck stays visible under it, and B or its close button shuts it. Moving him away closes it, as on desktop.
- **The street's quick access keeps going in**: a building's button walks him to its door and goes in, as the street's "Go to" buttons do today. There are no boards on the street, so no ZOOM IN there.
- **Tablets** (Russell): a tablet on its side gets the handheld layout, like a sideways phone (grips with the stick and A/B either side of the room, GO TO for quick access); the grips and buttons may grow with the screen but keep the same arrangement. An upright tablet up to 820px wide gets the upright keypad (it matches the same query).
- **The stick is digital**: past a small dead zone it holds left or right; a short push (under about half its travel) walks (as Shift does), further runs. Vertical push past the dead zone holds up/down, which the game already reads only at stairs.

## Quick-access items per page

| Page | Buttons |
|---|---|
| Street (`/map`) | Home, About me, Projects, Tools, Awards, Contact (as now: `places`) |
| Home | Corkboard, Mirror, Poster, PC, Hobbies |
| School (About) | About, Profile, Thesis |
| Arcade (Projects) | NOVA, ODIN, TAKO, Algebrawl, Runner (as now in `projects.astro`) |
| Store (Tools) | its four tool boards |
| Trophy shop (Awards) | its five boards (academic, hackathons, CTFs, certifications, achievements) |
| Post office (Contact) | Testimonials, Write a letter, Socials |

Labels are the builder's to word from each board's own title; keep them short enough for a third of a 390px-wide phone in Jersey 10.

## Constraints and how things work today

- **Input** (`src/game/input.ts`): a `held` set of key codes plus `onPress` listeners. The keypad should feed both (press = listeners + add to `held`; release = remove), with no fake `KeyboardEvent`s needed. `releaseAll` and the blur/visibility clearing must also clear keypad presses.
- **View scale** (`src/game/view.ts`): `scale` is a whole number of device pixels per art pixel, chosen so at least 240×180 art px fit upright (320×180 otherwise). "Zoom in a bit" upright = lower that minimum (target about 200 art px wide on a 390px phone) so the integer scale goes up one step. Board zoom = one or two further steps, camera centred on the board, clamped to the world. Changing scale must go through `resize()` so the canvas, `cssScale`, `left/top` and `onResize` stay consistent.
- **Camera** (`scene.ts` ~line 538; `hub.ts` similarly): follows him with easing. While zoomed on a board it should hold on the board instead.
- **Boards in the scene** (`src/game/world.ts`): `sync()` keeps content out of the stage when `UPRIGHT` matches. That rule goes: content stays in the stage on all phone layouts. Board text is fitted to its board; the sideways rule in `game.css` (`max-height: 500px`) that keeps letters at the art's own size instead of a 15px floor must apply to upright too, so text fits its board at the default zoom (tiny, but present).
- **Quick access** (`[data-go]` buttons, `goButtons` in `layers.ts`/`main.ts`): scenes `goTo(thing)` walks then uses; boards (`show:`) and props have no "use", so their buttons walk to `frontOf(slice)` and stop. Each page passes its items through `here` on `Game.astro`; pages that pass none today (home has only the mirror; school, store, trophy shop pass none) need theirs added.
- **Prompts** (`ui.prompt`, `ui.exit`, "Tap: …" text): on phones they should name the keypad (e.g. `B` instead of "Tap:"), matching the How to play board.
- **Which layout**: the keypad shows only with `(pointer: coarse)`, so a desktop browser narrowed to a phone width keeps its keyboard and gets no keypad. With a coarse pointer: upright = `(orientation: portrait) and (max-width: 820px)` (the query already used in CSS, `world.ts`, `landing.ts`); every other coarse-pointer screen (a phone or tablet on its side, a wide upright tablet) gets the handheld layout. The existing sideways-phone rules keyed on `(max-height: 500px)` need checking against tablets, which are taller than that.
- **Reduced motion**: the stick's spring-back and any zoom stepping are instant.
- **Safe areas**: the deck and grips sit inside `env(safe-area-inset-*)`.
- **Verification** (per `visual-verification-headless-edge` memory): headless Edge, 390×844 upright and 844×390 sideways with touch emulation, plus the 1469×887 desktop to confirm nothing changed there.

## Left to the builder

- Exact pixel drawings of the stick, buttons and pills (the mockups' are a guide), and whether they are CSS/SVG or Aseprite exports. If Aseprite, follow the art workflow in `art/WORKFLOW.md` and never overwrite Russell's hand-edited files.
- The zoom's step count and whether it steps over a few frames or jumps.
- Where exactly ZOOM IN floats (above the board, clear of his head prompt).
- Touch handling details: multi-touch (stick held while pressing A), pointer capture, preventing page scroll and double-tap zoom on the deck.
- Which board is "the" board when two are within reach (reuse `spotHere`'s nearest rule).
