---
version: 1
slug: "src-components-text-textsite-astro"
primary_target: "src/components/text/TextSite.astro"
related_targets: ["src/styles/text.css","src/game/textsite.ts"]
---

## Scope

The text version of the portfolio (`src/components/text/TextSite.astro`, `src/styles/text.css`, `src/game/textsite.ts`). Visitor mode: **Read**. Primary reader: an internship recruiter in a rush who picked text mode; the page is a calm dossier that borrows the street's art and sign colours.

## Direction contract

THESIS: The page is one postcard from a made-up Manila: the whole street is its front, and everything below is its back, a letter from Russell. It refuses the retro landing page (full-width colour sheets, numbered eyebrows, offset-shadow cards, fake window chrome).

OWN-WORLD: Night street art (hub sky, skyline, the six shopfronts at whole-pixel scale) owns the frame; the page is a night-edition postcard: ink ground #0d0b1a, night card #171433, concrete-grey body text, white headings, no glows or blurs. Each place keeps its sign colour (Home cyan, About violet, Projects pink, Tools green, Credentials yellow, Contact red) as stamps, rules and markers only. Titles in Russell's sign-style pixel lettering; IBM Plex Sans for reading; Jersey 10 for small labels. Hard shadows only on things you press.

STORY: The visitor sees the street, then Russell's room with his letter pinned to its corkboard ("Hi, I'm Russell Magdaong"), knows in seconds what he studies, builds and is open to, and how to reach him; then walks room by room (the sidebar of shop signs at hand), or walks the street in the game instead.

CHAPTERS: Every chapter is the place's own game room at 2x, whole and flat, with a panel hung over its quiet side, made of that room's material (corkboard, chalkboard, arcade cabinet, pegboard, display case, airmail form) and headed by the shop's sign. A panel never makes the room taller; one detail shows at a time, chosen by resting on an item or on the thing in the room it stands for. DESIGN.md (Scene Stage, Scene Panels) holds the specifics.

FIRST VIEWPORT: Top two thirds: the game's real street (hub layers, two levels and stairs, the six destinations where the game puts them, 3x on desktop) as a postcard front inside a paper border, each destination a link, wordmark top left and Change UI top right, caption "Greetings from a made-up Manila" under the frame. Below it: Russell's room, the corkboard on the right with the letter showing; on wide screens the sidebar of the six shop signs runs down the left.

FORM: One big postcard, front and back; position 4 on the ordered list; seed:3f577389b87a4adf.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Memorable moment

The shopfronts on the postcard front are the contents page: pointing at one lights its sign (its hover tag), and Russell stands outside the place he last was in the game. Inside, the rooms answer the pointer: resting on a cabinet, a screen or a frame outlines it and opens its part of the panel, no click needed.

## Unresolved

The panels' pins, screws and stamp are CSS pixels and could become drawn sprites. The sign word stays in Jersey 10 until art/font.aseprite is approved.
