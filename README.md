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

Controls: drag or WASD to move, hold the red button or Space to slash, Q for the samurai's skill, Shift for the tool, R for the ultimate (from level 6), P to pause.

Not built yet: online co-op (hunts use computer allies), profiles, ads, shop and boxes, Android and iOS packages.

three.js is included under its MIT licence (`www/lib/LICENSE`). Fonts are Shippori Mincho and Zen Kaku Gothic New, both under the SIL Open Font License. Characters, bosses, trees and buildings start from Mint's free 3D model library (mint.gg, CC0, made with Mint's AI modeller) and are cleaned, posed and rigged by `tools/rig.mjs`. Character motion is baked from the KayKit Adventurers pack by Kay Lousberg (CC0).

To rebuild the models, download the GLB files named in `tools/rig.mjs` from mint.gg, install `meshoptimizer` and `sharp`, then run `MODS=<folder with node_modules>/package.json node tools/rig.mjs <glb folder>`.
