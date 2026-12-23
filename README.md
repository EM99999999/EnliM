# The Last Blade

A samurai survival game: move with one thumb, the sword strikes by itself, and you time the perfect slash. Runs in any modern browser on phone or desktop.

Play locally: `npm start`, then open http://localhost:8080. There is no build step.

| File | What it holds |
|---|---|
| `www/js/data.js` | All content and balance: samurai, stages, difficulties, swords, items, powers, bosses. Start here to tune the game |
| `www/js/game.js` | Combat rules, waves, boss behaviour, drawing |
| `www/js/actors.js` | Samurai, soldiers and demons: sculpting, skeleton, animation, materials |
| `www/models/` | Textured characters and scenery, made by the two tools below |
| `tools/rig.mjs` | Fits still models to the game's skeleton and shrinks them |
| `tools/paint.py` | Paints the ground, grass and leaf textures |
| `www/js/motion.js` | Animation data for the skeleton |
| `www/js/creatures.js` | Beasts, bosses, scenery and pickups |
| `www/js/post.js` | Glow, colour grade and the drained world of a perfect slash |
| `www/js/fx.js` | Sword light, sparks, weather, ground, grass and sky |
| `www/js/ui.js` | Menus, input, saved progress |
| `www/js/store.js` | Ads and payments, in test mode |
| `www/js/audio.js` | Sound and music, made in code |

| Samurai | Role | Passive | Skill | Ultimate |
|---|---|---|---|---|
| Ren | Fighter | Unbroken | Crimson Wheel | Thousand Cuts |
| Hayate | Duelist | Wind Walker | Gale Thrust | Falling Sky |
| Kage | Assassin | Weak Point | Living Shadow | Final Mark |
| Tomoe | Dancer | Rising Rhythm | Blossom Step | Storm of Petals |
| Daichi | Tank | Stone Skin | Mountain Breaker | Sleeping Dragon |
| Kohana | Mage | Soul Thief | Soul Orb | Spirit Rush |

You choose the samurai and the sword before every fight. To add one, add an entry to `HEROES` in `data.js` and its skill and ultimate to `useSkill` and `useUlt` in `game.js`.

## Unlocks, chests and ads

Everything below is set in `www/js/data.js` (`HEROES`, `STAGES`, `SWORDS`, `CHARMS`, `TOOLS`, `BOOSTS`, `CHESTS`, `FOES`).

| Samurai | Strength | Coins | Money | Ads |
|---|---|---|---|---|
| Ren | 100 | free | | |
| Hayate | 112 | 2,500 | $1.99 | 6 |
| Tomoe | 126 | 7,000 | $2.99 | 12 |
| Kohana | 142 | 16,000 | $4.99 | 20 |
| Kage | 162 | 35,000 | $7.99 | 32 |
| Daichi | 190 | 75,000 | $12.99 | 50 |

| Map | Rewards | Enemy strength | Coins | Money | Ads |
|---|---|---|---|---|---|
| Bamboo Forest | x1 | 1 | free | | |
| Haunted Temple | x2 | 2.4 | 3,000 | $1.99 | 8 |
| Snow Pass | x3 | 3.3 | 12,000 | $3.99 | 20 |
| Burning Castle | x5 | 5.4 | 40,000 | $6.99 | 36 |

The shop puts samurai, katanas, power-ups, maps and chests in one place, one tab each. Every katana except the secret one can be bought with coins, money or ads; the ones with a challenge can still be earned free. Charms and tools can be bought early or come free with your level.

Power-ups last one fight and are switched on before it (`BOOSTS`): Dragon Tea (+30% damage), Iron Skin (+40% health), Head Start (3 powers at the start), Second Life (one more revival). One costs 400 to 900 coins or one ad, and $0.99 buys five.

Chests: Bronze (free once a day, or coins), Silver (3 ads or coins), Gold and Jade (coins or money), VIP (money, always holds a new sword while there is one left to find). The chances shown in the game come from the same table that decides the prizes. After every round one ad doubles the coins.

**Ads and payments are in test mode.** `www/js/store.js` shows a marked test ad or test purchase and takes no money. To go live, the Android and iOS apps set `window.LastBladeStore = { ad(place), buy(id, usd) }`, connected to the ad network and the app stores. Purchases are saved only on the device for now, so a live version also needs restore purchases and receipt checks.

Controls: drag or WASD to move, hold the red button or Space to slash, Q for the samurai's skill, Shift for the tool, R for the ultimate (from level 6), P to pause.

Not built yet: online co-op (hunts use computer allies), profiles, live ads and payments, Android and iOS packages.

three.js is included under its MIT licence (`www/lib/LICENSE`). Fonts are Shippori Mincho and Zen Kaku Gothic New, both under the SIL Open Font License. Characters, bosses, trees and buildings start from Mint's free 3D model library (mint.gg, CC0, made with Mint's AI modeller) and are cleaned, posed and rigged by `tools/rig.mjs`. Character motion is baked from the KayKit Adventurers pack by Kay Lousberg (CC0).

To rebuild the models, download the GLB files named in `tools/rig.mjs` from mint.gg, install `meshoptimizer` and `sharp`, then run `MODS=<folder with node_modules>/package.json node tools/rig.mjs <glb folder>`.
