# Velvet Rope

A 3D nightclub management game for the browser. Open `index.html` to play; there is no build step.

| File | What it does |
|---|---|
| `js/data.js` | All content and prices: furniture, levels, drinks, colours, light schemes, staff, look-alikes, cities, goals |
| `js/grid.js` | Tile grid, multi-tile placement, anchor points, A* pathfinding |
| `js/sim.js` | Guest and staff state machines, ticket queue, half-second economy tick, upgrades, save and load |
| `js/models.js`, `js/people.js`, `js/city.js` | 3D models of the furniture, the guests and staff, and the street with its skyline |
| `js/view.js` | Scene, camera, picking, builders at work, pictures for the menus (three.js r128 in `vendor/`) |
| `js/surfaces.js` | Animated dance floors and LED walls (shaders) |
| `js/post.js` | Glow, tone curve and vignette; graphics quality steps down by itself on slow devices |
| `js/audio.js` | Generated music loops, one per genre |
| `js/ads.js` | Ads the player chooses to watch for a reward |
| `js/ui.js` | Panels, input, saving, club codes and visits |

The screen: full-screen club, status and "next step" cards at the top, tips button and drink tank near the thumb, six-button dock at the bottom. Goals live in `GOALS` in `js/data.js`.

## Furniture

Bars, DJ booths, dance floors, VIP lounges, sofas, tables and plants are models you buy, from cheap to premium. Each is an entry in `ITEMS` with its own look, price, unlock level and earnings (`tip`, `menu`, `speed`, `store`). To add one, add an entry there and a model of the same name in `js/models.js`. `TINTS` are the colours for single pieces and `LIGHTS` the light schemes for the whole club.

Extras in `ITEMS`: `seats` (`[x, y, quarter turns]` for each seat), `solid` (tiles of a lounge that hold built-in furniture and block walking), `raise` (platform height), `share` (how many arrivals are VIPs), `open` (tables, usable from any side), `calm` (how much a plant helps the patience of guests nearby), `fee` (what the restroom attendant earns per visit), `visit` (seconds a guest spends in there) and `step` (what one level adds: drinks per refill for a bar, tips for speakers).

## Levels

Every model has its own level, and there is no highest one. An upgrade costs money and real time, and carries on while the game is closed. All copies of a model share its level.

- Time: `upTime` in `js/data.js`: the minutes in `UP`, times 1 to 3 by class, times the current level. A Pub counter goes from 20 to 30 drinks in 30 minutes, then to 40 in an hour.
- Price: `upCost`. What a level gives: `atLevel`.
- One ad takes off `adCut`: 30 minutes, or a fifth of the whole wait if that is more.
- Two builders at first, one more for each new city, up to five.
- Swapping to another model of the same kind starts it at half the old level, or at its own level if that is higher. Levels move with the player to the next city.
- Bronze, silver, gold and diamond trims appear at levels 2, 5, 10 and 20 (`RANKS`).

## Ads

An ad only plays when the player asks for one, and the button says what it gives. Closing it early gives nothing. There are three places: speeding up an upgrade, doubling the money made while away, and a free promotion.

The game ships with a 5-second sample ad. For real ads the game needs its own website and an AdSense account that Google has approved for H5 Games Ads. Then put the publisher id in `CLIENT` at the top of `js/ads.js`. If an ad is blocked or none is available, the game says so and carries on. The Google adapter has only been tested against a stand-in that follows the documented call order, never with real ads.

## Tests

The simulation has no graphics code, so it can be tested on its own: `node --test test/sim.test.js`
