# The Nootturno Experience — recreation

A from-scratch recreation of the scroll-driven illustrated 3D story shown in the reference
screen recording. Everything on screen is drawn in code (Canvas 2D + three.js); there are no
image assets and no build step.

> The original site, its name, logo and artwork belong to their owner. This copy is a local
> study. Swap the brand marks and copy before putting it anywhere public.

## Run

```sh
cd ~/nootturno-experience
python3 -m http.server 4173      # any static server works (ES modules need http://)
open http://127.0.0.1:4173
```

Scroll. Interactive beats use the round cursor label: hold & move (curtain), choose flavor
(bottles — recolours the rest of the story), hold & pour, hold.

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
