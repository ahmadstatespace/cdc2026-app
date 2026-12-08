# CDC 2026 — conference app

The iPhone app (Android later) for the 65th IEEE Conference on Decision and Control,
December 14–18, 2026, Hilton Hawaiian Village, Honolulu.

It covers the full technical program from PaperPlaza: 284 sessions, about 1,670 papers with abstracts, 3,500+ people and 165 topics. Attendees can search all of it and build a personal schedule with reminders. The app also carries live "happening now" views and the conference information: venue and rooms, Wi-Fi, the social program, plenaries, food and drink nearby, travel tips, committees and sponsors.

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

Common edits to `info.json`:

- **Post an announcement:** add `{ "id": "unique-id", "title": "…", "body": "…", "level": "important" }` to `announcements`.
- **Publish the Wi-Fi:** set `wifi.network` and `wifi.password`. A "Copy" button appears automatically.
- **Change an event:** edit `events` (times are Honolulu time, 24-hour `HH:MM`).
- **Always bump `updatedAt`** (an ISO timestamp). Phones only apply a newer `info.json`.

Refresh the program snapshot locally with `npm run sync-program`.

## Live sync

`.github/workflows/sync-program.yml` runs every 30 minutes and on each change to `info.json`. It re-scrapes PaperPlaza, commits the snapshot if anything changed, and publishes both JSON files to GitHub Pages.

To turn it on:

1. Push this folder to a GitHub repository and enable **Pages → Source: GitHub Actions**.
2. Put the Pages URL in `app.json` → `expo.extra.dataUrl`, for example `https://<org>.github.io/<repo>`.

Each phone checks for new data on launch, every 5 minutes while the app is open, and whenever it returns to the foreground. It caches the data for offline use and always ships with a bundled snapshot.

## Shipping to the App Store

No Mac with Xcode is needed. EAS builds and submits in the cloud.

```bash
npx eas-cli@latest login
npx eas-cli@latest build --platform ios --profile production
npx eas-cli@latest submit --platform ios
```

This requires an Apple Developer account for the publishing organization (e.g. IEEE CSS).
After launch, `npx eas-cli@latest update` pushes over-the-air updates for JavaScript and design changes.

## Project layout

- `src/app/` holds the screens (Expo Router). `(today,program,search,agenda,info)/` gives each tab its own stack, with shared detail screens for sessions, papers, people, topics and rooms.
- `src/data/` holds data loading and live sync (`store.tsx`), the search index (`indexes.ts`, `search.ts`), preferences (`prefs.tsx`) and Honolulu-time helpers (`time.ts`).
- `src/components/` holds the UI kit and program cards.
- `scripts/scrape-program.mjs` is the PaperPlaza scraper.

Checks: `npx tsc --noEmit` and `npx expo lint`.
