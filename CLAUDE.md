# On Court Tennis Club website

Client: Coach Mark (Worradit Pathamarot), first and only indoor tennis court in Uttaradit. Owner of this repo: Bas.

## Working with Bas
- He is not a programmer. Speak simple Thai; explain a technical word the first time.
- Decide technical matters yourself. For choices that are his, give options with a recommendation, reason and risk. No open-ended questions.
- Ask before downloading files, adding packages, using anything paid, pushing to GitHub or putting anything online. Never send email for him.

## Status: round 3, direction A "strings" is built
- Bas chose A on 27 Dec 2026. Read `docs/brief.md` and `DESIGN.md` before changing anything visual. B and C stay in `docs/directions/` for reference.
- Branch `round3-strings` is live on GitHub Pages since 27 Dec 2026 (Bas asked for the link). The September look is on `main`.
- Bas then found the colours bland and asked for excitement; he picked mood 1 (blue cut with red, ball flying at the viewer) plus interface effects. Built 27 Dec 2026; see DESIGN.md section 9. Other moods are kept as pictures in `docs/moods/`.
- First screen changed 27 Dec 2026: big English club name painted on the court, then the only-indoor-court line and the coach's ITF training. See DESIGN.md section 3.

## Rules that must survive a redesign
- Logic in `src/store.js`, `src/booking.js`, `src/admin.js`, `src/promptpay.js`, `server/server.js`: booking without double-booking, lessons, membership, points, coach admin. Restyle the screens, do not rewrite the rules.
- Business data in `src/content.js`. Thai first, English toggle.
- Real photos and video in `public/media/`.

## Design rules
- Do not go back to the September look: near-black navy, neon yellow, glow, small tracked capitals above headings, pill buttons, floating score card.
- One signature object, few colours, one accent, calm Thai headline without wordplay, thin menu. No fade-up on every section, no card grids, no 01/02/03 labels.
- Thai text: line-height about 1.6–1.8 for body, break headlines by hand at phrases, never letter-space, never split by character when animating.
- Only true content. Samples are labelled "ตัวอย่าง". No invented reviews or numbers.

## Facts
- Confirmed: only indoor court in Uttaradit (club poster), ITF Level 1 Coach, LTAT/ITF Play & Stay, phone 091-024-5124, pro shop with stringing machine, results of Suthasinee Rattanapakorn.
- SAMPLE until the coach confirms: prices, opening hours, number of courts, points rules, rewards. Missing: LINE ID, PromptPay number, parents' consent for junior photos.

## Run and check
- Full check: `node tests/round3.mjs <url> <folder for screenshots>`.
- `npm install`, `npm run dev` (port 5173), `npm run build && npm start` (port 3000, real API).
- `build:single` and `build:preview` use Unix syntax; on Windows run them in Git Bash.
- Test at 360, 768, 1440 and 1920 px: menu, booking to the end, coach admin, drag then scroll, reduced motion, WebGL off, console errors. Report untested items as "ยังไม่ได้ทดสอบ".

## Git
- This folder may not be a git repository yet. Remote: https://github.com/tanawat35/oncourt-tennis-club (`main` = source, `gh-pages` = built site, live at https://tanawat35.github.io/oncourt-tennis-club/).
- GitHub Pages runs booking in demo mode; real bookings need a Node host.
