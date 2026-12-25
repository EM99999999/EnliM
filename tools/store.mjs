// Makes the public privacy page and the pages' texts from one source: node tools/store.mjs
import { writeFileSync } from 'node:fs';
import { POLICY, DATE } from '../www/js/privacy.js';
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
writeFileSync(new URL('../store/privacy.html', import.meta.url), `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>Ronin's Gate privacy policy</title>
<meta name="claude:search" content="The privacy policy of Ronin's Gate, a samurai survival game for Android. A plain text page that explains what stays on the phone, what Google uses for ads and payments, and the player's choices and rights.">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>:root{color-scheme:light dark;--bg:light-dark(#fff,#0f0c11);--ink:light-dark(#17121a,#f3ebdc);--dim:light-dark(#655d68,#b3a9a4);--red:light-dark(#a8141f,#ff7a7a)}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}body{margin:0;background:var(--bg);color:var(--ink);font:17px/1.6 Georgia,serif;overflow-wrap:break-word}main{max-width:680px;margin:auto;padding:48px 20px 72px}h1{font-size:clamp(32px,8vw,46px);line-height:1.08;margin:0 0 8px;text-wrap:balance}h2{font-size:21px;margin:34px 0 6px;color:var(--red)}p{margin:0}small{color:var(--dim);font-size:15px}</style></head>
<body><main><h1>Ronin's Gate privacy policy</h1><small>Valid from ${DATE}</small>
${POLICY.map(([h, t]) => `<h2>${esc(h)}</h2><p>${esc(t)}</p>`).join('\n')}
</main></body></html>
`);
