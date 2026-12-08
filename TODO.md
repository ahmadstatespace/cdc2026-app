# CDC 2026 app: status and to-do

Last updated December 8, 2026. The conference starts December 14.

## Done

**Program and data**
- The PaperPlaza scraper (`scripts/scrape-program.mjs`) pulls 285 sessions, 1,674 papers with abstracts, 3,582 people and 165 keywords. Times come from Program at a Glance, and the RI interactive blocks are linked to their talks. It was updated on December 7 for PaperPlaza's new page layout, and it now refuses to publish a program that looks broken.
- **Live sync is on.** The repo is public at https://github.com/ahmadstatespace/cdc2026-app, and data is served from https://ahmadstatespace.github.io/cdc2026-app/data/. `sync-data.yml` publishes on every commit to `assets/data/` (about 40 seconds until it's live) and re-scrapes PaperPlaza every 15 minutes. Phones read a tiny `version.json` on launch, every 2 minutes and when reopened, and download only what changed. `info.json` is checked before publishing, and `updatedAt` is filled in automatically.
- **Web version** at https://ahmadstatespace.github.io/cdc2026-app/ (`web.yml` rebuilds it when code changes). It has no reminders or iPhone-only polish, but works on any phone or laptop, including Android.
- Independent branding: bundle ID `io.github.ahmadstatespace.cdc2026`, and an "independent app, not affiliated with IEEE" note in About.
- `assets/data/info.json` is the organizer-editable content: announcements, Wi-Fi, social events, plenaries, committees, sponsors, rooms, travel tips and photo opt-outs.
- arXiv: **736 of 1,674 papers** are matched to preprints (`scripts/match-arxiv.mjs`; 53 new on December 8). A match needs a near-identical title plus a shared author surname.
- Faculty photos: **306** so far (198 added December 8), each from an official institutional profile that matches the person's name and affiliation, and each reviewed by eye. Sources are in `assets/data/photo-sources.json`.
- **iOS polish:** long-press previews with menus (star, go to room or session, share, "This is me"), a zoom from session card to session page (iOS 18+), and Liquid Glass pills, chips and buttons (iOS 26). Android and web keep plain taps and the current styling. It still needs testing on an iPhone (Still to do, step 4).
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
- **Info & Maps:** redrawn floor plans (Mid-Pacific, Tapa, Kalia, the exhibits and registration in the Coral Lounge, and the whole resort). Tap a room to see what's on; every room page shows where it is. Also venue and live room schedules, Wi-Fi, social program, special sessions, plenaries, eat and drink, explore Honolulu, travel tips, committees, sponsors, and About (sync status, preview mode, 24-hour time).
- **Session, paper, author, topic and room pages:**
  - Papers have an **arXiv PDF** chip, a "Read the paper" card, an in-app PDF reader, and private notes.
  - Authors show their photo, a credit line and an opt-out email link.
- **Design:**
  - Ocean/lagoon palette, Fraunces display type, striped sunset sun and waves.
  - The sky follows Honolulu time (dawn, day, golden hour, sunset, night with moon and stars).
  - Animated splash, illustrated empty states (hibiscus, sea turtle, island), staggered motion, star confetti.
  - Dark mode, and support for the iPhone's Larger Text setting.
  - App icon.
- **Quality:** type check, lint, Expo Doctor (20/20) and the production iOS build all pass.

## Still to do

### You
1. **Wait for Apple's approval** of your Apple Developer account (enrolled and paid December 8; usually a day or two, by email).
2. **Start the first iOS build** once approved. In Terminal, from the `cdc2026-app` folder:
   ```bash
   npx eas-cli@latest build --platform ios --profile production   # asks for your Apple ID once
   ```
   It builds in the cloud in about 15–20 minutes. Then tell Claude, to do the TestFlight steps together (step 3).
3. **Share on TestFlight:** run `npx eas-cli@latest submit --platform ios`. Then in App Store Connect → TestFlight, create an external group, turn on its **public link** and submit the build for Beta App Review (often about a day). Mention "independent app, not affiliated with IEEE" in the beta description. Add the public link to your website next to the web version.
4. **Test the native polish on your iPhone** (reload Expo Go):
   - Long-press a session card: a preview with Add to My CDC, Go to room and Share. Long-press paper and people rows too.
   - Tap a session card on iOS 18+: it should zoom into the session header. If the top bar glitches, set `ZOOM` to `false` in `src/components/peek-link.tsx`.
   - On iOS 26: glass pills and chips on Program, Search, Eat & drink, At a glance, Today and session pages. Check light and dark mode, and maximum Larger Text.
   - A plain tap still opens pages, and tapping a card's star doesn't open the page.
   - Earlier checks still open: the splash, the shrinking header, the PDF reader, notes with the keyboard and the native search bar.

### Claude
5. ~~Finish the arXiv re-check~~ **Done December 8:** 53 new preprints, 736 papers linked, published.
6. **Make sure the automatic 15-minute PaperPlaza checks start.** GitHub hadn't started the schedule on the new repo yet as of December 8 (manual runs work). Your own `info.json` edits don't depend on it.
7. **Continue the faculty photos** when you say "continue photos". 123 of 355 chairs and organizers still have no photo. The next round's lists are in `../photo-work/` (next to this folder, not in the repo): `round1-status.json` (178 people never searched, 105 skipped with reasons), `cands.json` (remaining candidates in priority order), `results-merged.json` and `BRIEF.md`.
   - **Blocked automated access** (may work from a browser): umich (Seiler, Bloch, Oymak, Kolmanovsky, Tzoumas, Mathieu), JHU (Maheshwari, Drgona, Fazlyab), Monash (Molloy, Ratnam), UVA (Zongli Lin, Bezzo), Buffalo, Polytechnique Montréal, PPPL, NUS, Columbia, LAAS.
   - **Worth a look:** Wei Xiao (NTU; a common name, and his research area isn't confirmed on the page). Casual or low-resolution sources: Valcher, Weiwei Hu, Ushirobira, Laurenti, Jungers (black and white).

### Done December 8
- Live sync, the web version, and the info.json checks and automatic `updatedAt` (see Done above).
- Over-the-air updates: EAS project `@ahmadtaha89/cdc2026`, `expo-updates`, and `production`/`preview` channels. After the first build, `npx eas-cli@latest update --channel production -m "what changed"` sends code and design fixes straight to installed apps.
- Your homepage links to the app. Your own photo is added (306 photos in total).
- Wi-Fi is live (CDC2026 / controls). The social program now matches the official page, and the 7 missing special sessions (MERL, RTX and MathWorks sponsor sessions, NSF CAREER, NSF EPCL, EBL III, Future of Control) appear in the Program tab.
- Maps: the Info tab became **Info & Maps**, with floor plans for every CDC room. Needs build 3 (or an over-the-air update) to reach phones.

## Left before launch

- [ ] One-line definitions of "HT Session" and "RI Session" in `info.json` → `sessionTypeNotes`. Still empty.
- [ ] Local arrangements to re-check restaurant hours in early December. **Due now.**
- [ ] Confirm room floor numbers on site (they came from earlier events' hotel maps), and check the redrawn maps against the real hallways.
- [ ] Re-run `node scripts/match-arxiv.mjs --retry-misses` every few days to catch new preprints, then commit `assets/data/arxiv.json` (it publishes automatically).
- [ ] If the organizers can share the official PDFs, swap the arXiv links for the proceedings versions.
- [ ] Opt-out requests: add the person's author id to `photoOptOut` in `info.json`. Requests go to ahmad.taha@vanderbilt.edu.
- [ ] Android version, after you approve the iPhone app. It's the same codebase and mostly needs testing and store setup.

## What reaches phones without an app update

- **`info.json`, the program and arXiv links** (Wi-Fi, announcements, events, room changes): no update. Phones pick up changes within about 1–3 minutes of the commit, or right away when the app is reopened, and keep a copy for offline use.
- **Screens, text and design:** `npx eas-cli@latest update` sends them over the air, with no App Store review, (set up December 8). Phones apply them on the next launch or the one after. The web version rebuilds itself on every push.
- **Native changes** (new native libraries, app icon, permissions): these need a new App Store build.

## Later ideas

- [ ] Illustrated Hilton Hawaiian Village resort map with tappable conference centers (needs the official map as a reference).
- [ ] Home Screen widget and Lock Screen Live Activity for "Next: TuBT3 · Coral 2 · in 8 min" (needs a development build and TestFlight).
- [ ] Push announcements (e.g. room changes) as real notifications, not just in-app banners.
