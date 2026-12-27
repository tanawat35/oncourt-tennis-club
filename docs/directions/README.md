# Round 3: three directions (27 Dec 2026)

Status: **waiting for Bas to pick A, B or C.** Recommended: A. `overview.jpg` shows all three beside the current site.

These are still pictures, not a working site. A and B are Three.js scenes accumulated over 90–110 passes (soft shadows + sky light), far too slow to run live. In the real build, bake that light into textures (lightmap/AO) or load the still as a poster and cross-fade to a real-time scene that matches it.

## A. เส้นเอ็น (string bed), recommended
- Pictures: `A-1-hero.jpg`, `A-2-booking.jpg`, `A-3-phone.jpg`
- Centrepiece: giant ivory/navy racquet on the real court blue, ball pressed into the strings, headline painted on the court.
- Play: drag across the strings and they vibrate. Sound off by default, with a visible switch.
- Scroll: 1 racquet and ball → 2 camera drops onto the strings, whose gaps become the booking timetable → 3 string tension and the stringing service → 4 Coach Mark with real photo and video → 5 junior results → 6 back to the timetable, button "จองช่องนี้".
- Palette: court blue about #2f5db8, ivory #f3f3ee, navy #17386f, ball yellow #dff03a only for the ball and the chosen slot.
- Must hold: timetable cells are real buttons (keyboard, screen reader, 44 px touch target). On phones do not shrink the 13-column grid; show one day at a time.
- Risk: the strings must feel right to touch; test on a mid-range phone early.

## B. โรงยิมจิ๋ว (miniature hall)
- Pictures: `B-1-hero.jpg`, `B-2-night.jpg`
- Centrepiece: architectural model of the hall. Drag to rotate, slide 06:00–22:00 to change the light and see free courts.
- Scroll: 1 whole hall → 2 roof lifts, court → 3 coach and pupil → 4 pro shop → 5 results on the banners → 6 night, book this hour.
- Risk: layout and one-court count are illustrative. Needs the true plan and court count from the coach.

## C. วงสวิงหกจังหวะ (six phases of one real swing)
- Pictures: `C-1-hero.jpg`, `C-2-phase.jpg`
- Centrepiece: six cut-outs of one real swing from the club's own video (4th clip in `vdo/`). No WebGL, lightest, safest.
- Play: scrub the swing back and forth.
- Scroll: 1 six phases → 2–4 one phase at a time with coaching note → 5 coach and results → 6 book a lesson.
- Risk: source is 1080p, soft when enlarged; reshoot in 4K for a sharp result. Confirm who the player is and that he agrees. Coaching notes are samples for Coach Mark to check.

## Source
`source/` holds the draft scenes. From the project root: `npm install`, serve the root on port 5050 (`npx vite --port 5050`), open `/docs/directions/source/a.html?m=1&p=30` (`m` = scene 1 or 2, `p` = passes). `comp.py` and `strobe2.py` document how C's cut-outs were made; their inputs are not included.
