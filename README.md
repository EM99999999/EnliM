# The Last Blade

A samurai survival game: move with one thumb, the sword strikes by itself, and you time the perfect slash. Runs in any modern browser on phone or desktop.

Play locally: `npm start`, then open http://localhost:8080. There is no build step.

| File | What it holds |
|---|---|
| `www/js/data.js` | All content and balance: stages, difficulties, swords, items, powers, bosses. Start here to tune the game |
| `www/js/game.js` | Combat rules, waves, boss behaviour, drawing |
| `www/js/actors.js` | Samurai, soldiers and demons: sculpting, skeleton, animation, materials |
| `www/js/motion.js` | Animation data for the skeleton |
| `www/js/creatures.js` | Beasts, bosses, scenery and pickups |
| `www/js/post.js` | Glow, colour grade and the drained world of a perfect slash |
| `www/js/fx.js` | Sword light, sparks, weather, ground, grass and sky |
| `www/js/ui.js` | Menus, input, saved progress |
| `www/js/audio.js` | Sound and music, made in code |

Controls: drag or WASD to move, hold the red button or Space to slash, Shift for the tool, R for the ultimate, P to pause.

Not built yet: online co-op (hunts use computer allies), profiles, ads, shop and boxes, Android and iOS packages.

three.js is included under its MIT licence (`www/lib/LICENSE`). Fonts are Shippori Mincho and Zen Kaku Gothic New, both under the SIL Open Font License. Character motion is baked from the KayKit Adventurers pack by Kay Lousberg (CC0).
