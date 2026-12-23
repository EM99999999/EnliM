# The Last Blade

A samurai survival game: move with one thumb, the sword strikes by itself, and you time the perfect slash. Runs in any modern browser on phone or desktop.

Play locally: `npm start`, then open http://localhost:8080. There is no build step.

| File | What it holds |
|---|---|
| `www/js/data.js` | All content and balance: stages, difficulties, swords, items, powers, bosses. Start here to tune the game |
| `www/js/game.js` | Combat rules, waves, boss behaviour, drawing |
| `www/js/models.js` | Characters, enemies, bosses and scenery, built in code |
| `www/js/fx.js` | Brush strokes, ink, weather, worlds |
| `www/js/ui.js` | Menus, input, saved progress |
| `www/js/audio.js` | Sound and music, made in code |

Controls: drag or WASD to move, hold the red button or Space to slash, Shift for the tool, R for the ultimate, P to pause.

Not built yet: online co-op (hunts use computer allies), profiles, ads, shop and boxes, Android and iOS packages.

three.js is included under its MIT licence (`www/lib/LICENSE`). Fonts are Reggae One and Zen Kaku Gothic New, both under the SIL Open Font License.
