// Films shots: node ad/film.js <folder for the frames> <tall|wide> <width> <shot[:from-to|:f,f,f]> ...
// Runs a small web server for the film page, opens it in Chromium and saves every frame as a PNG.
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..'), [out, kind, width, ...jobs] = process.argv.slice(2), tall = kind === 'tall', W = +width, H = Math.round(tall ? W * 16 / 9 : W * 9 / 16), Q = process.env.Q === undefined ? 2 : +process.env.Q;
const TYPE = { html: 'text/html', js: 'text/javascript', css: 'text/css' };
const srv = http.createServer((q, r) => {
  const u = new URL(q.url, 'http://x');
  if (q.method === 'POST') { const f = path.join(out, path.normalize('/' + u.searchParams.get('f'))); fs.mkdirSync(path.dirname(f), { recursive: true }); q.pipe(fs.createWriteStream(f)).on('finish', () => r.end('ok')); return; }
  const f = path.join(ROOT, path.normalize(decodeURIComponent(u.pathname))); if (!f.startsWith(ROOT + '/') || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPE[f.split('.').pop()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
srv.listen(0, '127.0.0.1', async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=' + (process.env.ANGLE || 'gl-egl'), '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', ...(process.env.ANGLE === 'vulkan' ? ['--enable-features=Vulkan', '--disable-vulkan-surface'] : [])] }); let bad = 0;
  const p = await (await b.newContext({ viewport: { width: W, height: H } })).newPage(); p.on('pageerror', e => { bad++; console.log('ERROR', e.stack.slice(0, 700)); }); p.on('console', m => { const t = m.text(); if (!/ReadPixels|GPU stall/.test(t)) console.log(t.slice(0, 1500)); });
  try {
    let used = 0; if (process.env.JS) await p.addInitScript(process.env.JS); const open = async () => { await p.goto(`http://127.0.0.1:${srv.address().port}/ad/film.html`, { timeout: 60000 }); return p.evaluate(([w, h, q]) => { FILM.size(w, h); FILM.quality(q); const g = FILM.view.r.getContext(), i = g.getExtension('WEBGL_debug_renderer_info'); return i ? g.getParameter(i.UNMASKED_RENDERER_WEBGL) : '?'; }, [W, H, Q]); }; console.log(await open());
    for (const j of jobs) { if (used) await open(); used = 1; const [shot, range] = j.split(':'), o = { shot, tall }; if (range && range.includes('-')) [o.from, o.to] = range.split('-').map(Number); else if (range) o.only = range.split(',').map(Number); const t = Date.now(), ms = await p.evaluate(o => FILM.shoot(o), o); console.log(`${shot} done, ${ms} ms a frame, ${((Date.now() - t) / 1000).toFixed(0)} s in all`); }
  } catch (e) { bad++; console.log('FAILED', e.message.slice(0, 900)); }
  await b.close(); srv.close(); process.exit(bad ? 1 : 0);
});
