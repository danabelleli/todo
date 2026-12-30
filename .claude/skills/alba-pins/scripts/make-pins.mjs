// node .claude/skills/alba-pins/scripts/make-pins.mjs <folder copied from template/>
// Photographs the real planner with made-up data, then exports every .pin as out/<id>.png at 2000 x 3000.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = process.cwd(), dir = path.resolve(process.argv[2] ?? '');
if (!process.argv[2] || !fs.existsSync(`${dir}/pins.html`) || !fs.existsSync(`${root}/site/icon.svg`)) {
  console.error('Run from the project folder, with the folder that holds pins.html.'); process.exit(1);
}
const VITE = 5196, PINS = 5195, wait = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (what, fn) => { for (let i = 0; i < 75; i++) { const v = await fn().catch(() => null); if (v) return v; await wait(200); } throw Error(`Timed out: ${what}`); };
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'alba-pins-')), children = [];
const start = (cmd, args) => children.push(spawn(cmd, args, { stdio: 'ignore' }));
const types = { '.html': 'text/html', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const server = http.createServer((q, s) => {
  const url = decodeURIComponent(new URL(q.url, 'http://x').pathname), base = url.startsWith('/site/') ? root : dir, file = path.join(base, url);
  if (!file.startsWith(base) || !fs.existsSync(file)) { s.statusCode = 404; return s.end(); }
  s.setHeader('Content-Type', types[path.extname(file)] ?? 'application/octet-stream'); fs.createReadStream(file).pipe(s);
}).listen(PINS, '127.0.0.1');

async function open(ws, url, width, height, init) {
  const sock = new WebSocket(ws), waiting = {}; let id = 0;
  await new Promise((r) => { sock.onopen = r; });
  sock.onmessage = (e) => { const m = JSON.parse(e.data); waiting[m.id]?.(m); };
  const call = (method, params = {}) => new Promise((ok, no) => { waiting[++id] = (m) => (m.error ? no(Error(m.error.message)) : ok(m.result)); sock.send(JSON.stringify({ id, method, params })); });
  const run = async (expression) => { const r = await call('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description); return r.result.value; };
  const shot = async (file, clip) => fs.writeFileSync(file, Buffer.from((await call('Page.captureScreenshot', { format: 'png', ...(clip && { clip: { ...clip, scale: 1 }, captureBeyondViewport: true }) })).data, 'base64'));
  await call('Page.enable');
  await call('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: false });
  if (init) await call('Page.addScriptToEvaluateOnNewDocument', { source: init });
  await call('Page.navigate', { url });
  return { run, shot };
}

// Runs inside the planner page before it loads: sets the clock and the made-up data.
function seed(s) {
  const Real = Date, off = new Real(...s.now).getTime() - Real.now();
  window.Date = class extends Real { constructor(...a) { if (a.length) super(...a); else super(Real.now() + off); } static now() { return Real.now() + off; } };
  let id = 1; const pair = (x) => (Array.isArray(x) ? x : [x, false]);
  const goals = (l = []) => JSON.stringify([0, 1, 2].map((i) => { const [text, done] = pair(l[i] ?? ''); return { id: id++, text, done }; }));
  const todos = (l = []) => JSON.stringify(l.map(pair).map(([content, isChecked]) => ({ id: id++, content, isChecked })));
  const blocks = (s.blocks ?? []).map((b) => ({ ...b, id: id++, tasks: b.tasks.map(pair).map(([text, done]) => ({ id: id++, text, done })) }));
  const all = { userName: s.userName, activeTab: s.tab, firstOpenedOn: 'x', scheduleColorsMigrated: '1', goals: goals(s.goals), todos: todos(s.todos), weeklyGoals: goals(s.weeklyGoals), weeklyTodos: todos(s.weeklyTodos), scheduleEvents: JSON.stringify(blocks) };
  for (const [k, v] of Object.entries(s.extra ?? {})) all[k] = typeof v === 'string' ? v : JSON.stringify(v);
  for (const k in all) localStorage.setItem(k, all[k]);
}

try {
  const scenes = fs.existsSync(`${dir}/scenes.mjs`) ? (await import(pathToFileURL(`${dir}/scenes.mjs`))).default : [];
  if (scenes.length) start(process.execPath, ['node_modules/vite/bin/vite.js', '--port', VITE, '--strictPort', '--host', '127.0.0.1']);
  start('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank']);
  const port = await until('Chrome', async () => fs.readFileSync(`${profile}/DevToolsActivePort`, 'utf8').split('\n')[0]);
  const tab = async (...a) => open((await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json()).webSocketDebuggerUrl, ...a);

  for (const s of scenes) {
    await until('planner', () => fetch(`http://127.0.0.1:${VITE}/`));
    const p = await tab(`http://127.0.0.1:${VITE}/`, s.width, s.height, `(${seed})(${JSON.stringify(s)})`);
    await until(s.name, () => p.run(`document.querySelectorAll('nav button').length > 2`));
    await p.run(`document.fonts.ready.then(() => 1)`); await wait(500);
    const hour = s.tab === 'weekly' ? 60 : 144; // px per hour, from scheduleUtils.js; the day starts at 5
    await p.run(`(() => { const st = document.createElement('style'); st.textContent = '*{scrollbar-width:none!important}'; document.head.append(st);
      const el = [...document.querySelectorAll('div')].find((x) => /auto|scroll/.test(getComputedStyle(x).overflowY) && x.scrollHeight > x.clientHeight + 300);
      if (el && ${s.scrollTo != null}) el.scrollTop = ${((s.scrollTo ?? 5) - 5) * hour}; })()`);
    await wait(250); await p.shot(`${dir}/${s.name}.png`); console.log('planner', s.name);
  }

  const p = await tab(`http://127.0.0.1:${PINS}/pins.html`, 1000, 1500);
  await until('pins.html', () => p.run('window.ready')); await p.run(`document.fonts.ready.then(() => 1)`); await wait(300);
  const pins = await p.run(`[...document.querySelectorAll('.pin')].map((pin) => { const b = pin.getBoundingClientRect(), warn = [];
    const h = pin.querySelector('h1'), r = document.createRange(); if (h) r.selectNodeContents(h);
    if (h) for (const x of r.getClientRects()) if (x.right > b.right - 50 || x.left < b.left + 40) { warn.push('headline is too close to the edge'); break; }
    const win = pin.querySelector('.win'), above = pin.querySelector('.sub') ?? h;
    if (win && above && above.getBoundingClientRect().bottom > win.getBoundingClientRect().top) warn.push('text runs under the window');
    for (const i of pin.querySelectorAll('img')) if (!i.naturalWidth) warn.push('missing image ' + i.getAttribute('src'));
    return { id: pin.id, warn, clip: { x: 0, y: b.top + scrollY, width: 1000, height: 1500 } }; })`);
  fs.mkdirSync(`${dir}/out`, { recursive: true });
  for (const x of pins) { await p.shot(`${dir}/out/${x.id}.png`, x.clip); console.log('pin', x.id, x.warn.length ? 'CHECK: ' + x.warn.join('; ') : 'ok'); }
} catch (e) { console.error(e.message); process.exitCode = 1; }
finally {
  server.close(); server.closeAllConnections(); children.forEach((c) => c.kill()); await wait(400);
  fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); process.exit();
}
