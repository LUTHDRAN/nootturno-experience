# The Nootturno Experience — recreation

A from-scratch recreation of the scroll-driven illustrated 3D story shown in the reference
screen recording. Everything on screen is drawn in code (Canvas 2D + three.js); there are no
image assets and no build step.

> The original site, its name, logo and artwork belong to their owner. This copy is a local
> study. Swap the brand marks and copy before putting it anywhere public.

![Storyboard: all 16 scenes in scroll order](docs/screenshots/00-storyboard.jpg)

Every picture in this README is a capture of the running site (`tools/shot.mjs`, 1440×828).
The site itself still loads no image files.

## Run

```sh
cd ~/nootturno-experience
python3 -m http.server 4173      # any static server works (ES modules need http://)
open http://127.0.0.1:4173
```

Scroll. Interactive beats use the round cursor label: hold & move (curtain), choose flavor
(bottles — recolours the rest of the story), hold & pour, hold.

## Gallery

In scroll order. Click a picture for full size.

| | |
| --- | --- |
| **1 · Hero** — sky, logotype, cloud bank<br>![Hero title](docs/screenshots/01-hero.jpg) | **1 · Hero** — the hooded saint walks out of the clouds<br>![Hero saint](docs/screenshots/02-hero.jpg) |
| **2 · Profile** — bust breaking out of its frame<br>![Profile](docs/screenshots/03-profile.jpg) | **3 · Stairs** — 3D stair to the monolith<br>![Stairs](docs/screenshots/04-stairs.jpg) |
| **4 · Portal** — the red disc, camera tilting down<br>![Portal](docs/screenshots/05-portal.jpg) | **5 · Curtain** — hold & move<br>![Curtain](docs/screenshots/06-curtain.jpg) |
| **6 · Window** — shadow in the sun<br>![Window](docs/screenshots/07-window.jpg) | **7 · Dusk** — line-screen dissolve to dark<br>![Dusk](docs/screenshots/08-dusk.jpg) |
| **8 · Hall** — burning columns (3D)<br>![Hall, fire](docs/screenshots/09-hall.jpg) | **8 · Hall** — the hall turns red, the saint walks in<br>![Hall, red](docs/screenshots/10-hall.jpg) |
| **8 · Hall** — exit with the feet close-up<br>![Hall exit](docs/screenshots/11-hall.jpg) | **9 · Pedestal** — three vessels<br>![Pedestal](docs/screenshots/12-pedestal.jpg) |
| **10 · Bottles** — choose flavor<br>![Bottles](docs/screenshots/13-bottles.jpg) | **11 · Pour** — hold & pour<br>![Pour](docs/screenshots/14-pour.jpg) |
| **11 · Pour** — the robe takes the flavour colour<br>![Drink](docs/screenshots/15-pour.jpg) | **12 · Eyes** — hold<br>![Eyes](docs/screenshots/16-eyes.jpg) |
| **13 · Vortex** — the tumble<br>![Vortex](docs/screenshots/17-vortex.jpg) | **14 · Ruins** — leaning columns<br>![Ruins](docs/screenshots/18-ruins.jpg) |
| **15 · Temple** — title band over the colonnade (3D)<br>![Temple title](docs/screenshots/19-temple.jpg) | **15 · Temple** — the walk-in<br>![Temple walk-in](docs/screenshots/20-temple.jpg) |
| **16 · End**<br>![End](docs/screenshots/21-end.jpg) | |

### Flavour variants

Clicking a bottle recolours every later scene.

| Green | Yellow |
| --- | --- |
| ![Pour scene, green flavour](docs/screenshots/22-pour-green.jpg) | ![Temple scene, yellow flavour](docs/screenshots/23-temple-yellow.jpg) |

## Layout

| Path | What |
| --- | --- |
| `index.html`, `css/` | Shell, HUD and caption styles, local `@font-face` rules |
| `js/core/nx.js` | Shared state, palette, small helpers |
| `js/core/engine.js` | Scene loader, smoothed scroll loop, per-scene progress |
| `js/core/ink.js` | 2D engraving toolkit (line screens, brush strokes, sprites) |
| `js/core/gl.js` | Shared three.js renderer, engraving shader material, billboards |
| `js/core/hud.js` | Logo, nav, sound toggle, scroll thumb, cursor label |
| `js/art/figure.js` | Data-driven figure renderer: every view of the saint is a layer list in body-height units |
| `js/art/` | Drawings: logotype, the saint's poses (`saint-*.js`, `*-data.js`), hands, eyes, bottle, props |
| `js/scenes/` | One module per story beat; order in `js/scenes/index.js` |
| `tools/shot.mjs` | Headless Chrome screenshots / contact sheets at scroll offsets |
| `tools/fetch_fonts.py` | Re-downloads the web fonts into `fonts/` |
| `docs/screenshots/` | Captures of every scene, used by this README only |

## Scene contract

```js
export default {
  id: 'hall', height: '560vh', bg: '#1b1819', theme: 'dark',   // theme may be f => 'light'|'dark'|'red'|'gray'
  build(root, nx) {},     // create DOM / canvases / 3D world once
  resize(nx) {},          // size canvases, bake static art (also runs on flavour change)
  update(f, nx) {},       // every frame while near the viewport
};
// f: { y, sv, p, q, vw, vh, u, t, dt, pointer: {nx, ny, down, hold}, flavor }
```

`f.q` is 0→1 while a `.stage` (sticky, 100vh) is pinned; `f.sv` is screens scrolled past the
scene top. `js/scenes/hall.js` is the reference implementation.

## Dev

```sh
node tools/shot.mjs --cols 3 --out /tmp/hall.jpg hall:0 hall:200 hall:400   # only loads "hall"
node tools/shot.mjs --all --out /tmp/page.png hero:0
```

Figure check: `?only=lab-fig&fig=<art module>:<export>&ref=<image url>&ax=&ay=&rh=` draws a sprite next to and over
any reference image you serve yourself (nothing is bundled).

URL switches: `?only=a,b` (load a subset), `?s=<scene>&o=<% of viewport>` (jump),
`?flavor=green`, `?shot=1` (no smoothing).

## Third-party

- three.js r187 (MIT), vendored in `js/vendor/`.
- Fonts (SIL OFL): Cinzel, Montserrat, Noto Serif Display, Sacramento, in `fonts/`.
