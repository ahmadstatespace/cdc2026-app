# CDC 2026 — conference app

An independent iPhone and web app (Android later) for the 65th IEEE Conference on Decision and Control,
December 14–18, 2026, Hilton Hawaiian Village, Honolulu. It is not affiliated with or endorsed by IEEE or the IEEE Control Systems Society.

Web version: https://ahmadstatespace.github.io/cdc2026-app/

It covers the full technical program from PaperPlaza: 285 sessions, about 1,670 papers with abstracts, 3,500+ people and 165 topics. Attendees can search all of it and build a personal schedule with reminders. The app also carries live "happening now" views and the conference information: venue and rooms, Wi-Fi, the social program, plenaries, food and drink nearby, travel tips, committees and sponsors.

## Try it on an iPhone

1. Install **Expo Go** from the App Store.
2. On this Mac: `cd cdc2026-app && npx expo start`
3. Scan the QR code in the terminal with the iPhone camera (same Wi-Fi).

**Preview mode** (Today screen, or Info → About this app) jumps to a moment during the
conference so you can demo live sessions before December.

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
- **Change an event:** edit `events` (times are Honolulu time, 24-hour `HH:MM`).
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

## Shipping to the App Store

No Mac with Xcode is needed. EAS builds and submits in the cloud.

```bash
npx eas-cli@latest login
npx eas-cli@latest build --platform ios --profile production
npx eas-cli@latest submit --platform ios
```

This requires an Apple Developer account. The app is published independently (bundle ID `io.github.ahmadstatespace.cdc2026`), not by IEEE CSS.
After launch, `npx eas-cli@latest update` pushes over-the-air updates for JavaScript and design changes.

## Project layout

- `src/app/` holds the screens (Expo Router). `(today,program,search,agenda,info)/` gives each tab its own stack, with shared detail screens for sessions, papers, people, topics and rooms.
- `src/data/` holds data loading and live sync (`store.tsx`), the search index (`indexes.ts`, `search.ts`), preferences (`prefs.tsx`) and Honolulu-time helpers (`time.ts`).
- `src/components/` holds the UI kit and program cards.
- `scripts/scrape-program.mjs` is the PaperPlaza scraper; `scripts/match-arxiv.mjs` finds arXiv preprints; `scripts/publish-data.mjs` checks and prepares the live data; `scripts/push-pages.sh` publishes to the `gh-pages` branch.

Checks: `npx tsc --noEmit` and `npx expo lint`.
