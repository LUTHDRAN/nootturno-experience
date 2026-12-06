#!/usr/bin/env node
// Headless Chrome screenshots at given scroll positions (no dependencies; talks CDP directly).
//   node tools/shot.mjs --out /tmp/a.jpg hall:0 hall:150 hall:300
//   options: --only a,b  (load just these scenes; default = scenes named in the shots)
//            --all       (load every scene)   --w 1440 --h 828   --cols 2   --q "hold=1&flavor=green"
//            --wait 450  (ms to settle after each jump)
// Each shot is "<sceneId>:<offset>", offset in % of viewport height past the scene top.
// Offsets clamp to the loaded page: negative offsets need the previous scene loaded too (--only a,b or --all).
// One shot + .png -> full-size PNG. Otherwise -> a contact sheet (row-major, in the order given).
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const args = process.argv.slice(2), opt = { w: 1440, h: 828, cols: 2, wait: 450, q: '', port: process.env.NX_PORT || 4173 };
const shots = [];
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '--all') opt.all = true;
  else if (a.startsWith('--')) opt[a.slice(2)] = args[++i];
  else shots.push(a);
}
if (!opt.out || !shots.length) { console.error('usage: shot.mjs --out file.jpg scene:offset [...]'); process.exit(2); }
const only = opt.all ? '' : `&only=${opt.only || [...new Set(shots.map(s => s.split(':')[0]))].join(',')}`;
const url = `http://127.0.0.1:${opt.port}/index.html?shot=1${only}${opt.q ? '&' + opt.q : ''}`;

const dir = mkdtempSync(join(tmpdir(), 'nxshot-'));
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', [
  '--headless=new', '--no-first-run', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--hide-scrollbars',
  '--force-device-scale-factor=1', '--ignore-gpu-blocklist', `--window-size=${opt.w},${opt.h}`, 'about:blank',
], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const done = code => { try { chrome.kill('SIGKILL'); } catch {} try { rmSync(dir, { recursive: true, force: true }); } catch {} process.exit(code); };

try {
  const pf = join(dir, 'DevToolsActivePort');
  for (let i = 0; i < 100 && !existsSync(pf); i++) await sleep(100);
  const port = readFileSync(pf, 'utf8').split('\n')[0];
  let page;
  for (let i = 0; i < 50 && !page; i++) {
    page = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(t => t.type === 'page');
    if (!page) await sleep(100);
  }
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0; const pending = new Map();
  ws.onmessage = ev => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m.result || m); pending.delete(m.id); }
    else if (m.method === 'Runtime.exceptionThrown') console.error('[page exception]', m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
    else if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type))
      console.error(`[page ${m.params.type}]`, m.params.args.map(a => a.value ?? a.description ?? '').join(' ').slice(0, 600));
  };
  const send = (method, params = {}) => new Promise(res => { pending.set(++id, res); ws.send(JSON.stringify({ id, method, params })); });
  const evalJs = async expr => (await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result?.value;

  await send('Emulation.setDeviceMetricsOverride', { width: +opt.w, height: +opt.h, deviceScaleFactor: 1, mobile: false });
  await send('Runtime.enable'); await send('Page.enable');
  await send('Page.navigate', { url });
  for (let i = 0; i < 100; i++) { if (await evalJs('!!(window.__nx && window.__nx.ready)')) break; await sleep(100); }
  await evalJs('document.fonts.ready.then(() => true)');
  await sleep(300);

  const files = [];
  for (const [i, s] of shots.entries()) {
    const [sc, off = '0'] = s.split(':');
    const ok = await evalJs(`window.__nx.jump(${JSON.stringify(sc)}, ${+off})`);
    if (!ok) console.error(`[shot] unknown scene "${sc}"`);
    await sleep(+opt.wait);
    const { data } = await send('Page.captureScreenshot', { format: 'png' });
    const f = shots.length === 1 && opt.out.endsWith('.png') ? opt.out : join(dir, `s${String(i).padStart(2, '0')}.png`);
    writeFileSync(f, Buffer.from(data, 'base64')); files.push(f);
  }
  if (!(shots.length === 1 && opt.out.endsWith('.png'))) {
    const cols = Math.min(+opt.cols, files.length), cw = cols === 1 ? Math.min(+opt.w, 1600) : Math.floor(1920 / cols);
    const draw = shots.map((s, i) => `[${i}]scale=${cw}:-1[v${i}]`).join(';'); // cells are in row-major shot order
    const lay = files.map((_, i) => `${(i % cols) * (cw + 6)}_${Math.floor(i / cols) * (Math.round(cw * opt.h / opt.w) + 6)}`).join('|');
    const fc = files.length === 1 ? `${draw};[v0]null[o]` : `${draw};${files.map((_, i) => `[v${i}]`).join('')}xstack=inputs=${files.length}:layout=${lay}:fill=0x00ff00[o]`;
    execFileSync('ffmpeg', ['-v', 'error', '-y', ...files.flatMap(f => ['-i', f]), '-filter_complex', fc, '-map', '[o]', '-frames:v', '1', '-q:v', '2', opt.out]);
  }
  console.log('wrote', opt.out);
  done(0);
} catch (e) { console.error('[shot] failed:', e); done(1); }
