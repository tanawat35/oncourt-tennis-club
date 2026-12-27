# DESIGN.md: On Court, direction A "strings"

## 1. Theme
Midday light falling across an indoor hard court. One giant racquet is the whole stage; everything typed on the page is either paint on the court or printed on a white court line.

## 2. Colour roles
| Role | Value | Use |
|---|---|---|
| Court blue | `#0b46d8` CSS, `#0b3fd6` 3D | first screen, timetable, booking, close |
| Surround red | `#d63a0c` CSS, `#dc2f06` 3D | band that sweeps the floor, string scene, results |
| Line paint | `#f3f3ee` | white sections, text on blue, primary button on blue |
| Navy | `#14294f` | text on white, primary button on white, taken slots |
| Ball | `#dff03a` | the ball, the chosen slot, and anything being hit or pointed at |
| Error / OK | `#b3261e` / `#1d6b41` on white | form messages |

## 3. Type
The club name on the first screen: Zalando Sans Expanded Italic 640 (OFL), capitals, painted on the floor by `paintHeadline` in `src/scene.js`, with the yellow flight arc of the club's logo. The words under it: Bai Jamjuree 500/600 (OFL). Both only on the first screen (Bas's choice, 27 Dec 2026: English club name, modern face, credible coach, no "โค้ชมาร์ค" as headline).
Everything else: IBM Plex Sans Thai 400/500/600. Section heading 30–44 px / 1.35 weight 500, body 17 px / 1.75, small 15 px. Tabular figures for times and prices. No letter-spacing, no capitals device. Break Thai headlines by hand.

## 4. Components
- Button: rectangle, radius 3 px, 52 px high, weight 600. On blue: white with navy text. On white: navy with white text. Hover: ball yellow spreads from the pointer; press squashes it and throws felt; focus is a 3 px outline 3 px away; disabled 45 %.
- Text link: 1 px underline, never an arrow.
- Input: white, 1.5 px navy line, radius 3 px, 52 px high. Error: red line plus text.
- Slot: gap between strings. Free = clear, hover = white 30 %, taken = navy 72 %, chosen = ball yellow with navy text.
- Lists and prices are rows divided by a line, not cards.

## 5. Layout
12 columns, max 1320 px, gutter 24 px, side padding 20 / 40 / 72 px. Sections 96–160 px apart. Thick white painted line (24 px+) is the recurring divider.

## 6. Depth
Only the 3D stage has shadows. Flat colour everywhere else.

## 7. Do / don't
Do keep empty court around the racquet, use the club's real photos, label samples. Don't add glow, glass, pills, badges, card grids, eyebrow labels, second accent, fade-up on every block.

## 8. Responsive
Below 900 px the timetable shows one day: 4 × 4 gaps at 64 px or more. Racquet moves to the top of the first screen, headline painted under it. Page scroll is never blocked by the canvas.

## 9. Motion and effects (Bas asked for excitement, 27 Dec 2026)
One idea only: a ball hitting things. Four families, reused everywhere, never a fifth.
| Family | Where | Trigger |
|---|---|---|
| Impact (ring, felt, squash) | opening shot, buttons, chosen slot, booking replay | load, press, tap the ball |
| Felt trail | over the 3D stage, mouse only, amount follows speed | pointer |
| Court paint | white lines sweep a red band across the floor; headings are rolled on once | scroll |
| String | strings swing, slider track swings with the tension, taken slots close in a wave | drag, arrive |
Curves: `cubic-bezier(.16,1,.3,1)` for impacts, `cubic-bezier(.65,0,.35,1)` for paint; 160–420 ms for anything pressed, 800 ms for paint. Sun stripes drift slowly and stop after 25 s without input. Reduced motion: frozen frame of the hit, cuts between scenes, no trail, no particles.

## 10. For the next agent
Colours and type come from section 2 and 3 only. The racquet pose is fixed because its floor light is baked (`tools/bake`); move the camera, not the racquet, or bake again.
