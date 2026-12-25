# From here to the stores, step by step

Start with Android: it is cheaper, and the app already builds. Things marked **you** need your own account and cannot be done by anyone else.

## 1. Try it on a phone

1. Copy the test app (`app-debug.apk`) to an Android phone with Android 8 or newer and open it. The phone asks whether it may install unknown apps: allow it for this one.
2. Play for ten minutes. Watch one ad (it says "Test Ad"), turn the game sideways, close the app and open it again: your club must still be there.

## 2. Decide three things

| What | Why |
| --- | --- |
| The app's id: `com.nightclubdistrict.game` | It can never be changed once the app is in a store |
| The developer name people see: **Nightclub District** | It stands under the game's name in the store |
| A small website | It holds the privacy policy and `app-ads.txt`. Both stores and AdMob ask for it |

Also search both stores and a trademark register for the name "Nightclub District". That has not been checked.

## 3. AdMob (**you**, free)

1. Open an account at [admob.google.com](https://admob.google.com). Use your real name and address, that is where the money goes.
2. Apps > Add app > Android > "No" to the question whether it is in a store yet. Name: Nightclub District. Do the same for iOS later.
3. In the app: Ad units > Add > **Rewarded**. Reward: 1, item: "reward". The game itself decides what the player gets.
4. You now have two ids. The app id has a `~` in it, the ad unit id has a `/`. They belong in `app/ads.json` and are not secret. **Android: done.** For iPhone, make a second app and a second ad unit in AdMob; until then Google's test ids stand there.
5. **Before real ads can work:** Privacy & messaging > European regulations > Create message, choose the app, publish. Do the same for US states. Without a message Google answers the app with an error, and the game then shows no real ads at all, to anyone. The test app shows Google's test ads anyway, and tells the reason when an ad does not come.
6. `app-ads.txt` is at `https://em99999999.github.io/app-ads.txt`. Enter `https://em99999999.github.io` as developer website in the store. AdMob [compares the two](https://support.google.com/admob/answer/9363762).
7. AdMob [reviews each app](https://support.google.com/admob/answer/10564477) once it is in a store and linked. Until then only few or no ads are shown.

**Never tap your own real ads**, and do not ask friends to. That gets accounts closed. While testing, leave `"testing": true` in `ads.json`.

## 4. Privacy policy

The website is in the repository `EM99999999/em99999999.github.io`; GitHub shows it at `https://em99999999.github.io`. `site/` here is a copy: change both together, and `privacy-policy.md`, which is the same text. The address is already in `ads.json`. The contact is that repository's public issues page for now; a contact email made for the game is better. The policy is a draft, not legal advice.

## 5. Google Play (**you**, US$25 once)

1. [Open a developer account](https://support.google.com/googleplay/android-developer/answer/6112435).
2. A new personal account must first run a closed test with [at least 12 testers for 14 days in a row](https://support.google.com/googleplay/android-developer/answer/14151465). Ask friends early. Company accounts do not have to, but need a D-U-N-S number.
3. Make your upload key once, and keep it with its password in two safe places. Never put it on GitHub:
   ```
   keytool -genkeypair -v -keystore upload.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000
   ```
   Then write `app/android/key.properties`:
   ```
   storeFile=../upload.jks
   storePassword=...
   keyAlias=upload
   keyPassword=...
   ```
4. In `ads.json`: your own ids, `"testing": false`, the privacy address. Then `npm run play`. It stops with a message if something is missing.
5. Upload `android/app/build/outputs/bundle/release/app-release.aab`. For each later version raise `versionCode` in `android/app/build.gradle`.
6. Texts are in `store-page.md`. Pictures: icon `../art/play-icon-512.png`, banner (feature graphic) `../art/store/banner-1024x500.jpg`, eight phone screenshots `../art/store/phone-1` to `phone-8`.
7. Answer the forms honestly:
   - **Ads:** yes.
   - **Data safety:** the ads collect the advertising id, the IP address (rough location), taps on ads and technical reports. The game itself collects nothing. Google [lists what its ads software collects](https://developers.google.com/admob/android/privacy/play-data-disclosure).
   - **Content rating:** the game shows a nightclub and alcoholic drinks. Say so.
   - **Target audience:** adults or 16 and over, never children.

## 6. App Store (**you**, US$99 a year)

1. Join the [Apple Developer Program](https://developer.apple.com/programs/enroll/).
2. You need a Mac with [Xcode 26 or newer](https://developer.apple.com/news/upcoming-requirements/). The iPhone project has not been built yet, so expect a round of fixes.
3. `npm ci`, `npm run iphone`, choose your team under Signing, then run it on your own iPhone.
4. Copy Google's full list of [ad network ids](https://developers.google.com/admob/ios/ios14) into `Info.plist` under `SKAdNetworkItems`. Only Google's own is in there now.
5. Product > Archive > Distribute. Try it with TestFlight first.
6. App privacy: advertising id, rough location and ad data, used for ads by others. Age rating: say that alcohol is shown.

## 7. After the start

- Look at AdMob's "eCPM" (money for 1,000 ads) and "match rate" (how often there was an ad). Do not add banners because the first week is slow: the game is built so that players *want* to watch.
- New version: change the game, `npm test`, raise the version number, `npm run play`, upload.
