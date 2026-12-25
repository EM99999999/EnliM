// Puts the game into www/ for the app and writes the AdMob ids from ads.json where Android and iPhone want them.
// node build.mjs           test app with Google's test ads
// node build.mjs --store   for the stores: refuses test ids
import { cpSync, rmSync, mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url)), game = join(here, '..'), www = join(here, 'www'), store = process.argv.includes('--store'), read = f => readFileSync(f, 'utf8'), stop = m => { console.error('\n' + m + '\n'); process.exit(1); };
const ids = JSON.parse(read(join(here, 'ads.json'))), TEST = 'ca-app-pub-3940256099942544';
for (const p of ['android', 'ios']) { if (!/^ca-app-pub-\d{16}~\d{10}$/.test(ids[p].app)) stop(`ads.json: the ${p} "app" id must look like ca-app-pub-1234567890123456~1234567890`); if (!/^ca-app-pub-\d{16}\/\d{10}$/.test(ids[p].rewarded)) stop(`ads.json: the ${p} "rewarded" id must look like ca-app-pub-1234567890123456/1234567890`); }
if (store) { if (ids.testing) stop('ads.json: set "testing" to false for the stores.'); if (!ids.privacy) stop('ads.json: "privacy" needs the web address of your privacy policy.'); const only = process.argv.find(a => a === '--android' || a === '--ios'); for (const p of only ? [only.slice(2)] : ['android']) if (ids[p].app.startsWith(TEST) || ids[p].rewarded.startsWith(TEST)) stop(`ads.json: the ${p} ids are still Google's test ids.`); }
if (!ids.testing && !store) console.warn('Careful: "testing" is off. Never tap your own real ads, Google closes accounts for that.');

rmSync(www, { recursive: true, force: true }); mkdirSync(www); for (const d of ['js', 'img', 'vendor', 'style.css']) cpSync(join(game, d), join(www, d), { recursive: true });
cpSync(join(here, 'fonts'), join(www, 'fonts'), { recursive: true }); cpSync(join(here, 'native.js'), join(www, 'js/native.js')); cpSync(join(here, 'node_modules/@capacitor/core/dist/capacitor.js'), join(www, 'vendor/capacitor.js'));
writeFileSync(join(www, 'js/ads-ids.js'), `window.APP_ADS = ${JSON.stringify(ids)};\n`);
let html = read(join(game, 'index.html')); const swap = (a, b) => { const n = html.replace(a, b); if (n === html) stop('index.html changed: cannot find ' + a); html = n; };
swap(/<link rel="stylesheet" href="https:\/\/fonts[^>]*>/, '<link rel="stylesheet" href="fonts/fonts.css">'); swap('width=device-width,initial-scale=1', 'width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover'); swap('<body>', '<body class="app">');
swap('<script src="js/frame.js"></script>', '<script src="vendor/capacitor.js"></script>\n<script src="js/ads-ids.js"></script>\n<script src="js/native.js"></script>\n<script src="js/frame.js"></script>'); swap(/<meta name="claude:search"[^>]*>\n/, ''); writeFileSync(join(www, 'index.html'), html);
if (/https?:\/\//.test(html)) stop('The app must not load anything from the web: ' + html.match(/https?:\/\/[^"]*/)[0]);

const edit = (f, re, text) => { const p = join(here, f); if (!existsSync(p)) return; const s = read(p); if (!re.test(s)) stop(`${f}: no place found for the AdMob app id`); writeFileSync(p, s.replace(re, text)); };
edit('android/app/src/main/res/values/strings.xml', /(<string name="admob_app_id">)[^<]*/, `$1${ids.android.app}`); edit('ios/App/App/Info.plist', /(<key>GADApplicationIdentifier<\/key>\s*<string>)[^<]*/, `$1${ids.ios.app}`);
console.log(`Game copied. Ads: ${ids.testing ? "Google's test ads" : 'real ads'}`);
