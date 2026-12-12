// Makes the Google Play graphics in store/graphics from the real app screens in store/make/screens.
// Each picture is an HTML page drawn by headless Edge (or Chrome), saved as a 24-bit PNG with no alpha.
//
//   node store/make/compose.mjs            all of them
//   node store/make/compose.mjs 03 feature only these
//
// Screens are 1080 × 2400 emulator captures (see README.md in this folder for how to take them).

import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { PNG } from 'pngjs';

const here = dirname(fileURLToPath(import.meta.url));
const app = join(here, '..', '..');
const out = join(app, 'store', 'graphics');
const fontDir = join(app, 'node_modules', '@expo-google-fonts');
const url = (p) => pathToFileURL(p).href;

// Poster and print (DESIGN.md): bold sans titles, the serif for your words, Bebas only for the wordmark.
const FONTS = {
  bebas: url(join(fontDir, 'bebas-neue', '400Regular', 'BebasNeue_400Regular.ttf')),
  sans: url(join(fontDir, 'instrument-sans', '400Regular', 'InstrumentSans_400Regular.ttf')),
  sansBold: url(join(fontDir, 'instrument-sans', '700Bold', 'InstrumentSans_700Bold.ttf')),
  serif: url(join(fontDir, 'instrument-serif', '400Regular', 'InstrumentSerif_400Regular.ttf')),
};
const ICON = url(join(app, 'assets', 'icon.png'));
const screen = (name) => url(join(here, 'screens', `${name}.png`));

// The phone screenshots, in store order: the screen (or two, side by side) and the caption.
export const SHOTS = [
  { file: '01', screens: ['diary'], title: ['Your diary,', 'month by month'], line: 'Films, series and anime with half stars, hearts, reviews and rewatches.' },
  { file: '02', screens: ['home'], title: ['What’s', 'up next'], line: 'The next episode with its picture, your week day by day, and picks from what you loved.' },
  { file: '03', screens: ['title', 'title-more'], title: ['Everything', 'about a title'], line: 'IMDb, Rotten Tomatoes and Metacritic scores, cast, and where to stream it.' },
  { file: '04', screens: ['episodes', 'episodes-list'], title: ['Episode by', 'episode'], line: 'Tick them off on any day: today, yesterday, or one you don’t remember.' },
  { file: '05', screens: ['story'], title: ['Your month', 'as a story'], line: 'Posters, List or Spotlight, in eight palettes. Share it to Instagram or anywhere.' },
  { file: '06', screens: ['memory'], title: ['Keep the', 'memory'], line: 'Your photo from the night as a print, with filters and words.' },
  { file: '07', screens: ['discover'], title: ['Find your', 'next favourite'], line: 'Award winners, curated lists, and what’s on your streaming services.' },
  { file: '08', screens: ['pick'], title: ['Can’t decide?', 'Pick for me'], line: 'Shuffle your watchlist and let Watch Heart choose tonight’s watch.' },
];

const base = `
@font-face { font-family: Bebas; src: url('${FONTS.bebas}'); }
@font-face { font-family: Sans; src: url('${FONTS.sans}'); }
@font-face { font-family: Sans; font-weight: 700; src: url('${FONTS.sansBold}'); }
@font-face { font-family: Serif; src: url('${FONTS.serif}'); }
* { box-sizing: border-box; margin: 0; padding: 0; }
:root { --bg: #100E0C; --ink: #F3EDE2; --muted: #A69C90; --gold: #F5B53D; }
html, body { background: var(--bg); overflow: hidden; }
body { position: relative; color: var(--ink); font-family: Sans, sans-serif; -webkit-font-smoothing: antialiased; }
/* One soft gold light from above, as a projector would throw it. */
.glow { position: absolute; inset: 0; background: radial-gradient(ellipse 75% 34% at 50% 0%, rgba(245,181,61,0.16), rgba(245,181,61,0) 70%); }
/* The wordmark, as in the app's header: the icon, WATCH in cream and HEART in gold. */
.brand { display: inline-flex; align-items: center; gap: 14px; }
.brand img { width: 52px; height: 52px; border-radius: 12px; }
.brand b { font-family: Bebas; font-weight: 400; font-size: 44px; letter-spacing: 2px; line-height: 1; padding-top: 4px; }
.brand b i { font-style: normal; color: var(--gold); }
h1 { font-weight: 700; line-height: 1.02; letter-spacing: -0.02em; }
h1 .a { color: var(--ink); display: block; } h1 .b { color: var(--gold); display: block; }
.line { font-family: Serif; color: var(--muted); }
.phone { position: absolute; background: #070605; border: 3px solid #2E2924; box-shadow: 0 0 0 10px #1B1815, 0 40px 120px rgba(0,0,0,0.7); overflow: hidden; }
.phone .scr { position: absolute; overflow: hidden; background: var(--bg); }
.phone .scr img { display: block; width: 100%; }
`;

function shotPage(s) {
  const pair = s.screens.length === 2;
  const phones = pair
    ? `<div class="phone a"><div class="scr"><img src="${screen(s.screens[0])}"></div></div>
<div class="phone b"><div class="scr"><img src="${screen(s.screens[1])}"></div></div>`
    : `<div class="phone one"><div class="scr"><img src="${screen(s.screens[0])}"></div></div>`;
  return `<!doctype html><html><head><meta charset="utf-8"><style>${base}
body { width: 1080px; height: 1920px; }
.head { position: absolute; left: 70px; right: 70px; top: 86px; text-align: center; }
h1 { font-size: 104px; margin-top: 44px; }
.line { margin: 30px auto 0; max-width: 880px; font-size: 44px; line-height: 1.22; }
.phone.one { left: 140px; width: 800px; top: 690px; height: 1800px; border-radius: 76px; }
.phone.one .scr { inset: 14px; border-radius: 62px; }
.phone.a, .phone.b { width: 520px; height: 1160px; border-radius: 52px; }
.phone.a .scr, .phone.b .scr { inset: 10px; border-radius: 42px; }
.phone.a { left: 64px; top: 690px; } .phone.b { left: 496px; top: 790px; }
</style></head><body>
<div class="glow"></div>
<div class="head">
  <div class="brand"><img src="${ICON}"><b>WATCH <i>HEART</i></b></div>
  <h1><span class="a">${s.title[0]}</span><span class="b">${s.title[1]}</span></h1>
  <p class="line">${s.line}</p>
</div>
${phones}
</body></html>`;
}

function featurePage() {
  return `<!doctype html><html><head><meta charset="utf-8"><style>${base}
body { width: 1024px; height: 500px; }
.glow { background: radial-gradient(ellipse 55% 80% at 78% 30%, rgba(245,181,61,0.16), rgba(245,181,61,0) 70%); }
.left { position: absolute; left: 60px; top: 0; bottom: 0; width: 480px; display: flex; flex-direction: column; justify-content: center; }
.brand { display: flex; align-items: center; gap: 18px; }
.brand img { width: 74px; height: 74px; border-radius: 17px; }
.brand b { white-space: nowrap; font-family: Bebas; font-weight: 400; font-size: 76px; letter-spacing: 3px; line-height: 1; padding-top: 8px; }
.brand b i { font-style: normal; color: var(--gold); }
h1 { font-size: 44px; margin-top: 24px; }
.line { margin-top: 14px; font-size: 26px; line-height: 1.25; }
.phone { width: 236px; height: 524px; border-radius: 30px; box-shadow: 0 0 0 6px #1B1815, 0 24px 60px rgba(0,0,0,0.7); }
.phone .scr { inset: 7px; border-radius: 24px; }
.p1 { left: 560px; top: 70px; } .p2 { left: 770px; top: 26px; }
</style></head><body>
<div class="glow"></div>
<div class="left">
  <div class="brand"><img src="${ICON}"><b>WATCH <i>HEART</i></b></div>
  <h1><span class="a">Every film you watch,</span><span class="b">kept in your own diary</span></h1>
  <p class="line">For films, series and anime. Rate, review, track episodes and share your month as a story.</p>
</div>
<div class="phone p1"><div class="scr"><img src="${screen('diary')}"></div></div>
<div class="phone p2"><div class="scr"><img src="${screen('home')}"></div></div>
</body></html>`;
}

// ---- Headless browser over the DevTools protocol (Node's own WebSocket, no packages) ----------------

const BROWSERS = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
];

async function browser() {
  const exe = BROWSERS.find(existsSync);
  if (!exe) throw new Error('Needs Edge or Chrome');
  const profile = mkdtempSync(join(tmpdir(), 'wh-store-'));
  const port = 9400 + Math.floor(Math.random() * 400);
  const proc = spawn(exe, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });
  let target;
  for (let i = 0; i < 80 && !target; i++) {
    try {
      target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page');
    } catch {
      await new Promise((r) => setTimeout(r, 250));
    }
  }
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r, { once: true }));
  let id = 0;
  const waiting = new Map();
  ws.addEventListener('message', (m) => {
    const msg = JSON.parse(m.data);
    if (msg.id && waiting.has(msg.id)) {
      waiting.get(msg.id)(msg);
      waiting.delete(msg.id);
    }
  });
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const mine = ++id;
      waiting.set(mine, (msg) => (msg.error ? reject(new Error(`${method}: ${msg.error.message}`)) : resolve(msg.result)));
      ws.send(JSON.stringify({ id: mine, method, params }));
    });
  await send('Page.enable');
  return {
    send,
    close() {
      ws.close();
      proc.kill();
      setTimeout(() => { try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 400 }); } catch { /* Edge still holds it; Windows clears Temp */ } }, 1500);
    },
  };
}

async function render(b, html, width, height, file) {
  const page = join(tmpdir(), `wh-store-${process.pid}.html`);
  writeFileSync(page, html);
  await b.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  await b.send('Page.navigate', { url: url(page) });
  // Wait for the fonts and every picture.
  const ready = `Promise.all([document.fonts.ready, ...[...document.images].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; }))])
    .then(() => [...document.images].filter(i => !i.naturalWidth).map(i => i.src))`;
  let broken = [];
  for (let i = 0; i < 20; i++) {
    await new Promise((r) => setTimeout(r, 250));
    try {
      broken = (await b.send('Runtime.evaluate', { expression: ready, awaitPromise: true, returnByValue: true })).result.value;
      if (Array.isArray(broken)) break;
    } catch {}
  }
  if (broken?.length) throw new Error(`Missing pictures: ${broken.join(', ')}`);
  const { data } = await b.send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width, height, scale: 1 } });
  // Play wants 24-bit PNG with no alpha: drop the alpha channel.
  const png = PNG.sync.read(Buffer.from(data, 'base64'));
  writeFileSync(file, PNG.sync.write(png, { colorType: 2, inputHasAlpha: true }));
  rmSync(page, { force: true });
  console.log(`${file.slice(app.length + 1)}  ${png.width}×${png.height}`);
}

const only = process.argv.slice(2);
const want = (k) => !only.length || only.includes(k);
const b = await browser();
try {
  for (const s of SHOTS) {
    if (want(s.file)) await render(b, shotPage(s), 1080, 1920, join(out, 'screenshots', `${s.file}.png`));
  }
  if (want('feature')) await render(b, featurePage(), 1024, 500, join(out, 'feature-graphic.png'));
  if (only.includes('icon')) {
    // The 512 icon is the app icon, scaled down. Only on request (`node compose.mjs icon`): it changes only with the logo.
    await render(b, `<!doctype html><style>*{margin:0}body{background:#100E0C}img{display:block;width:512px;height:512px}</style><img src="${ICON}">`, 512, 512, join(out, 'icon-512.png'));
  }
} finally {
  b.close();
}
