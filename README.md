# russm

My portfolio, built as a small pixel-art game: a made-up Manila street at night where every shop holds one part of it.
Walk around, or read the same content as an ordinary page.

**Live at [russm.vercel.app](https://russm.vercel.app)**

![The street at night, six lit shops on two levels](src/assets/projects/portfolio/street.png)

## What's in it

- **Game:** a side-on street and six rooms, drawn to a canvas by a small TypeScript engine in `src/game/` (no game
  library). Keyboard, mouse, or an on-screen controller on phones.
- **Text version:** one long page with everything on it. It is plain HTML, so it works without JavaScript.
- **Art:** drawn in Aseprite. The `.aseprite` files also hold the level data: floors, doors and boards are slices.
- **Extras:** an endless runner in the arcade, a stamp to collect from each place, and sound made in code (off until
  you turn it on).

Built with [Astro](https://astro.build), TypeScript and [Tailwind CSS](https://tailwindcss.com).

## Commands

| Command           | What it does                                                        |
| :---------------- | :------------------------------------------------------------------ |
| `npm run dev`     | Start the dev server at `localhost:4321`                            |
| `npm run build`   | Build the production site into `dist/`                              |
| `npm run preview` | Preview the production build locally                                |
| `npm run check`   | Run the browser tests (headless Edge, against the running dev server) |
| `npm run art`     | Export the Aseprite files into `src/assets/`                        |

If a project or image goes missing in the dev server, stop it, delete `.astro/data-store.json` and
`node_modules/.astro/data-store.json`, and start it again.

## Where to edit

| What                                                         | Where                       |
| :----------------------------------------------------------- | :-------------------------- |
| Name, bio, tools, awards, certificates, contact, résumé link | `src/data/site.ts`          |
| Projects (one Markdown file each)                            | `src/content/projects/`     |
| Project images                                               | `src/assets/projects/`      |
| The photo in the mirror                                      | `src/assets/pics/`          |
| Certificate images                                           | `src/assets/certificates/`  |
| The game (street, rooms, controls, sound, stamps)            | `src/game/`                 |
| The text version                                             | `src/components/text/`      |
| Colours, fonts and styles                                    | `src/styles/`               |
| Art sources                                                  | `art/`                      |
| Browser tests                                                | `scripts/check/`            |

`DESIGN.md` holds the look and its rules, `PRODUCT.md` who the site is for.

### Pixel art

All the pixel art is drawn in Aseprite, in `art/`, and exported into `src/assets/` with:

```
npm run art                  # every file
npm run art -- russell-map   # only the files whose path contains this
```

The exports are committed, so building the site never needs Aseprite. The script looks for Aseprite at
`C:\aseprite\build\bin\aseprite.exe`; set the `ASEPRITE` environment variable if it is somewhere else.
`art/README.md` explains what each file holds and which settings in it the site reads (tags, frame durations,
slices, layer user data), and `art/BRIEF.md` is the style guide for drawing new scenes.
`art/_work/` is git-ignored and holds working files that still contain template pixels.

### Contact form

The letter form at the post office emails you through [Web3Forms](https://web3forms.com), which is
free and needs no server. Enter your address on their site, they email you an access key, and you paste it into
`contact.formKey` in `src/data/site.ts`. The key is made to be public, so it is safe in the repository.
Without a key the form still works, but differently: it opens the visitor's own mail app with their message
written out, and they send it from there.

### Icon and link preview

The browser-tab icon is `public/favicon.svg`. After changing it, run `node scripts/favicons.mjs` to remake the two
copies that cannot be SVG: `favicon.ico` and `apple-touch-icon.png` (for iPhone and iPad).

`public/og.png` is the picture that Facebook, Discord, X and the like show when the site is shared. It is drawn by
`scripts/og-image.mjs`, which needs Playwright (see the top of that file). Those sites keep their own copy of a
preview for a while, so a new image can take time to show up on links that were shared before.

### Certificates

They hang in the trophy shop. To add one, save it as a `.jpg` in `src/assets/certificates/<folder>/` and add a line for
it to the `certificates` list in `src/data/site.ts` (file name, title, one line of detail).

### Adding a project

Put its images in `src/assets/projects/my-project/`, then create `src/content/projects/my-project.md`:

```md
---
title: My Project
tagline: The one-line pitch, shown in bold.
gallery: # shown in this order; put the logo first
  - src: ../../assets/projects/my-project/logo.png
    alt: The My Project logo
  - src: ../../assets/projects/my-project/gameplay.png
    alt: What this screenshot shows
stack: [Godot 4, GDScript]
play: https://my-project.example.com # optional
source: https://github.com/you/my-project # optional
order: 5 # lower shows first
---

Write the description here in Markdown.
```

To add screenshots to an existing project, drop the files in its folder and add entries to its `gallery` list.
Images narrower than 400px are treated as pixel-art logos: they get a margin and stay sharp when scaled up.

## Deploying

`site` in `astro.config.mjs` is the address the site is published at; the link preview and canonical link are built
from it, so change it if the site moves. If the site will live under a sub-path
(for example `https://username.github.io/portfolio/`), also set `base: '/portfolio'`.

## Credits

- The character's poses come from the "male hero" animation template by Ozzbit Games, repainted. The template files
  are not in this repository.
- Tool icons: [Devicon](https://devicon.dev), MIT licence. Logos belong to their respective owners.
