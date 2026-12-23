# Velvet Rope

A 3D nightclub management game for the browser. Open `index.html` to play; there is no build step.

| File | What it does |
|---|---|
| `js/data.js` | All content and prices: furniture, drinks, colours, light schemes, staff, look-alikes, cities |
| `js/grid.js` | Tile grid, multi-tile placement, anchor points, A* pathfinding |
| `js/sim.js` | Guest and staff state machines, ticket queue, half-second economy tick, save and load |
| `js/models.js`, `js/view.js` | 3D models, camera, picking (three.js r128 in `vendor/`) |
| `js/surfaces.js` | Animated dance floors and LED walls (shaders) |
| `js/post.js` | Glow, tone curve and vignette; graphics quality steps down by itself on slow devices |
| `js/audio.js` | Generated music loops, one per genre |
| `js/ui.js` | Panels, input, saving, club codes and visits |

The screen: full-screen club, status and "next step" cards at the top, tips button and drink tank near the thumb, six-button dock at the bottom. Goals live in `GOALS` in `js/data.js`.

Bars, DJ booths, dance floors, VIP lounges, sofas, tables and plants are models you buy, not levels: each is an entry in `ITEMS` with its own look, price, unlock level and earnings (`tip`, `menu`, `speed`, `store`). To add one, add an entry there and a model of the same name in `js/models.js`. `TINTS` are the colours for single pieces and `LIGHTS` the light schemes for the whole club.

Furniture extras in `ITEMS`: `seats` (`[x, y, quarter turns]` for each seat), `solid` (tiles of a lounge that hold built-in furniture and block walking), `raise` (platform height), `share` (how many arrivals are VIPs), `open` (tables, usable from any side) and `calm` (how much a plant helps the patience of guests nearby).

The simulation has no graphics code, so it can be tested on its own: `node --test test/sim.test.js`
