---
title: This site
tagline: A portfolio you can walk around in.
status: shipped
meta: Browser game and text page · 2026
line: The street you are on
gallery:
  - src: ../../assets/projects/portfolio/street.png
    alt: The street at night, six lit shops on two levels with a jeepney parked at the curb
  - src: ../../assets/projects/portfolio/arcade.png
    alt: Inside the arcade, where each project is a cabinet
  - src: ../../assets/projects/portfolio/text.png
    alt: The text version, with the projects listed on an arcade cabinet over the same room
stack: [Astro, TypeScript, Canvas 2D, Tailwind CSS, Aseprite]
source: https://github.com/russellmagdaong/portfolio
order: 4
---

A made-up Manila street at night, where every shop holds one part of the portfolio. You can run, jump and slide through it, or read the same content as an ordinary page.

There is no game engine. The street and its rooms run on a small TypeScript one written for this site: it draws to a canvas and handles the camera, the jumping, the stairs and the path he takes when you click the floor. The art lives in Aseprite files, and so does the level data. Floors, doors and the boards on the walls are slices in the drawing, so moving a door in the art moves it in the game.

On a phone it becomes a handheld, with a stick and four buttons that press the same keys a keyboard does. Everything is real HTML underneath, so without JavaScript you still get the whole text page. A set of browser tests checks the controls and both versions.
