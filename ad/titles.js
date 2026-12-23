// Draws the words of the film as pictures: node ad/titles.js <folder> <tall|wide> <width>
// Every title becomes three layers (shadow, glow, letters) that finish.py puts on the film.
const fs = require('fs'), path = require('path'), { chromium } = require('playwright'), PLAN = require('./plan.js'), [out, kind, width] = process.argv.slice(2), tall = kind === 'tall', W = +width, H = Math.round(tall ? W * 16 / 9 : W * 9 / 16);
const COL = { pink: ['#ff2a68', '#ffe6ec'], amber: ['#ff9d1c', '#fff2d8', 1], ice: ['#25b9ff', '#e6f7ff'], red: ['#ff3a2a', '#ffe9e2'], green: ['#25d98a', '#e6fff2'] };
(async () => {
  fs.mkdirSync(out, { recursive: true }); const b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: 400, height: 300 } })).newPage(), font = f => 'data:font/woff2;base64,' + fs.readFileSync(f).toString('base64');
  await p.setContent(`<style>@import url('https://fonts.googleapis.com/css2?family=Saira+Condensed:wght@600;700&family=Tilt+Neon&display=swap');</style><p style="font:700 20px 'Saira Condensed'">a</p><p style="font:20px 'Tilt Neon'">a</p>`, { waitUntil: 'networkidle' });
  const ok = await p.evaluate(async () => { await Promise.all(['700 40px "Saira Condensed"', '40px "Tilt Neon"'].map(f => document.fonts.load(f, 'Night $'))); return [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family); }); if (!ok.some(f => /Tilt/.test(f)) || !ok.some(f => /Saira/.test(f))) { console.log('fonts missing', ok); process.exit(1); }
  const list = [], draw = async (name, word, small) => {
    const r = await p.evaluate(([W, H, tall, big, small, glow, core, warm]) => {
      const U = W / (tall ? 1080 : 1920), lines = big.split('|'), max = W * (tall ? .84 : .8), m = document.createElement('canvas').getContext('2d'); let s = (tall ? 178 : 176) * U; const F = s => `${s}px "Tilt Neon"`, wide = () => { m.font = F(s); return Math.max(...lines.map(l => m.measureText(l).width)); }; while (wide() > max) s *= .97;
      const sm = (tall ? 62 : 56) * U, S = `700 ${sm}px "Saira Condensed"`; m.font = S; m.letterSpacing = `${sm * .035}px`; const sw = small ? m.measureText(small).width : 0, w0 = Math.max(wide(), sw), lh = s * .98, pad = Math.ceil(s * .75), w = Math.ceil(w0 + pad * 2), h = Math.ceil(lh * lines.length + (small ? sm * 1.45 : 0) + pad * 2), cx = w / 2, y0 = pad + lh * .5, ys = pad + lh * lines.length + sm * .72;
      const layer = (f, hue) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle'; f(x); if (hue) { const d = x.getImageData(0, 0, w, h), q = d.data, b = [1, 3, 5].map(i => parseInt(hue.slice(i, i + 2), 16)), top = Math.max(...b); for (let i = 0; i < q.length; i += 4) { const k = Math.max(q[i], q[i + 1], q[i + 2]) / top; for (let j = 0; j < 3; j++) q[i + j] = q[i + j] * .3 + b[j] * k * .7; } x.putImageData(d, 0, 0); } return c.toDataURL('image/png'); }, text = (x, one) => { x.font = F(s); lines.forEach((l, i) => one(l, cx, y0 + i * lh, 0)); if (small) { x.font = S; x.letterSpacing = `${sm * .035}px`; one(small, cx, ys, 1); x.letterSpacing = '0px'; } };
      const blur = (x, r) => { x.filter = `blur(${r}px)`; };
      const shadow = layer(x => { x.fillStyle = '#000'; for (const [r, a] of [[s * .24, .55], [s * .07, .5]]) { blur(x, r); x.globalAlpha = a; text(x, (t, X, Y) => { x.lineWidth = s * .16; x.lineJoin = 'round'; x.strokeStyle = '#000'; x.strokeText(t, X, Y); x.fillText(t, X, Y); }); } });
      const light = layer(x => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'lighter'; x.fillStyle = x.strokeStyle = glow; for (const [r, a, l] of [[s * .2, .75, .1], [s * .075, .8, .05], [s * .022, .8, .02]]) { blur(x, r); x.globalAlpha = a; text(x, (t, X, Y, small) => { if (small) return; x.lineWidth = s * l; x.lineJoin = 'round'; x.strokeText(t, X, Y); x.fillText(t, X, Y); }); } }, warm && glow); // the layers of light clip where they overlap, which turns amber into lime: bring the colour back
      const face = layer(x => text(x, (t, X, Y, small) => { if (small) { x.fillStyle = '#ffffff'; x.fillText(t, X, Y); return; } x.fillStyle = glow; x.lineWidth = s * .018; x.lineJoin = 'round'; x.strokeStyle = glow; x.strokeText(t, X, Y); x.fillStyle = core; x.fillText(t, X, Y); }));
      return { shadow, light, face, w, h, s, y: pad + lh * lines.length / 2 };
    }, [W, H, tall, word, small, ...COL[draw.col]]);
    for (const k of ['shadow', 'light', 'face']) fs.writeFileSync(path.join(out, `${name}-${k}.png`), Buffer.from(r[k].split(',')[1], 'base64')); return { name, w: r.w, h: r.h, y: r.y };
  };
  let i = 0; for (const t of PLAN.WORDS) {
    draw.col = t.col; const word = tall && t.cut || t.big, o = { on: t.on, off: t.off, city: t.city || 0, hi: t.hi || 0, frames: [] };
    if (t.from) for (let k = 0; k <= 22; k++) { const u = 1 - Math.pow(1 - k / 22, 3); o.frames.push(await draw(`t${i}-${k}`, word, 'Club worth $' + Math.round(t.from + (t.to - t.from) * u).toLocaleString('en-US'))); } else o.frames.push(await draw(`t${i}`, word, t.small)); list.push(o); i++;
  }
  fs.writeFileSync(path.join(out, 'words.json'), JSON.stringify({ W, H, tall, len: PLAN.LEN, cut: PLAN.CUT, words: list })); await b.close(); console.log(`${list.length} titles, ${W}x${H}`);
})();
