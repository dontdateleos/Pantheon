# Pantheon: The Gods' Game

The card game, as an iPhone and iPad app. It is the same page as the web demo, bundled
inside a Capacitor shell — the same set-up as Rooms — so it opens offline with no download
wait, plays in landscape, and uses the phone's real haptics.

- `web/` — the game itself (exactly what the web demo serves). Edit the game here.
- `tools/build-www.mjs` — copies `web/` into `www/`, adds Capacitor's runtime, and swaps the
  Google Fonts link for fonts bundled in the app (the app never touches the internet).
- `ios/` — the Xcode project. Bundle ID `com.touringgroup.pantheon`, landscape only, no status
  bar, home bar fades during play (`ios/App/App/PantheonViewController.swift`).

## On your Mac: run it on your phone

```
npm install
npm run ios          # builds www/, syncs it into the Xcode project, opens Xcode
```

In Xcode:

1. Click **App** (the blue icon, top of the left sidebar) → **Signing & Capabilities** →
   tick **Automatically manage signing** and pick your team (the same one as Rooms).
2. Plug in your iPhone (or pick it from the device menu at the top) and press **▶ Run**.

## Shipping to the App Store

1. In App Store Connect → **Apps → +  New App**: iOS, name **Pantheon: The Gods' Game**
   (or your pick), Bundle ID `com.touringgroup.pantheon`, SKU `pantheon`.
2. In Xcode: device menu → **Any iOS Device (arm64)**, then **Product → Archive**.
3. When the Organizer opens: **Distribute App → App Store Connect → Upload**.
   Use automatic signing; that is what fixed Rooms' "invalid code signature".
4. Back in App Store Connect, fill in the listing (see `STORE.md`), pick the build, submit.

TestFlight first is a good idea: after the upload, the build shows under **TestFlight**
and you can send it to friends to playtest before release.

## Changing the game later

Edit `web/` (or copy the latest web demo into it), then `npm run sync` and archive again.
Bump **Version** or **Build** in Xcode (App → General) before each upload.

## Before release, worth deciding

- **Icon** — currently Hecate's portrait (`ios/App/App/Assets.xcassets/AppIcon.appiconset`,
  one 1024×1024 PNG, no transparency). Swap in a proper Pantheon mark when you have one.
- **Stand-in art** — about 60 Boons, Smites and Legendaries still use the drawn stand-ins.
- **Art rights** — check the terms of the tool the paintings came from allow commercial use
  in an app.
