# Ronin's Gate

A samurai survival game: strike, dodge, block and finish your enemies, do what the map asks of you, and beat the boss at the end. Runs in any modern browser on phone or desktop.

New players start with a lesson: it teaches one thing at a time, asks how they want to play, and pays a reward once. It can be played again from the settings.

Play locally: `npm start`, then open http://localhost:8080. There is no build step.

Android app: with Node 24, Java 21 and the Android SDK installed, `npm install`, then `npm run android`. The test app lands in `android/app/build/outputs/apk/debug/`. It shows Google's practice ads and only pretends to sell.

For Google Play, in `android/`: `./gradlew bundleRelease -PuploadKey=/path/upload.properties -Pbuild=N`, with a higher N every time. Add `-PliveAds` for real ads, only in the version for everybody, never in one for testers. The key is not in this repository. Prices are products in the Play Console, one for each price: `price_0099` is $0.99.

| File | What it holds |
|---|---|
| `www/js/data.js` | All content and balance: samurai, stages, difficulties, swords, items, powers, bosses. Start here to tune the game |
| `www/js/game.js` | Combat rules, waves, boss behaviour, drawing |
| `www/js/fight.js` | Fighting by hand: combos, dodge, block, parry, finishing moves, and the hints for them |
| `www/js/quests.js` | Goals on a map: fires to light, friends to free, a duel, crates to break and fire bowls to throw |
| `www/js/lesson.js` | The lesson for new players, step by step |
| `www/js/demo.js` | Shows each choice live behind the page while a new player picks: camera, buttons, by hand or by itself |
| `www/js/screen.js` | Upright or sideways: turns the whole game when the phone will not |
| `www/js/camera.js` | The three camera views, and the close camera for bosses and duels |
| `www/js/quality.js` | How sharp and rich the picture is: presets, and Auto, which finds out what a phone can hold |
| `www/js/options.js` | Every setting the player can change |
| `www/js/hero.js` | The samurai: body, armour, helmet, mask, cape, katana, stances and strokes |
| `www/js/wardrobe.js` | All clothes, helmets, masks and capes with their prices, and the piece of the week |
| `www/js/actors.js` | Soldiers and demons, the skeleton, instanced drawing, materials |
| `www/js/yard.js` | Banners, paper lanterns, wooden lantern and crate |
| `www/models/` | Textured characters and scenery, made by the two tools below |
| `tools/rig.mjs` | Fits still models to the game's skeleton and shrinks them |
| `tools/poses.mjs` | Builds stances and strokes: guard, sword draw, combos, dodge, block, finishing moves, falls, bound prisoners |
| `tools/paint.py` | Paints the ground, grass and leaf textures |
| `www/js/motion.js` | Animation data for the skeleton |
| `www/js/creatures.js` | Pickups and the shapes of the player's own powers |
| `www/js/foes.js` | Every enemy: how it looks and how it behaves |
| `www/js/bosses.js` | The eight bosses: their abilities, poses and bodies |
| `www/js/spells.js` | What enemies throw: shots, spikes, meteors, burning and poisoned ground |
| `www/js/maps.js` | Where everything stands on each of the eight maps |
| `www/js/world.js`, `kit.js`, `ground.js` | Scenery pieces, cut stone, flames, and the ground with its courts, paths and pools |
| `tools/skins.py` | Paints the monsters |
| `www/js/post.js` | Glow, colour grade and the drained world of a perfect slash |
| `www/js/fx.js` | Sword light, sparks, weather, ground, grass and sky |
| `www/js/ui.js` | Menus, input, saved progress |
| `www/js/store.js` | Ads and payments, in test mode |
| `www/js/shell.js` | The phone app's side: real ads, Europe's privacy question, the back button |
| `www/js/privacy.js` | The privacy policy, shown in the settings. `node tools/store.mjs` makes the public page from it |
| `store/` | Texts and pictures for the Google Play page |
| `android/` | The Android app around the game, made with Capacitor |
| `www/js/audio.js` | Sound and music, made in code |

| Samurai | Role | Passive | Skill | Ultimate |
|---|---|---|---|---|
| Ren | Fighter | Unbroken | Crimson Wheel | Thousand Cuts |
| Hayate | Duelist | Wind Walker | Gale Thrust | Falling Sky |
| Kage | Assassin | Weak Point | Living Shadow | Final Mark |
| Tomoe | Dancer | Rising Rhythm | Blossom Step | Storm of Petals |
| Daichi | Tank | Stone Skin | Mountain Breaker | Sleeping Dragon |
| Kohana | Mage | Soul Thief | Soul Orb | Spirit Rush |
| Tenka | Commander | Fear of the Throne | War Banner | Golden Army |

You choose the samurai and the sword before every fight. To add one, add an entry to `HEROES` in `data.js` and its skill and ultimate to `useSkill` and `useUlt` in `game.js`.

## Fighting by hand

A map with `hand: 1` in `data.js` uses it, and all eight do. In the settings the player can hand over the strikes, the abilities, or both.

| Button | Keyboard and mouse | What it does |
|---|---|---|
| Red blade, tap | Space or click | Strike. Every tap in time adds to a combo, and each kind of weapon has its own |
| Red blade, hold | Hold Space | Aim the perfect slash, let go when the ring is white |
| Arrows | Shift | Dodge. At the last moment time slows down and your next strike bites harder |
| Shield | F or right click | Block. Just before a blow lands it is thrown back and the enemy stands open for a finishing move |

A white glint over an enemy means a blow is coming. "By itself" in the settings brings back the sword that strikes alone, with a little less force.

## Goals

A map with `quests: 1` has three goals. Each one pays 10% more coins, drops a chest, heals you and takes 8% of the boss's health. In the Fox Garden: light the four shrine fires, free three friends of your clan, who then fight at your side, and beat the Red Mask in a duel. Crates and barrels hold coins and food, and a strike throws the fire out of a bowl.

## Difficulty

Every level is open from the start. The harder the level, the bigger the rewards. A lost round pays the bonus only for the part of the way you made.

| Level | Rewards | Enemy health | Enemy strength | Number of enemies |
|---|---|---|---|---|
| Novice | x0.5 | 0.65 | 0.5 | 0.85 |
| Ronin | x1 | 1 | 1 | 1 |
| Samurai | x2 | 1.9 | 1.5 | 1.15 |
| Oni | x3.5 | 3.3 | 2.1 | 1.3 |
| Shogun | x6 | 5.6 | 2.8 | 1.45 |
| Own | worked out from your choice | 0.5 to 6 | 0.25 to 3.5 | 0.6 to 1.6 |

## Settings

In the menu and in the pause, where you see the change at once.

| Page | What you can choose |
|---|---|
| Picture | Auto, Battery, Balanced, High, Ultra, or your own mix of resolution, pictures a second, shadows, plants, smooth edges, glow, sparks, brightness and colour |
| Camera | High, close behind the samurai, or from the top, distance, close camera for bosses and duels, shaking, slow motion |
| Controls | Strike yourself or let the sword strike, buttons left or right, their size, move stick, swipe to dodge, vibration |
| Screen | Damage numbers, arrows, goals, tips, choosing new powers yourself or not |
| Sound | Music and sounds |

## Katanas

Forty katanas in five ranks. A higher rank has more abilities and costs more to buy and to upgrade. The Rusty Katana starts with no ability.

| Rank | Katanas | Abilities each | Power | Coins to buy | Coins to reach level 10 |
|---|---|---|---|---|---|
| Common | 7 | 1 | 0.82 to 1.1 | 500 to 1,400 | 3,745 |
| Rare | 10 | 2 | 1.2 to 1.38 | 1,800 to 7,500 | 7,495 |
| Epic | 10 | 3 | 1.5 to 1.78 | 9,000 to 24,000 | 14,985 |
| Legendary | 8 | 4 | 2.1 to 2.6 | 45,000 to 85,000 | 29,970 |
| Mythic | 5 | 5 | 3 to 3.6 | 160,000 to 300,000 | 59,930 |

| Ability | What it does |
|---|---|
| Keen | +12% critical chance |
| Long arm | 20% more reach |
| Swift | Attacks 15% faster |
| Calm mind | Perfect Slash charges 40% faster |
| Fortune | Enemies drop twice as many coins |
| Quake | Every 5th attack shakes the ground and stuns |
| Life drinker | Every hit heals you a little |
| Burning | Hits set enemies on fire for 3 seconds |
| Freezing | Hits slow enemies and sometimes freeze them |
| Venom | Hits poison, stacking up to 5 times |
| Thunder | Every 4th attack chains lightning |
| Flying cut | Every 3rd attack sends a cut across the field |
| Soul eater | 1% more damage for every 24 enemies you cut down |
| Echo | 1 in 4 attacks strikes twice |
| Last word | Finishes weakened enemies at once, and hits weak bosses harder |
| Ward | Blocks one hit every 14 seconds |
| Shatter | 1 in 4 enemies explodes when it falls |
| Star ring | Throws a ring of 8 blades every 3.5 seconds |
| Phoenix | Once a fight, you rise from the ashes with half your health |
| Falling star | A star falls on the thickest crowd every 5 seconds |
| Ink dragon | A dragon of ink tears across the field every 13 seconds |

To add a katana, add a `blade(...)` line to `SWORDS` in `data.js` and a picture `www/models/sword-<id>.webp`. To add an ability, describe it in `ABILITIES` and give it its effect in `game.js`.

## Clothes

Every samurai has four places for clothes, and every piece fits every samurai. Clothes change only the look, never the strength, and each samurai remembers what they wear. Touch a piece to try it on before buying; drag to turn the samurai.

| Place | Pieces | Come with a samurai | Coins, money or ads | Only for ads | One week at a time |
|---|---|---|---|---|---|
| Armour | 17 | 7 | 7 | Deep Abyss (20), Thunder God (35) | Moonlit Armour |
| Helmets | 16 | 7 | 6 | Fox Ears (6), Storm Helmet (18) | Comet Helmet |
| Masks | 15 | 6 | 6 | White Oni (10), Night Fox (24) | Ice Oni |
| Capes | 15 | 7 | 5 | Three Tails (14), Violet Curse (28) | Burning Hem |

Prices run from 800 coins, $0.99 or 2 ads to 60,000 coins, $9.99 or 35 ads. The piece of the week changes every Monday (UTC) and cannot be bought with coins. To add a piece, add a line to `wardrobe.js` and a picture `www/models/wear-<id>.webp`.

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
| Tenka | 225 | 150,000 | $19.99 | 80 |

| Map | Rewards | Enemy strength | Boss | Coins | Money | Ads |
|---|---|---|---|---|---|---|
| Fox Garden | x1 | 1 | Tamako | free | |  |
| Spider Cave | x2 | 2.4 | Orihime | 3,000 | $1.99 | 8 |
| Frozen Pass | x3 | 3.3 | Gasha | 12,000 | $3.99 | 20 |
| Burning Castle | x5 | 5.4 | Master Kuro | 40,000 | $6.99 | 36 |
| Shadow Valley | x7 | 8 | Karasu | 75,000 | $8.99 | 45 |
| Snake Jungle | x10 | 12 | Orochi | 140,000 | $10.99 | 55 |
| Demon Peak | x14 | 17 | Raiga | 240,000 | $13.99 | 65 |
| Dragon's Lair | x20 | 24 | Enma | 400,000 | $16.99 | 80 |

The shop puts samurai, clothes, katanas, power-ups, maps and chests in one place, one tab each. Every katana except the secret one can be bought with coins, money or ads; the ones with a challenge can still be earned free. Charms and tools can be bought early or come free with your level.

Power-ups last one fight and are switched on before it (`BOOSTS`): Dragon Tea (+30% damage), Iron Skin (+40% health), Head Start (3 powers at the start), Second Life (one more revival). One costs 400 to 900 coins or one ad, and $0.99 buys five.

Chests: Bronze (free once a day, or coins), Silver (3 ads or coins), Gold and Jade (coins or money), VIP (money, always holds a new sword while there is one left to find). The chances shown in the game come from the same table that decides the prizes. After every round one ad doubles the coins.

**Ads and payments are in test mode.** `www/js/store.js` shows a marked test ad or test purchase and takes no money. To go live, the Android and iOS apps set `window.RoninsGateStore = { ad(place), buy(id, usd) }`, connected to the ad network and the app stores. Purchases are saved only on the device for now, so a live version also needs restore purchases and receipt checks.

Controls: drag or WASD to move, hold the red button or Space to slash, Q for the samurai's skill, E for the tool (Shift too on maps without a dodge), R for the ultimate (from level 6), P to pause. In the close view a second finger turns the camera.

Not built yet: online co-op (hunts use computer allies), profiles, live ads and payments, Android and iOS packages.

three.js is included under its MIT licence (`www/lib/LICENSE`). Fonts are Shippori Mincho and Zen Kaku Gothic New, both under the SIL Open Font License. Characters, bosses, trees and buildings start from Mint's free 3D model library (mint.gg, CC0, made with Mint's AI modeller) and are cleaned, posed and rigged by `tools/rig.mjs`. Character motion is baked from the KayKit Adventurers pack by Kay Lousberg (CC0).

To rebuild the models, download the GLB files named in `tools/rig.mjs` from mint.gg, install `meshoptimizer` and `sharp`, then run `MODS=<folder with node_modules>/package.json node tools/rig.mjs <glb folder>`.
