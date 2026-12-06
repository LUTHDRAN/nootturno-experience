// Dev-only: side-by-side check of a figure sprite against a reference crop.
// ?only=lab-fig&fig=<art module>:<export>&ref=<image url>&ax=&ay=&rh=   (anchor + body height in ref px)  [&args={json}] [&bg=#hex]
// Panels: reference | reference with ours at 60% on top | ours alone.
import { el, fit, PAL, Q } from '../core/nx.js';
import { drawSprite } from '../core/ink.js';

export default {
  height: '100vh', theme: 'light',
  build(root) { this.cv = el('canvas', 'fill', root); },
  async resize() {
    const [mod, fn] = (Q.get('fig') || '').split(':');
    const img = new Image(); img.src = Q.get('ref');
    await img.decode();
    const make = (await import(`../art/${mod}.js`))[fn];
    const { ctx, w, h } = fit(this.cv);
    const pw = w / 3, s = Math.min(pw / img.width, h / img.height);
    const ax = +Q.get('ax') * s, ay = +Q.get('ay') * s, fh = +Q.get('rh') * s;
    const spr = make(fh, JSON.parse(Q.get('args') || '{}'));
    ctx.fillStyle = Q.get('bg') || PAL.white; ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, img.width * s, img.height * s);
    ctx.drawImage(img, pw, 0, img.width * s, img.height * s);
    drawSprite(ctx, spr, pw + ax, ay, 1, 0, 0.6);
    drawSprite(ctx, spr, pw * 2 + ax, ay);
    ctx.fillStyle = '#0c0'; ctx.fillRect(pw - 1, 0, 2, h); ctx.fillRect(pw * 2 - 1, 0, 2, h);
  },
};
