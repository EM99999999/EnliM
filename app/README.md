# Nightclub District as an app

The same game as in the browser, wrapped with [Capacitor](https://capacitorjs.com) for Android and iPhone, with Google AdMob for the ads that players choose to watch.

| Part | What it does |
| --- | --- |
| `build.mjs` | Copies the game into `www/`, puts in fonts and the app's own part, writes the AdMob ids into both projects |
| `native.js` | Only in the app: AdMob, consent, saving in the phone's own storage, back button, turning, vibration |
| `ads.json` | The AdMob ids and the address of the privacy policy. Android: the game's own ids. iPhone: Google's public test ids for now |
| `android/`, `ios/` | The two projects for Android Studio and Xcode |
| `test/phone.cjs` | Plays the app on a pretend phone with a pretend AdMob |
| `art/` | `icon.png` is the picture of the game; `python3 art/icons.py` makes all icons and start pictures from it |
| `store/` | Guide for AdMob and the stores, texts for the store page, privacy policy, app-ads.txt |

Change the game in the main folder, never in `www/`.

## Commands

Needs Node 24. Android also needs Java 21 and the Android SDK (Android Studio brings both), iPhone needs a Mac with Xcode 26 or newer.

```
npm ci
npm test            checks the app's own part (needs playwright)
npm run apk         test app: android/app/build/outputs/apk/debug/app-debug.apk
npm run play        the file for Google Play (.aab); refuses test ids and a missing privacy policy
npm run iphone      opens the project in Xcode
```

## How the ads work

- Only rewarded ads, and only after the player taps a button that says what it gives. The reward comes when Google reports it as earned, never for closing early.
- A new player sees no question about ads before the tour is over. Then: Google's consent form where the law asks for it, Apple's tracking question on iPhone, and only after that the first ad is loaded.
- Settings > Game > Privacy opens the consent form again where that is required.
- `"testing": true` in `ads.json` shows Google's test ads. Keep it that way on your own phones: tapping your own real ads can close an AdMob account.

## Secrets

`android/key.properties` and the upload key (`*.jks`) are ignored by git and stay on your computer. AdMob ids are not secret.
