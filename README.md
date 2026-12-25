# Nightclub District

A 3D nightclub management game for the browser. Open `index.html` to play; there is no build step.

| File | What it does |
|---|---|
| `js/data.js` | All content and prices: furniture, decoration, room designs, ready-made looks, levels, managers, staff, drinks, look-alikes, cities, goals |
| `js/daily.js` | Reasons to come back: the daily gift, special nights, targets, the weekly prize and medals |
| `js/grid.js` | Tile grid, multi-tile placement, anchor points, A* pathfinding |
| `js/sim.js` | Guest and staff state machines, ticket queue, half-second economy tick, upgrades, managers, time away, save and load |
| `js/models.js`, `js/people.js` | 3D models of the furniture, and of the guests and staff |
| `js/moves.js` | How people move: 13 dance moves, walking, sitting, talking, drinking, staff and DJ at work |
| `js/cars.js` | The cars: shapes for each kind (sedan, taxi, bus, tram...), paint, lights |
| `js/street.js` | The ground, trees, street furniture, and traffic that obeys the lights |
| `js/facade.js` | The houses: four kinds of fronts, lit rooms, glass, shops, roofs (one mesh, one shader) |
| `js/roofs.js` | Real parts on the houses: cornices, balconies, fire escapes, roof bars, pools, gardens |
| `js/city.js` | The five cities: which house stands where, skyline, landmarks, sky, weather |
| `js/world.js`, `img/` | The dots of the world map (Natural Earth, public domain) and one picture of each city, taken in the game |
| `js/decor.js` | Models of the decoration: standing pieces, wall and ceiling pieces, rugs, games |
| `js/more.js` | The second line of models: more bars, floors, DJ booths, lounges, sofas, tables, plants, restrooms, decoration and games |
| `js/prizes.js` | Models of the pieces that can only be won |
| `js/style.js` | The look of the room: walls, floors, wall lights, sign, entrance, carpet, uniforms |
| `js/view.js` | Scene, camera, picking, builders at work, pictures for the menus (three.js r128 in `vendor/`) |
| `js/surfaces.js` | Animated dance floors and LED walls (shaders) |
| `js/post.js` | Glow, tone curve and vignette; graphics quality steps down by itself on slow devices |
| `js/audio.js` | Generated music loops, one per genre, and the build-up and bass of a drop |
| `js/settings.js` | What the player likes: picture levels and fine tuning, volumes, comfort. Kept on the device |
| `js/frame.js` | The screen: upright, sideways or as the device is held |
| `js/tutorial.js` | The tour that shows a new player how the game works |
| `js/ads.js` | Ads the player chooses to watch for a reward |
| `js/ui.js` | Panels, input, saving, club codes and visits |

The screen: full-screen club, status and "next step" cards at the top, tips button and drink tank near the thumb, six-button dock at the bottom. Goals live in `GOALS` in `js/data.js`.

## Furniture

Bars, DJ booths, dance floors, VIP lounges, sofas, tables and plants are models you buy, from cheap to premium. Each is an entry in `ITEMS` with its own look, price, unlock level and earnings (`tip`, `menu`, `speed`, `store`). To add one, add an entry there and a model of the same name in `js/models.js` or `js/more.js`. `TINTS` are the ready colours; any other colour can be mixed. A piece with `designs` comes in several versions, and one with `words` shows a text of the player's own.

There are ten or more models of each of these, usually two in each class of stars. The second one is good at something else than the first, such as a big tank, fast service, more seats or a small footprint. `good` holds that strength in a few words for the shop card. A dearer model must always be better at something; a test checks this. Restrooms are models too (`kind: 'wc'`).

The shop lists each category from cheap to dear. "New" shows what the last level unlocked, and the filter below the cards shows only what the player can buy now or already has.

Decoration works the same way, with the models in `js/decor.js` and `js/more.js`. `layer` says where a piece goes: `obj` stands on the floor, `floor` lies on it, `wall` hangs on one of the two back walls, `ceil` hangs above the room.

Extras in `ITEMS`: `seats` (`[x, y, quarter turns]` for each seat), `solid` (tiles of a lounge that hold built-in furniture and block walking), `raise` (platform height), `share` (how many arrivals are VIPs), `open` (tables, usable from any side), `calm` (how much a plant helps the patience of guests nearby), `stand` (how high the DJ stands), `fee` (what a restroom or a game earns per visit), `visit` (seconds a guest spends there) and `step` (what one level adds: drinks per refill for a bar, tips for speakers).

## Style

`STYLE` in `js/data.js` lists the designs for each part of the room: walls, lower wall, wall lights, floor, lights, light show, sign, entrance, carpet and uniforms. A design is bought once per game and can then be put up again for free. Its colours are always free. Haze, brightness and lasers are settings (`AIR`).

- `LOOKS` are complete ready-made looks. The player can save up to six looks of their own.
- Something not yet bought can be tried on. It shows in the club, but is not saved until it is paid for.
- To add a wall or floor, add it to `STYLE` and paint a mask of the same name in `js/style.js`.

## Cities

A club that went viral opens the door to one more city, and the player picks which. The new club starts from an empty room and $500. The old one stays owned, and "World" in the dock travels between them.

- Each city in `CITIES` has its goal, prices, light, an advantage (`perk`) and its own streets in `js/city.js` (`PLACE`, `LAND`, `PROPS`). The cars of a city are listed in `PLACE`; a new kind of car is one line in `KIND` in `js/cars.js`.
- Levels, managers, designs, medals, daily rewards and prize pieces belong to the player and count in every club. Cash, furniture, popularity and club level belong to the club.
- A parked club earns 3 minutes of its normal income per hour, for 24 hours at most, into its own till (`parked` in `js/sim.js`).
- Every new city gives 10% more on all sales and one more builder (`reach`). After the fifth city a second tour begins, with higher goals.

## Houses

`Facade.LOOK` lists the kinds of fronts and the wall colours of each city. `Facade.style` fills in one house: kind, colour, whole floors, light on the front. The shader and `Roofs.front` use the same numbers, so sills and balconies sit exactly at the windows.
`Roofs.cover` decides what is on a roof (gravel, sheets, bar, garden, pool) and `Roofs.roof` builds it. The skyline far down the hill is made of the same houses with smaller windows and more haze; Lisbon has rows of houses that climb the hills.

## Settings

The button with the sliders opens them. Every choice works at once, with the club visible behind the panel.

- **Picture**: Automatic (steps down when the device cannot keep up), Low, Medium, High, Ultra, a meter with the real number of pictures a second, a limit of 30, 60 or 120, and fine tuning for sharpness, glow, mirror floor, shadows and city life. The levels are the list `LEVELS` in `js/settings.js`; `View.setQuality` draws them.
- **Sound**: on or off, music and effects each with their own volume, vibration on phones.
- **Comfort**: screen direction, bigger text, no flashing lights, a calm picture, keeping the screen on.
- **Game**: the tour, a backup code of the whole save (`NCD1.…`, with a checksum), privacy choices in the app, reset and start over.

## Upright or sideways

`js/frame.js` holds the size of the game's screen. The turn button (or You and your club > Screen) chooses `auto`, `tall` or `wide`, saved under `velvet-rope.screen`. On a phone the whole frame turns by 90 degrees, so it also works when the phone's own rotation is locked. On a computer the game becomes a tall or wide window.
Everything inside must use `Frame.w`, `Frame.h`, `Frame.pt(event)` and `Frame.rect(element)` in place of the window's size and `getBoundingClientRect`, and CSS uses `@container`, `cqw` and `cqh` in place of `@media`, `vw` and `vh`.

## People

`Models.animate(person, {mode, …})` in `js/moves.js` poses a person. A move only says where hips, chest, head, hands and feet go; arms and legs then reach for those points, so feet stay on the floor. Changes are blended. Dancers pick moves that fit the music (`STYLE`) and change every 16 beats. When the crowd is on fire, there is confetti and the whole floor jumps for 8 of every 32 beats. With reduced motion switched on in the system, people hold still poses.

## Managers and time away

Seven jobs (`JOBS`): bar, music, tips, door, promotion, guest list and upgrades. A job without a manager is left to the player. One person has one job at a time and can be moved. Each of the 14 people (`PEOPLE`) is a natural at one job, which counts as three extra levels there.

- Levels go from 1 to 20 (`TOP`). A course takes 20 minutes times the current level (`bossTime`), needs no builder and can be sped up with an ad.
- While the player is away the club goes on. Without managers it stays open for 2 hours (`OPEN`). A manager works level + 2 hours, and 24 at level 20 (`shiftOf`).
- An hour away counts as 5 minutes of play, plus 0.1 for every manager level on duty (`paceOf`). `away()` in `js/sim.js` plays samples of that time with the real simulation and extends them.
- What nobody covers has its effect: the bar runs dry, and tips stop when the jar is full.
- The same applies when the page is asleep or the player is visiting another club. After ten minutes or more there is a report.

## Levels

Every model has its own level, and there is no highest one. An upgrade costs money and real time, and carries on while the game is closed. All copies of a model share its level.

- Time: `upTime` in `js/data.js`: the minutes in `UP`, times 1 to 3 by class, times the current level. A Pub counter goes from 20 to 30 drinks in 30 minutes, then to 40 in an hour.
- Price: `upCost`. What a level gives: `atLevel`.
- One ad takes off `adCut`: 30 minutes, or a fifth of the whole wait if that is more.
- Two builders at first, one more for each new city, up to five.
- Swapping to another model of the same kind starts it at half the old level, or at its own level if that is higher. Levels move with the player to the next city.
- Bronze, silver, gold and diamond trims appear at levels 2, 5, 10 and 20 (`RANKS`).

## Ads

An ad only plays when the player asks for one, and the button says what it gives. Closing it early gives nothing. There are four places: speeding up an upgrade, doubling the money made while away, a free promotion, and changing another daily target.

The game ships with a 5-second sample ad. For real ads the game needs its own website and an AdSense account that Google has approved for H5 Games Ads. Then put the publisher id in `CLIENT` at the top of `js/ads.js`. If an ad is blocked or none is available, the game says so and carries on. The Google adapter has only been tested against a stand-in that follows the documented call order, never with real ads.

## The DJ: requests and the drop

Tap the music card to open the DJ screen. The rules are in `js/sim.js`, under "requests and the drop".

- **Requests**: when clearly more guests want other music (`listen`), a card says how many and what. "Play it" (`playAsked`) changes the sound and lifts the hype, the DJ's charge and the mood of those guests at once. That bonus comes at most every 25 seconds.
- **DJ plays requests**: a switch on the DJ screen. The DJ then changes the music after 45 seconds, without the bonus and only while the player is there. A music manager is quicker and also works while the player is away.
- **Drop the bass** (`drop`): the ring on the round button fills in one to two minutes, faster with a hotter crowd. A drop has a two-second build-up and 14 seconds of bass. Guests come to the dance floor, whoever finds no room jumps on the spot, hype goes up, dancers tip more often, and the club earns money and popularity.
- **What it pays** (`dropPay`): guests inside × rating × DJ booth × speakers × popularity (up to three times as much) × hype × how many like the music. A music manager drops the bass too if the player waits, for half the money.

With reduced motion there is no flash, zoom, smoke or confetti.

## The tour

A new player sees the tour when the club opens. It lights up one control at a time, and for refilling, tips, requests and the drop the player uses the real button. It can be skipped at any step (Escape works too) and seen again under "How to play", behind the picture at the top left. The steps are in `STEPS` in `js/tutorial.js`. Saved clubs do not start it by themselves.

## Goals and daily play

The calendar button on the right opens "Goals and rewards", with three pages: Today, Medals and Goals. The button appears after the third goal, or on the second day. A new day starts at 4 am on the player's own clock. The content is in `js/daily.js` and the score is kept in `js/sim.js` ("every day").

- **Daily gift** (`GIFTS`): seven gifts in a row (cash, building time, a free look-alike, a mystery piece), then again and a little bigger. A missed day loses nothing: the next gift waits.
- **Special nights** (`NIGHTS`): one for each day of the week, such as Happy hour or VIP night. They work while the player is there, not in the time away.
- **Targets** (`TASKS`): three a day, one quick, one longer and one big, sized to the club. They count while the player is there. One can be changed for free each day, and more by watching an ad. A finished target nobody collected is paid out the next day.
- **The week** (`WEEK`): finished targets bring rewards at 3, 7 and 11, and a prize piece at 15. The last one can be reached with two whole days off.
- **Medals** (`FEATS`): 27, each in bronze, silver, gold and diamond. They stay in every city. What a club did before medals existed counts where the save knows it.
- **Prize pieces**: 12 pieces that cannot be bought (`prize: 1` in `ITEMS`). Six come from medals (`SHELF`) and six from the week (`WEEKLY`). They are put away instead of sold, and move along to the next city.
- **Goals** (`GOALS` in `js/data.js`): 41 in a fixed order. The first ones teach the game.

Cash rewards are set in minutes of play (`worth` in `js/sim.js`), so they stay useful in a small club and small in a rich one. The targets, the bonus and the gift of one day together come to about 3 to 6 minutes of what the club earns.

## The film

`ad/` makes the 28-second "Coming soon" film, wide (16:9) and tall (9:16). It runs on the game's own scripts. Every club in it is built with the real placing rules and prices, so a player can build all of them, and "Club worth" is what the pieces really cost.

| File | What it does |
|---|---|
| `ad/plan.js` | The cut and the words. One beat is 14 frames, so every shot starts on a beat of the music |
| `ad/clubs.js` | The clubs built for the film |
| `ad/shots.js` | What happens in each shot: camera, lights, people |
| `ad/set.js`, `ad/look.js`, `ad/lens.js`, `ad/crowd.js`, `ad/props.js` | The camera, soft focus and motion blur, faces for close-ups, the crowd, and the pieces that exist only in the film |
| `ad/film.js` | Saves the frames of a shot as pictures |
| `ad/music.py` | The track and all the sounds, made from scratch |
| `ad/titles.js`, `ad/finish.py` | Draw the words, then put pictures, words and sound together |

The film was made with the game as it was in commit `cb1ab9e`. The game was called Velvet Rope then, and the signs in the film still say so. The camera and the cities have changed since, so check that commit out before rendering it again.

Only in the film: the film's own landmarks, the jumping crowd, the confetti, sparks and falling cash, the carpet over the street and the brick wall at the end.

It needs Playwright for Node, ffmpeg, and numpy, scipy and opencv for Python. For the wide version:

```
node ad/film.js wide wide 3840 night1 night7 night30 ...    (every shot in ad/plan.js)
node ad/titles.js words wide 3840
python3 ad/music.py music.wav
python3 ad/finish.py wide words music.wav film.mp4 film-small.mp4 1920
```

For the tall version use `tall`, 2160 and 1080 instead. Its words stay in the part of the picture that TikTok and Reels leave free (`hi` in `ad/plan.js`). `ad/film.js` also takes part of a shot (`star:0-27`) or single frames (`star:10,20`). Film `build` in one piece.

## Tests

The simulation has no graphics code, so it can be tested on its own: `node --test test/*.test.js`
