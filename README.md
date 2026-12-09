# CDC 2026 — conference app

An independent iPhone and web app (Android later) for the 65th IEEE Conference on Decision and Control,
December 14–18, 2026, Hilton Hawaiian Village, Honolulu. It is not affiliated with or endorsed by IEEE or the IEEE Control Systems Society.

- **iPhone app (App Store):** https://apps.apple.com/us/app/cdc-2026-in-honolulu/id6844422347
- **Web version (any phone or laptop):** https://ahmadstatespace.github.io/cdc2026-app/
- **Android (install file, for friends; not on Google Play):** https://github.com/ahmadstatespace/cdc2026-app/releases/tag/android-1.0.0 (built with `npx eas-cli@latest build --platform android --profile apk`)

It covers the full technical program from PaperPlaza: 285 sessions, about 1,670 papers with abstracts, 3,500+ people and 165 topics. Attendees can search all of it and build a personal schedule with reminders. The app also carries live "happening now" views, redrawn floor plans of every conference room, and the conference information: Wi-Fi, the social program and special sessions, plenaries, food and drink nearby, travel tips, committees and sponsors.

## Where things stand (December 9, 2026)

- **App Store:** live since December 9 as **CDC 2026 in Honolulu**, version 1.0.0 (build 3, iPhone-only, with the maps): https://apps.apple.com/us/app/cdc-2026-in-honolulu/id6844422347. App Store Connect app ID: `6844422347`.
- **Version 1.0.1** (new logo: "CDC 2026" over the sunset, with the ocean drawn as a step response) was built on December 9 and goes to App Review once submitted in App Store Connect. The logo source is `../logo-options/make.mjs`; the final 1024 px files are in `../logo-options/official/`.
- **TestFlight:** no longer needed for sharing; send people the App Store link. Expo Go is only for previewing unreleased code.
- **Web version:** always matches the latest code on `main`.
- **Live data:** Wi-Fi (CDC2026 / controls), the social program and all 10 special sessions are published.
- **Open items:** see [TODO.md](TODO.md).

## Which version is which

| | Program, Wi-Fi, events, arXiv links | Screens and design |
| --- | --- | --- |
| **Web version** | Live | Rebuilt automatically on every push to `main` |
| **App Store / TestFlight app** | Live (within minutes, no update) | Only with a new build or an over-the-air update |
| **Expo Go** (development only) | Live | Whatever is on this Mac when `npx expo start` runs |

**Preview mode** (Today screen → "Preview the week", or Info & Maps → About this app) jumps to a moment during the conference so you can demo live sessions before December.

To preview unreleased code on a phone: install **Expo Go**, run `npx expo start` in this folder and scan the QR code (same Wi-Fi).

## Updating content (no app release needed)

Two JSON files drive everything:

| File | What it holds | Who edits it |
| --- | --- | --- |
| `assets/data/program.json` | Sessions, papers, abstracts, authors, keywords | Generated from PaperPlaza; never edit by hand |
| `assets/data/info.json` | Announcements, Wi-Fi, social events, plenaries, committee, sponsors, restaurants, rooms, travel tips | Organizers |

**Editing from a phone or browser:** open [`assets/data/info.json` on GitHub](https://github.com/ahmadstatespace/cdc2026-app/blob/main/assets/data/info.json), tap the pencil, make the change and tap **Commit changes**. Phones show it within about 2–3 minutes, or as soon as the app is reopened.

Common edits to `info.json`:

- **Post an announcement:** add `{ "id": "unique-id", "title": "…", "body": "…", "level": "important" }` to `announcements`.
- **Publish the Wi-Fi:** set `wifi.network` and `wifi.password`. A "Copy" button appears automatically.
- **Change an event:** edit `events` (times are Honolulu time, 24-hour `HH:MM`). `kind` is one of `social`, `break`, `meal`, `outreach`, `ceremony` or `special` (sponsor sessions, NSF sessions, panels). Events show in the Program tab at their times; the location is matched to the floor plans automatically (e.g. `"Coral 3-5"`, `"South Pacific 1–3 & Coral 1"`).
- **`updatedAt` is automatic.** Publishing stamps it with the time of your commit; you don't need to touch it.

**If you make a mistake** (a missing comma, a bad time): the update isn't published, phones keep showing the last good version, and GitHub emails you that the "Publish live data" run failed. Its log says what's wrong and on which line. Fix it and commit again. To check before committing on a computer: `node scripts/publish-data.mjs --check`.

Refresh the program snapshot locally with `npm run sync-program`.

## Live sync

Everything is served from GitHub Pages at **https://ahmadstatespace.github.io/cdc2026-app/** (the `gh-pages` branch):

| Path | What | Published by |
| --- | --- | --- |
| `/data/` | `program.json`, `info.json`, `arxiv.json` and `version.json`, a tiny manifest | `.github/workflows/sync-data.yml`, on every commit to `assets/data/` and every 15 minutes |
| everything else | the web version of the app | `.github/workflows/web.yml`, when app code or assets change |

`sync-data.yml` re-scrapes PaperPlaza, commits the program snapshot if it changed, checks `info.json`, and publishes. If PaperPlaza is down or changes its page layout, the scraper refuses to publish a broken program (the run fails, phones keep the last good one) and `info.json` still goes out.

Phones read `/data/version.json` on launch, every 2 minutes while the app is open and when it returns to the foreground, and download only the files that changed. They cache the data for offline use and always ship with a bundled snapshot. The URL is set in `app.json` → `expo.extra.dataUrl` and is built into the app, so it must be right before an App Store or TestFlight build.

## Shipping app changes

No Mac with Xcode is needed. EAS builds and submits in the cloud. The app is published independently under the Apple Developer account of Ahmad Taha (bundle ID `io.github.ahmadstatespace.cdc2026`, Expo project `@ahmadtaha89/cdc2026`), not by IEEE CSS.

**Small code or design fixes (no review):** send an over-the-air update. Installed apps pick it up the next time they're opened.
```bash
npx eas-cli@latest update --channel production -m "what changed"
```

**New build** (needed for new native modules, permissions, the app icon, or `app.json` changes such as iPhone/iPad support):
```bash
npx eas-cli@latest build --platform ios --profile production --auto-submit
```
The build number goes up automatically (1, 2, 3, …; users only see the version, `1.0.0`). `--auto-submit` uploads it to App Store Connect; Apple then processes it for 10–20 minutes before it can be picked under **Distribution → Build**. For a new App Store release, bump `expo.version` in `app.json` (e.g. `1.0.1`), build, then create the matching version in App Store Connect and submit it for review.

**Store listing:** text, keywords and URLs are in `store.config.json` (`npx eas-cli@latest metadata:push` uploads them). Screenshots are in `../app-store-screenshots/` at 1206 × 2622, the size App Store Connect asks for under "iPhone with Dynamic Island (medium display)"; larger 1320 × 2868 copies are in its `larger-6.9-inch/` folder. Privacy policy: https://ahmadstatespace.github.io/cdc2026-app/privacy.html. Support: https://ahmadstatespace.github.io/cdc2026-app/support.html. App Privacy is set to "Data Not Collected".

## Floor plans

`src/data/venue-maps.ts` holds the redrawn plans: the Mid-Pacific Conference Center (6th floor), the Tapa Conference Center (Tapa Tower, 2nd floor), the Kalia Executive Conference Center, the exhibits and registration in the Coral Lounge, and an illustrated resort map. They were traced from the hotel's floor plans and simplified; neighbors are right, sizes are approximate. `resolveLocation()` turns any room or event location into spots on a plan, and `src/components/floor-plan.tsx` draws them. The maps screen is `src/app/(…)/maps.tsx`; room pages show a map focused on their room. Moving a room or adding one is a code change, so it needs an over-the-air update.

## Project layout

- `src/app/` holds the screens (Expo Router). `(today,program,search,agenda,info)/` gives each tab its own stack, with shared detail screens for sessions, papers, people, topics and rooms.
- `src/data/` holds data loading and live sync (`store.tsx`), the search index (`indexes.ts`, `search.ts`), preferences (`prefs.tsx`) and Honolulu-time helpers (`time.ts`).
- `src/components/` holds the UI kit, program cards, the week calendar (`my-calendar.tsx`) and the floor-plan renderer (`floor-plan.tsx`).
- `scripts/scrape-program.mjs` is the PaperPlaza scraper; `scripts/match-arxiv.mjs` finds arXiv preprints; `scripts/publish-data.mjs` checks and prepares the live data; `scripts/push-pages.sh` publishes to the `gh-pages` branch.

Checks: `npx tsc --noEmit` and `npx expo lint`.
