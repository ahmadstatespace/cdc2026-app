# CDC 2026 app: status and to-do

Last updated December 7, 2026. The conference starts December 14, one week away.

## Done

**Program and data**
- The PaperPlaza scraper (`scripts/scrape-program.mjs`) pulls 284 sessions, 1,673 papers with abstracts, 3,582 people and 165 keywords. Times come from Program at a Glance, and the RI interactive blocks are linked to their talks.
- Live-sync pipeline (`.github/workflows/sync-program.yml`) re-scrapes every 30 minutes and publishes to GitHub Pages. The app checks on launch, every 5 minutes and when reopened. It works offline and ships with a bundled snapshot. **Not switched on yet** (see below).
- `assets/data/info.json` is the organizer-editable content: announcements, Wi-Fi, social events, plenaries, committees, sponsors, rooms, travel tips and photo opt-outs.
- arXiv: **683 of 1,673 papers** are matched to preprints (`scripts/match-arxiv.mjs`). A match needs a near-identical title plus a shared author surname.
- Faculty photos: **108** so far, each from an official university profile that matches the person's name and affiliation, and each reviewed by eye. Sources are in `assets/data/photo-sources.json`.
- 38 verified places to eat and drink, plus building and floor info for the rooms.

**App screens (iPhone first, Expo SDK 57)**
- **Today:**
  - A countdown before the conference.
  - Live sessions with progress bars, "Up next", and your next starred item.
  - Events and the plenary spotlight.
  - Preview mode for demos.
- **Program:** day picker, type filters, time slots that stay pinned while scrolling, and breaks shown in the timeline. The header shrinks on scroll, and there's an **At a glance** grid (rooms × time, with a "now" line and zoom).
- **Search:** papers (titles and abstracts), people, sessions, topics and rooms. Accents don't matter, and you can browse people A–Z or by topic.
- **My CDC:** your schedule by day with clash warnings, reminders 10 minutes before, "This is me" for your own talks, and **My notes** with "Share all".
- **Info:** venue and live room schedules, Wi-Fi, social program, plenaries, eat and drink, explore Honolulu, travel tips, committees, sponsors, and About (sync status, preview mode, 24-hour time).
- **Session, paper, author, topic and room pages:**
  - Papers have an **arXiv PDF** chip, a "Read the paper" card, an in-app PDF reader, and private notes.
  - Authors show their photo, a credit line and an opt-out email link.
- **Design:**
  - Ocean/lagoon palette, Fraunces display type, striped sunset sun and waves.
  - The sky follows Honolulu time (dawn, day, golden hour, sunset, night with moon and stars).
  - Animated splash, illustrated empty states (hibiscus, sea turtle, island), staggered motion, star confetti.
  - Dark mode, and support for the iPhone's Larger Text setting.
  - App icon.
- **Quality:** type check, lint, Expo Doctor (21/21) and the production iOS build all pass.

## Next (recommended order)

1. **Test on your iPhone.** Reload Expo Go and walk through every tab. Especially check:
   - The splash.
   - The shrinking header.
   - The PDF reader.
   - Notes with the keyboard.
   - The native search bar.

   Send screenshots of anything off.
2. **Turn on live sync.** Once it's on, Wi-Fi, announcements and event changes reach phones within about 5 minutes without an app update. **Not started:** `dataUrl` is still `null` and there's no GitHub remote yet.
   - Create a GitHub repo, push `cdc2026-app`, and enable **Pages → GitHub Actions**.
   - Set `expo.extra.dataUrl` in `app.json` **before any TestFlight or App Store build**. The URL is built into the app, and a build without it never checks for updates.
3. **Fix the sync workflow** (`.github/workflows/sync-program.yml`) before relying on it during the conference:
   - **Stamp `updatedAt` automatically.** Right now phones ignore a new `info.json` unless someone bumps `updatedAt` by hand, and they show no error.
   - **Reject a broken `info.json`.** The app downloads the program and `info.json` together, so a JSON typo also stops program updates until it's fixed. Phones keep their old data in the meantime.
   - **Publish `arxiv.json`.** The app downloads it, but the workflow never publishes it, so new arXiv matches only reach phones with an app update.
4. **Apple Developer account** for the publishing organization (e.g. IEEE CSS). Then `npx eas-cli@latest build --platform ios` produces a TestFlight build for the committee. With a week left, App Store review and external TestFlight review may not finish in time. Internal TestFlight testers (App Store Connect team members) don't need review.
5. **Continue the faculty photos.** About 830 people remain, with chairs and organizers first. Each round covers about 150 people (limited by about 200 web searches per turn), so that's 5–6 more rounds. Say "continue photos".
6. **Native polish** (needs iPhone testing):
   - Long-press "peek" previews (Expo Router `Link.Preview` / `Link.Menu`).
   - Zoom transition from card to detail.
   - Liquid Glass surfaces (`expo-glass-effect`).

## Left before launch

- [ ] Wi-Fi network and password in `info.json` at registration. Still empty.
- [ ] One-line definitions of "HT Session" and "RI Session" in `info.json` → `sessionTypeNotes`. Still empty.
- [ ] Local arrangements to re-check restaurant hours in early December. **Due now.**
- [ ] Confirm room floor numbers on site (they came from earlier events' hotel maps).
- [ ] Re-run `node scripts/match-arxiv.mjs --retry-misses` weekly to catch new preprints.
- [ ] If the organizers can share the official PDFs, swap the arXiv links for the proceedings versions.
- [ ] Opt-out requests: add the person's author id to `photoOptOut` in `info.json`. Requests go to ahmad.taha@vanderbilt.edu.
- [ ] Android version, after you approve the iPhone app. It's the same codebase and mostly needs testing and store setup.

## What reaches phones without an app update

- **`info.json` and the program** (Wi-Fi, announcements, events, room changes): no update. Once live sync is on, phones pick up changes within about 5 minutes, or right away when the app is reopened, and keep a copy for offline use.
- **Screens, text and design:** `npx eas-cli@latest update` sends them over the air, with no App Store review. Phones apply them on the next launch or the one after.
- **Native changes** (new native libraries, app icon, permissions): these need a new App Store build.

## Later ideas

- [ ] Illustrated Hilton Hawaiian Village resort map with tappable conference centers (needs the official map as a reference).
- [ ] Home Screen widget and Lock Screen Live Activity for "Next: TuBT3 · Coral 2 · in 8 min" (needs a development build and TestFlight).
- [ ] Push announcements (e.g. room changes) as real notifications, not just in-app banners.
