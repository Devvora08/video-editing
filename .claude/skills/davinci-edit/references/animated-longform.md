# Fully animated long-form (voiceover → 5 to 10 min animated video)

The approved way to make a long video from the creator's voiceover alone, proven on "My First Week on YouTube"
(7:08, `edited_videos/first_week/first_week-v1.mp4`). The creator called the styling, music and real-world UIs
exactly what they wanted. **Start every new animated long-form from this file and the kit in `animated/`.**
Resolve is not needed for this; it is all HyperFrames + FFmpeg.

## What the creator wants (non-negotiable)
- A new visual for nearly every sentence, each one showing literally what the voice says (inspired by two
  references, see `style-study/STYLE-STUDY.md`): kinetic type, diagrams that build on the words, counters, cards.
- **Real platforms look real.** When he talks about X, LinkedIn, Reddit, Facebook, YouTube, YouTube Studio,
  Google Meet, WhatsApp, Telegram, n8n, DaVinci Resolve, etc., build a near-exact UI of that product (layout,
  colours, type sizes), using his real profile details from the reference screenshots he provides (he keeps them
  in the video folders, e.g. `edited_videos/12-10-2026/*_reference*.png`). His handles: X `@Devvora15`, YouTube
  `@devvora08`, site `devvora.dev`, subreddit `r/YourServiceGuy`. Real screenshots (his site, sponsor email) are
  shown as images in a browser/mail window, scrolled and highlighted.
- Name spelling: **Dev Vora** (two words). Parakeet mishears it.
- **Plain white one-line subtitles** at the bottom (40 px, soft shadow, no highlights). Keep y > 950 clear.
- **Chapter title card**: thin white outline box that draws in from its sides, light Geist 300 text, a mono
  "CHAPTER 0N" kicker above (his reference: `edited_videos/first_week/N8N Automation Title Card.png`).
- **No chapter navbar** (creator's call, 2026-11-24): videos must feel seamless; chapters are production structure
  only. `lib.js` keeps the navbar off unless a page passes `navbar: true` (only for re-rendering old videos).
- **Dark gradient per chapter**, a different palette each (bg, glow, two drifting blobs), dark enough that every
  element reads clearly. Palette may shift inside a chapter at a new idea.
- Smooth motion only: soft ease-outs (power3.out, 0.55 s+), no bounce/elastic/back eases, transforms only.
- Nothing overlaps: snapshot every scene and fix collisions before rendering.
- No made-up numbers. Only figures he states; charts without values are fine as illustrations.
- **1080p by default. Do not render 4K unless he asks for it for that video** (he declined 4K for the pilot).

## The pipeline
```bash
SK=.claude/skills/shorts-edit/scripts; A=.claude/skills/davinci-edit/animated; V=edited_videos/<video>; W=$V/_work
export PYTHONUTF8=1 TEMP=/d/devtools/tmp TMP=/d/devtools/tmp
```
1. **Script first (if he asks).** Write the script as spoken lines only, chapter headings he reads aloud
   ("Chapter two: quality over quantity"), nothing else in the file (he found visual notes in it confusing). Keep a
   separate storyboard file for yourself. Fill every [bracket] with his real facts before he records.
2. **Clean + transcribe** the voiceover: `python $SK/clean-audio.py --in $V/<audio> --out $W/media/audio/voice-clean.wav`,
   16 kHz copy, `python $SK/transcribe.py --audio ...-16k.wav --out $W/transcripts/raw.json` (background job, minutes).
3. **Cut plan**: read the transcript with word times; find the spoken chapter titles and every retake ("they are
   giving me and they are giving me", "change how change how", a restarted sentence, "David, DaVinci"). Write
   `$W/build/plan.json` (format in `animated/plan.py`; full example in `animated/examples/first-week/plan.json`):
   kept source ranges per chapter, word fixes for mishearings, phrase fixes. Spoken titles are cut; each chapter
   gets 2.8 s of room at its start for the title card. Then `python $A/plan.py $V`.
   Check subtitle lines for orphans and mishears and iterate plan.json until clean.
4. **Music**: `python $SK/music.py --out $W/media/audio/music-raw.wav --duration <total+2> --mood calm --seed 11`
   (calm was approved).
5. **Images**: put the video's assets in `$W/build/img/` (avatar.png cropped from a profile screenshot, his
   thumbnails, site/email screenshots). Check every thumbnail's label matches what it's used for.
6. **Pages**: one `build/chN/page.html` per chapter (`<style>`, markup with `.clip` scenes, `<script>` calling
   `FW({...})`), plus `sfx.json`. Start by copying the closest example chapter from `animated/examples/first-week/`.
   Time every element 0.1 to 0.2 s before its word (`words.json` gives chapter-local times).
   `python $A/mk.py $V N`, then in `build/chN`: `npx hyperframes lint` (0 errors) and
   `npx hyperframes snapshot --at <every scene> --no-end --describe false -o ../../snaps/chN`. **Look at the sheet**,
   fix overlaps, re-snapshot changed beats.
7. **Render** chapter by chapter in the background, one at a time: `bash $A/render.sh $V 1080 0 1 2 ...`
   (~3.5 s per second of video; a 7 min video is ~25 min). Build the next chapter while one renders.
8. **Assemble**: `python $A/assemble.py $V 1080 v1` joins the chapters, ducks the music under the voice, levels to
   -14 LUFS / -1.5 dBTP and writes `extras/chapters.txt` (YouTube description timestamps) and `extras/<video>.srt`.
9. **QC** the file: ffprobe (video = audio length), ebur128, blackdetect (only the 0.7 s fade-in is OK),
   silencedetect (no gap > 2 s), a contact sheet of the rendered MP4 (look at it). Then send it.

## The kit (`animated/`)
- `shared/lib.css`: tokens, background layers, navbar, title card, subtitles, cards/pills/tiles/windows/avatar.
- `shared/lib.js`: `FW(cfg)` returns `tl` and helpers: `IN`, `INS` (stagger), `OUT`, `WIPE`, `DRAW` (stroke draw-on),
  `COUNT`, `TYPE`, `PULSE`, `FLOAT`, `BG(at, [bg, glow, blob1, blob2])`, `NAVIN`, `TITLE(id, at, out)`, `SUBS`, `done`.
  `cfg = {id, chapter, duration: DUR, palette, doneAt}`. Navbar off by default (`navbar: true` brings it back); `NAVIN`/`NAVOUT` do nothing without it.
- `plan.py`, `mk.py`, `render.sh`, `assemble.py`: see their headers.
- `examples/first-week/ch0..6/`: the approved pages, the scene library. Reuse and adapt:

| Scene | Where |
|---|---|
| YouTube Studio upload dialog, Studio analytics (retention + viewed-vs-swiped) | ch0, ch1 |
| Week calendar with ticks, $0 → $1K MRR track, "IN PUBLIC" stamp, crossed-out plan card | ch0, ch1 |
| Day cards from real thumbnails, daily loop circle with a runner dot and spinning clock | ch1 |
| Stat cards counting up, retention curve with a red ring + "?" | ch1 |
| Crowd grid lighting up (algorithm tests on 100 → 300 → 1,000) | ch2 |
| Phone Shorts feed with a swipe gesture, two signal meters | ch2 |
| Stamps on cards ("RUSHED"), slam headline "QUALITY > QUANTITY", YouTube search with an OUTLIER result | ch2 |
| Script doc writing itself, 3 hook cards fanning out, time-split bar, weekly plan calendar, goal curve | ch2 |
| Client cards, 3-column "this week" (checklist, 5:30 AM board call grid, pitch with agent tree) | ch3 |
| Google Meet + WhatsApp windows, brand node, real site in a browser scrolled to services with highlights | ch3 |
| **X, LinkedIn, Reddit, Facebook, YouTube channel UIs** swapping with a left icon rail | ch3 |
| Platform web linking to a hub, visitor dot → CTA, real email zoom + highlight, 30-day ring + server rack | ch3 |
| Storefront illustration, **n8n editor** (dotted canvas, n8n nodes, bezier edges, packets, ✓, "1 item") | ch4 |
| `flow(canvas, nodes, edges)` builder with `node/edge/run/pkt`, product page form, Telegram bot phone | ch4 |
| Private dashboard (bars + lines, no fake values), 6/16/1 counters with a workflow grid | ch4 |
| Overflowing to-do → agent cards, Claude Code terminal, pipeline with ticks, DaVinci Resolve timeline | ch5 |
| Scheduled-jobs board, Me/Agents split | ch5 |
| Reference cards (abstract, never their footage), voice waveform → chapter mosaic, kinetic quote | ch6 |
| Subscribe press → "Subscribed ✓", comment poll bars, thank-you card | ch6 |

Palettes used (bg, glow, blob1, blob2): opening `#03061a #1238c8 #0a9fc0 #2b1aa0` · YouTube red
`#120309 #8e0f26 #ff2d55 #4a0a8a` · violet `#0d0418 #6512aa #e040fb #2e1ab0` · blue/gold `#040a1e #1a36b0 #ffb904 #2b4bff` ·
n8n `#100c14 #a02a4a #ff6d5a #5b3cff` · warm store `#120e0a #8a6a1a #f1d48a #ff6d5a` · teal `#031412 #0a6a5c #0AF0F0 #22d46b` ·
sunset `#140814 #8a2a4a #ff6a3d #7a2ab8`.

## Traps hit on the pilot (do not repeat)
- `:nth-of-type` counts tags, not classes: give repeated elements ids (`#a1..#a5`).
- `DRAW` overrides `stroke-dasharray`, so a dashed line drawn with it turns solid: fade/scale a dashed line instead.
- GSAP `xPercent: -50` plus a CSS `transform: translateX(-50%)` shifts twice: use one.
- Bars in a flex row need `height:100%` or a scaleY tween shows nothing.
- Never tween width/height/left/top/letter-spacing (lint error, stutters): transforms only; morph shapes with scaleX/Y
  and fade in contents (icons) after the morph so they do not squash.
- Every SFX on its own track (mk.py does it), long sounds capped (risers 1.6 s) or the renderer drops overlaps.
- The lint check wants `window.__timelines` in the page itself (mk.py adds it).
- Elements placed near the title/heading area (y < 240) or the subtitle band (y > 950) collide: check both.
- Two heavy jobs at once (render + render) risk the 8 GB machine; snapshots while a render runs are OK.
- A stopped background render leaves its node/Chrome children and the loop running: kill the render loop processes
  too, then remove the partial output folder.

## Dr. Zeroday rig + episode pipeline (the "Zeroday Transmissions" series)
Series host (renamed from "Dr. Doom" on 2026-11-24: Marvel owns that name, and the first art was too close to Rick and
Morty). Art and bible: `characters/dr-zeroday/` (`cutout.png` is the rig source). Episodes are planned in the
"Zeroday Transmissions" tracker artifact (script beats with CENTER / CORNER / OFF staging). Code keeps its `DOOM` names.
Fully automated per episode: the creator approves the script, Claude does voice, animation, render and QC.

**Creator rules for this series:** voice at natural speed (never sped up; 13+ min is fine); chapter title cards yes,
spoken chapter headings no, chapter navbar no; seamless joins between chapters; no invented numbers on screen.

### Pipeline (paths from the repo root; V = edited_videos/<episode>)
1. Pull the episode from the tracker db into `$V/_work/build/script_final.json` ({chapters:[{title, beats:[{stage,line,visual}]}]}).
   Resolve every `[CHECK]` with a sourced fact or cut it; drop any spoken "Chapter N:" beats.
2. `python $A/zeroday_voice.py $V --dry-run` (credits), then without it: ElevenLabs v3, voice `fCmqN9EEOTqbAwGQjcWH`, chunks
   cached by text hash, chapters 1.2 s apart, clean voice (70 Hz high-pass + loudnorm; the old radio "transmission" effect was dropped in Dec 2026 as grating) -> `media/audio/voice-clean.wav` + `build/voice_segs.json`.
   Pronunciations (Zero-day, G P T four, M M L U, S W E bench, L M Arena) and a few v3 tags live in the script's SAY/TAGS.
3. 16 kHz copy, `transcribe.py` -> `transcripts/raw.json`; `python $A/align_script.py $V` (script spelling, Parakeet timing).
4. `build/plan.json` (voice-clean, aligned.json transcript, one seg per chapter from voice_segs, title_lead 2.8), then
   `plan.py`, then `python $A/beats.py $V` -> `chN/beats.json` (beat start/end + every word's start).
5. `music.py --mood calm --seed 11`; copy `$A/zeroday/theme.{css,js}` into `build/`.
6. One `chN/page.html` per chapter (see `edited_videos/ep01_smartest_ai/_work/build/ch*/page.html` as the scene library):
   `FW` with the PREVIOUS chapter's palette, `DOOM(K, {duration: DUR, at, t0: G0})`, `ZK(K, D, BEATS, {palette, from, g0: G0, title, n, last})`,
   one `Z.scene(a, b)` per beat group, times via `Z.w(beat, word)`, `Z.stageAll()` for CENTER/CORNER/OFF moves.
   `const SFX = [[beat, "w7+0.1", "file.mp3", vol], ...]` in the page puts sounds on exact words (mk.py reads it).
7. mk.py, lint, snapshot every beat at ~85 % of its length, fix, render.sh, assemble.py, QC.

### Kit pieces
- `shared/doom.js` + `shared/doom/{body,head}.png` (from `build_rig.py`, measured on `characters/dr-zeroday/cutout.png`):
  mouth from the words (visemes, see "Set lighting, lip-sync and follow-through"), blinks, half-lid default, pupils `look()`, `lids()`, `tilt/nod/shake/sigh`, `spark()` (cube),
  `glitch()` (red visor flash + warning), `place('center'|'corner'|'corner-left'|'off'|'off-left')`. Idle runs on global
  time (`t0: G0`) so chapter joins don't jump. CENTER fills x ~780-1140 (put things at x < 720 or x > 1200); CORNER fills
  x ~1690-1855, y ~600-935. Feet at y 935, above the subtitles.
- **Body + hands (2026-11-25)**: layers `armC` (cube forearm), `armG` + `handG` (the extra "glitch hand"), `cuff` (drawn over
  both so they vanish into the sleeve), `legL/legR`. His right sleeve is EMPTY on purpose. Gestures, all `(at, ...)` in
  chapter seconds, time them to `Z.w(beat, word)`:
  `point(at, 'screen'|'up'|'down'|'right'|'camera'|deg, hold)`, `present(at, hold)` (cube out + open palm),
  `count(at, [t1, t2, t3])` (fingers 1-2-3 on list items), `thumbsUp/thumbsDown(at, hold)`, `wave(at, dur)`, `shrug(at)`,
  `raiseCube(at)`, `shakeCube(at)`, `wrong(at)` (gag: glitch hand points the wrong way, gets stared down, snaps back),
  `flick(at)` (RGB glitch on that hand), `lean(at, deg)`, `hop(at)`, `walk(spot, at, d)` (place + step cycle),
  raw `arm(at, 'G'|'C', deg)` / `pose(at, 'rest|fist|point|thumb|palm|one|two|three')`.
  Automatic: beat gestures on stressed words while he talks (`opt.auto: false` to disable), weight-shift sway, and every
  ~25-40 s the glitch hand drums/waves/glitches on its own (`opt.gags: false`). Explicit gestures always win.
  Use 2-4 explicit gestures per beat where he's on screen (point at the screen when it changes, count lists, shrug on
  punchlines); the automatic layer fills the rest. Test page: `edited_videos/_gesture_test`.
- `zeroday/theme.css` + `theme.js` (`ZK`): cartoon cards, chips, sticker text, stamps, hand-drawn arrows, ~60 drawn icons
  (robots, money bag, server, charts, gauges, cake, clapper, dice, scale...), soft ease-out motions, the chapter title card
  (he waits in the corner), palette fades from the previous chapter and blob drift on global time for seamless joins.
- `mk.py` extras: `build/theme.js`, `chN/beats.json` (as `BEATS`), `G0`, beat/word-relative SFX. `lib.js` navbar is off by default.
- If the art ever changes: re-measure HEAD/JAW/PUPILS/MOUTH_BOX in `build_rig.py` and the RIG block in `doom.js`, rebuild, test
  with `edited_videos/_doom_rig_test`.

### Set style (from Ep 2, the creator's `ref.png`)
Every shot is a full illustrated set, flat-vector explainer style, never the dark-gradient sticker look:
- Home set: `zeroday/lab.js` (`LAB(K, {duration, g0})`, copy to `build/lab.js`; mk.py loads it). Create it before `DOOM`.
  `L.screen` = the holo-screen div (690x440 local coords) -> `Z.scene(a, b, {parent: L.screen})`; `L.on/off(at)`,
  `L.glitch(at)`, `L.dim(at, to)`, `L.hide/show(at)`.
- Zeroday: `DOOM(K, {at: 'presenter', spots: {presenter: {x: 290, scale: .98}}, t0: G0})`; ZK with
  `cornerSpot: 'presenter', restSpot: 'presenter', titleBox: [175, 175, 690, 440, 58]` (chapter titles on the screen,
  turn it on with `L.on(0.05); L.off(BEATS[0].s - .2)`).
- Info cards like the reference: `Z.info(at, until, {icon, label, value, c})` (white, top-left, icon + label + big value).
- Prototype: `edited_videos/_lab_test` (Ep 1's Treadmill opening rebuilt in the lab).
- Cut-away sets: `zeroday/sets.js` (`SETS(K, {duration, g0})`, copy to `build/sets.js`; mk.py loads it).
  `ST.cut(Z, a, b, 'office'|'servers'|'street'|'stage'|'home', (s, R) => {...})` builds a full-frame set for beats a..b,
  with regions `R` (office `R.board`, stage `R.screen`, home `R.laptop`, street `R.signs`, servers `R.floor`).
  People: `ST.people(s, [{x, y (feet), s, seed, pose: stand|point|cheer|phone|shrug|wave|type, mood: neutral|smile|frown|shock|grin,
  hairStyle: short|long|bun|bald|cap, prop: phone|monocle|glasses|suit, top, pants, skin, hair}])` -> selectors to animate.
  Zeroday fades out during cut-aways: ZK `offMode: 'fade'` and stage 'off' beats (or `Z.stageAll({i: 'off'})`).
  Prototype: `edited_videos/_sets_test` (street, lab screen, servers, office, stage). Add new sets to SETSDEF as episodes need them.

### Episode rules from Ep 2 (creator, 2026-11-25)
- **No background music.** `plan.json` gets `"music": null`; assemble.py then only levels voice + SFX to -14 LUFS. Skip music.py.
- **Previously-on segment, every episode from #2:** 20-30 s in the middle (at a chapter boundary). Zeroday breaks the fourth
  wall, plays a clip from the previous episode's final MP4 on the lab holo-screen, and recaps it extremely sarcastically, telling
  viewers to watch it. Script beats are marked `RECAP CLIP:` in their visual. Build: cut the clip (muted, or ducked under his
  voice) from `edited_videos/<prev>/<prev>-v1.mp4`, show it inside `L.screen` (check HyperFrames renders a `<video>` clip there;
  if not, pre-extract frames with ffmpeg and flip through them), CORNER/presenter staging, a "PREVIOUSLY..." info card.
- **Subscribe roast, every episode from #3 (creator, 2026-11-26):** the script always has bits of Zeroday sarcastically
  calling out viewers who watch but never comment or subscribe, roasting them and urging them to do it. Place it in the
  first 3 minutes or the last 2 minutes (never the middle). Fresh jokes every episode, in his voice and tied to the topic,
  never the same line twice. Script beats are marked `SUBSCRIBE ROAST:` in their visual. Build: lab or presenter staging,
  visual gags allowed (a giant subscribe button he glares at, a comment counter stuck at 0).

### Explainer flow (from Ep 3; studied from the creator's `recording_1.mp4` / `recording_2.mp4`, 2026-11-25)
Two clips from the reference genre (36 s and 43 s). Measured: R1 moves through 6 environments, R2 through 8, i.e. a new
place every **5-7 s**, yet there are only 2-3 hard cuts per clip. The rest is continuous camera motion and objects that turn
into the next scene. Nothing goes back to a place it already left. Rules that follow:
1. **Forward only.** Each beat lands in a NEW environment; never return to one already used in the chapter. The lab is the
   exception and is used sparingly: cold open, the previously-on recap, the sign-off, and at most one short check-in per
   chapter. Everything else happens in a chain of fresh sets. Budget ~20-30 distinct environments per 12-min episode.
2. **Camera never sits still.** Every shot has a slow push-in or pull-back (about 4-10 % scale over the shot) or a slow pan;
   layered sets get parallax (background moves less than foreground). Big reframes: wide -> close on a detail, or close ->
   pull back to reveal the room (the E=mc2 board pulls back to show the classroom and the person at it).
3. **Object-led transitions, not fades.** Pick one per change, in roughly this order of use:
   - *zoom-through*: push into an object (a tablet, a screen, a dot, a label) until it fills the frame; it becomes the next scene.
   - *grow-to-card*: a small label chip grows into a full-screen title card, which then wipes away.
   - *element-to-scene*: an element bursts/fills the frame (flame, light, swirl) and the next scene is behind it.
   - *whip/streak wipe*: a fast horizontal wipe with white speed streaks (hard cut hidden in motion).
   - *carry-over*: an element from this scene reappears in the next (the inflation diagram turns up on a classroom board).
   Plain cuts only on a strong sentence break; never a cross-dissolve between environments.
4. **Dense, vibrant, layered sets** (creator, 2026-11-25: "visually stunning", "much much more details", "more vibrant").
   Finish of the reference: NO outlines on set pieces; every shape = base colour + one darker band + a soft white
   highlight streak; gradients on walls, floors and skies; real light (sun shafts with dust motes, lamp and screen
   glows, soft contact shadows under furniture); saturated, harmonious palettes; a vignette. The `rich worlds v2` kit in
   `zeroday/sets.js` (B() gradients, blk, hi, glow, shadow, beam, motes, booksV, plantV, globe, orrery, jar, mug, clockW,
   frameArt, corkBoard, mapPoster, monitorW, deskW, lampDesk, bunting, stringLights, planet, vignette) is the standard;
   new sets are built from it at that density (aim 150+ shapes per set, framed so props read large). Three depth layers in every set: background (wall/sky with windows, shelves, posters),
   midground (people, desks, boards, machines), foreground (a desk edge, a big hand, a person's shoulder cropped by the frame).
   Lots of small props (books, plants, sticky notes, charts on the wall, lamps). Saturated flat colours with ONE soft
   two-tone shadow per shape; little or no outline on set pieces. Each environment gets its own dominant hue so consecutive
   scenes never share a palette.
5. **Abstract diagram stages** for pure concepts: one flat saturated colour (mint green, pale cyan, deep violet, navy) with a
   few lighter blob/cloud shapes drifting behind, and ONE big centred diagram. Diagrams draw on (stroke animation), then the
   layout re-flows smoothly (elements shrink and slide up to make room for the next) instead of clearing the screen.
6. **Characters act, not stand.** People point, hold things up (tablets, books, notebooks), write, react; a giant foreground
   hand entering frame to hold the key object is a staple. Zeroday does the same: he can appear INSIDE cut-away sets as a
   big foreground presenter (waist-up, cropped by the frame bottom) using the arm/hand gestures, not only in his lab.
7. **Light text.** Minimal words on screen. Small white chips with an icon and two lines (role / name) tag people; the
   top-left info card for dates/key facts; titles type on letter by letter with the letter-spacing tightening as it lands.
   Bold dark uppercase on light stages, white on dark.
8. **Always something alive.** Twinkling stars, rotating galaxies, drifting blobs, blinking screens, idle people: no frame is
   ever frozen, but motion is smooth (no bounce), and only one thing at a time asks for attention.
- **Flow kit (from Ep 3)**: `zeroday/flow.js` (`FLOW(K, Z, {duration, g0, sets: ST})`, copy to `build/flow.js`; mk.py
  loads it). Create it after LAB / SETS / DOOM / ZK; call `F.done()` before `Z.done()`. A chapter becomes a chain of
  shots: `F.shot(t0, t1, {world | set | stage, cam, in, ...}, sh => {...})`, building into `sh.back / sh.s / sh.front`
  (ZK groups; elements start hidden, reveal them with Z.pop/rise or pass `show: true`).
  `world: true` = the lab (camera moves lab, holo-screen and Zeroday). `in: 'zoom'` with `into: [x, y, w, h]` flies
  through an object (the holo-screen is [175, 175, 690, 440]); `'reveal'` with `from` starts close and pulls back;
  `'wipe'` = whip pan + speed streaks; `'burst'` with `at`, `c` = colour bloom; `'cut'`. `sh.cam(at, [s, x, y], d, ease)`
  reframes mid-shot. `F.type(group, text, {cx, cy, fs, c}, at)` types titles on with closing letter-spacing.
  Rich sets (vibrant, darker-shade outlines, 3 layers): `classroom` (R.board), `sciencelab`, `newsroom` (R.wall),
  `rooftop`, `cafe` (R.counter), `boardroom` (R.screen), `space`, `factory` (R.belt), plus the older office / servers /
  street / stage / home. Zeroday as a big foreground presenter inside a set: spot `fg: {x: -560, y: 400, scale: 1.9}`.
  People feet ~y 790-840 so foreground desks/counters overlap them. Demo: `edited_videos/_flow_test`.
  **Fresh environments every episode (creator, 2026-11-26):** these sets are a starting library, not a rotation.
  - **The lab evolves**: it's the one constant, and it gets messier every episode: `LAB(K, {mess: <episode number>})`
    (levels are cumulative; add a new MESS level in lab.js each episode so the junk keeps piling up and moving).
  - **A few recurring sets** may come back on purpose (a running gag, a place the story returns to) when the creator
    wants it. Everything else, every explanatory scene, is a NEW environment built for that episode's topic. Nothing
    may feel repetitive: never a set from the previous episode, never the old flat office / servers / street / stage / home.
  - **EXTREMELY detailed (v3 standard)**: 300+ drawn shapes per environment (`ST.shapes(name)`; the v3 demo sets run
    333-1071), its own dominant hue, three depth layers, a light profile in `ST.lights`, and 6+ kinds of loop
    (`ST.loops(name)`): things that swing (`zpend`), bob (`zbob`), spin (`zspin`), steam, flicker, flap (`zflap`),
    blink, sway, drift. Every object, character and transition should be vibrant and moving: people blink
    (automatic) and talk (`talk: [[a, b]]`), animals breathe and wag, recurring characters like `ST.robot()` bob.
  - Check what earlier episodes used first: `grep -oh "set: '[a-z]*'" edited_videos/ep*/_work/build/ch*/page.html`.
    Never reuse a set inside the same chapter.
  - Reference build: `edited_videos/_style_demo` (Ep 2 voice, 38 s: lab mess 3 -> study -> museum -> loft -> airport
    -> engine room; v3 sets in sets.js "rich worlds v3").

### Moods, emotion tags and keep-clear labels (2026-11-25)
- **Moods**: `D.mood(at, 'angry'|'laugh'|'smile'|'sad'|'excited'|'nervous'|'fluster'|'smug'|'surprised'|'deadpan'|'serious'|'neutral', hold)`
  drives the face (live brows, wide or happy-closed eyes, smile/frown mouth, blush, anger steam), the visor (flame, HA,
  tear, sparkle, heart, ?! icons), the cube (dims when sad, sparks when angry) and the body/hands (fist, knee-slap laugh
  bounce, slump, raise cube + thumbs up, Kevin waves when flustered). Moods hold until the next one or `hold` seconds.
- **From the script**: lines carry ElevenLabs v3 tags (`[angry] They knew.`). zeroday_voice.py passes them to the voice
  and strips them from subtitles/alignment; beats.py times each tag to the word after it (`chN/moods.json`); mk.py injects
  `window.DOOM_MOODS`; the rig maps tags to moods (`D.tag`). So a tagged script animates its own emotions; add `D.mood`
  by hand only for silent reactions.
- **Keep-clear labels**: name tags, chips and pointers go through `Z.callout(group, subjectSel, html, {side, arrow})`,
  which places them beside the subject (first free side, inside the frame, above the subtitle band, off every other
  live subject and label); arrows stop short of the subject. `ST.people` register themselves as subjects; mark any
  other key object with `Z.subject(sel)`. `Z.info` cards move to the top-right automatically when a subject sits under
  the top-left slot. Gate every build with `python qc_overlap.py edited_videos/<video> <chapters>` (seeks the page every
  0.25 s; lists any label/card/chip covering a subject or Zeroday's face); fix until it prints "no overlaps".

### Set lighting, lip-sync and follow-through (2026-11-26)
Demo and stills: `edited_videos/_style_upgrade_test` (ch1 after, ch2 before, ch3 mouth-shape sheet;
`light_before_after.png`, `viseme_sheet.png`).
- **Set lighting**: Zeroday takes the light of each place. Every set has a profile in `ST.lights` (`from` = direction to
  the main light, `key` = edge-light colour, `amb` + `ambK` = ambient tint, `rim`, `shade` = far-side form shadow, `cast` =
  floor shadow thrown away from the light). FLOW applies it on every shot and blends it across the transition (world
  shots use `lab`, stage shots `ST.stageLight(colour)`); override with `light: {...}` on a shot, `light: false` to leave
  him alone, or `sh.light(at, profile, d)` / `D.light(at, profile, d)` mid-shot. The edge light sits inside his ink line
  (eroded mask), so outlines stay crisp. **A new set needs a light profile** that matches its drawn light (window
  side, lamp colour, sunset), or he looks pasted in.
- **Lip-sync from the words**: mk.py runs `shared/doom/visemes.py` on `chN/words.json` and injects `window.DOOM_VIS`
  (one letter per frame). Shapes: X rest, A M/B/P pressed, B teeth together, C open, D wide, E rounded, F puckered (oo/w),
  G top teeth on lower lip (F/V), H L, P breath before a line (small head + chest lift). Letter rules + a short irregular
  word list, no dictionary or download; shapes lead the sound by 2 frames, never hold under 2 frames, and depth follows
  the voice's loudness. Moods carry through (smile lifts the corners; F/E resist it). Bad shape on a word: add it to
  `EXCEPT` in visemes.py. `DOOM(K, {visemes: false})` = the old loudness-only mouth.
- **Follow-through**: the head drags behind lean, hops and `place`/`walk` moves (the body leans into a move), the glitch
  hand trails its arm. Built from eased lag-differences, so nothing swings past its rest pose (no bounce).
- **Living sets**: on top of clouds, motes, steam, clocks, fans and blinkers, plants (`plantV`) sway from the pot, lamp
  and screen glows (`glow`) breathe, monitors (`monitorW`) flicker and scan, factory rollers turn, and people from
  `ST.people` breathe and shift their weight (`idle: false` to stop one). Rule: every set has 3+ kinds of loop (check with
  `ST.loops(name)`) and the camera never sits still, so no frame is ever frozen.
- **Whip blur**: `in: 'wipe'` shots get horizontal motion blur that follows the pan speed (~26 px at the peak).

### Ep 3 additions (2026-11-27): real people, 23 new worlds, a camera that never shows the edge
- **Real people as caricatures**: `ST.celeb(group, 'sam'|'jensen'|'dario'|'satya', {x, y, s, pose, mood, talk})` draws a
  flat-vector caricature recognisable from hair, clothes and one prop (Sam: tousled hair, sage crewneck, wide eyes;
  Jensen: swept grey-black hair, black leather jacket; Dario: dark curls, glasses, collar under a blue jumper;
  Satya: close crop, beard, glasses, zip top). New `person()` options: hairStyle `tousled|swept|curly|crop`, `beard`,
  `eyes: 'wide'`, `jacket: 'leather'|'crew'|'zip'|'collar'`. Rules: never photoreal; they only act out things they
  really did; quote cards carry real, sourced quotes only; jokes are Zeroday's; scandals get a neutral, dated news card
  with the source and nobody else involved is drawn. Add new people to `CELEB` in sets.js. Name-tag each one the
  first time they appear (`E.tag` in Ep 3's theme.js: role + name).
- **New sets (all 300+ shapes unless noted, light profiles in `LIGHTS`)**: dorm, living, racetrack, courtroom,
  highstreet (R.signs), goldtown / goldtownNight (R.sign, R.door), keynote (R.screen), lobby (revolving door, `zrev`),
  desert (cranes), trading (R.tank, ticker), restaurant (R.table), lemonade (R.stand), casino (R.table), vault,
  party (R.table), amusement (ferris wheel), raincity (R.billboard, rain), exchange (R.bell, lightning), hallway
  (three numbered doors R.doors, the hub for "three futures"), office2000 (R.wall), fibre (underground cutaway,
  R.cable), darkfield, parade (R.signs). Thin ones (~290): lobby, hallway, fibre. Contact sheet:
  `edited_videos/_ep03_sets_test` (rebuild with mk.py, snapshot every 1.2 s).
- **New loops**: `zrain` (falling streaks), `zconf` (confetti), `zjig` (crowd heads bob), `zlaser` (sweeping beams),
  `zrev` (revolving door panels), `zcar` (traffic crossing), `zfw` (ferris-wheel cabins). Helpers: `crowd()`, `rain()`,
  `confetti()`, `skyline()`, `win()` (now clips its view to the frame), `lamppost()`, `awning()`, `balloon()`, `tree()`,
  `planks()`, `sign()`, `bulbs()`, `laser()`, `car()`, `crt()`, `slot()`, `door()`. `B().cp(x, y, w, h)` = a clipPath.
- **FLOW camera clamp**: shots can no longer pan past the frame's edge; any centre point is clamped for the zoom.
- **Lab overlays that ride the camera**: `Z.group(K.$('#lab'))` puts props, tags, the comment counter and Gerald inside
  #lab so world-shot camera moves carry them; root `Z.scene` items stay put (use them only on still lab shots).
  The recap `<video>` sits outside #lab, so the recap shot uses `cam: 'still'`.
- `L.dim(at, to)`: `to` is the darkness (0 = normal, 1 = black). Restore with `L.dim(at, 0)`.
- Icons that exist in theme.js: robot, bag, server, phone, cal, bubble, doc, chart, gauge, coin, scale, play, person,
  cake, soup, news, receipt... (no `chat`). A missing icon throws and freezes the whole chapter: run
  `npx hyperframes validate` on every chapter before snapshotting.
- **Aired sets** (don't reuse as explainer scenes): Ep 2: office, street, home, stage. Ep 3: every new set above plus
  cafe, boardroom, classroom, factory, sciencelab, newsroom, servers, airport, study, engineroom, loft, rooftop.
  Still unaired: space, museum (has Ep 2's chatbot case baked in).

### Sound design (from Ep 4, 2026-11-29): people in the room, not just his voice
Viewer feedback: "it's always just Dr. Zeroday's voice". With no music, the old 19 UI sounds (whoosh/pop/chime at 0.3)
vanish after loudnorm. From Ep 4 every episode uses the generated library (`animated/sfx_gen.py`, ElevenLabs Sound
Effects; list + suggested volumes in `shared/sfx/LIBRARY.md`):
- **Sparse, from Ep 7 (creator, 2026-12-04, overrides the counts below):** never any glitch sound (glitch-1/2/3 are banned; Ep 6's
  were "way way too irritating"), and never a stretch with an effect every second (Ep 6 ch0 stacked 4-5 per beat). About 3-4 accents
  a minute, reactions/stings 20 s+ apart, the ambience bed carries the rest. mk.py enforces it (`SFX_GAP` 4 s, `SFX_BIG_GAP` 20 s,
  volume caps 0.35 / 0.45) and prints what it drops: move those, don't raise the limits.
- **Reactions** (`crowd-gasp`, `-ooh`, `-aww`, `-laugh`, `-applause`, `-cheer`, `-boo`, `-groan`, `-wince`, `-whoa`, `-murmur`)
  on reveals, punchlines and shocks: 1-3 per minute, never under his words' key syllable; put them in the gap after a line.
- **Stings** (`sting-dun/boom/triumph/sly/wonder/sad-piano`, `bass-drop`, `tension-drone`, `drumroll`, `heartbeat`,
  `record-scratch`, `clock-tick-fast`, `gavel`, `stamp-thud`) on story turns; **foley** for what's on screen.
- Volumes 0.4-0.6 (the LIBRARY.md column), not 0.3. mk.py lets `crowd-/sting-/tension-...` sounds run up to 5 s (others 2.2 s).
- **Ambience beds** per set: `build/amb.json` = `[[global_start, global_end, "amb-diner.mp3", 0.12], ...]`; assemble.py loops,
  fades and ducks them under the voice. One bed per environment, change it on every set change.
- Script beats carry `SFX:` cues in their visual notes; follow them.
- Generating more: add to `LIB` in sfx_gen.py and run it (skips existing files). The API key needs the
  **Sound Effects** permission (it only had Text to Speech + Voices on 2026-11-29).

### Ep 4 additions (2026-11-29): lab-less character study, word-text cues, DM Sans fix
- **Format**: no lab, no recap; Zeroday stays CORNER over full sets the whole episode (spot `hero` {x: 640, scale: 0.6} for his
  intro/aside lines). Pages: `edited_videos/ep04_jensen_huang/_work/build/ch*/page.html`; helpers `EP4` in that build's theme.js
  (`X.ww(beat, 'word', nth)` = time of a word by its text, year badges, calendars, counters, hourglass, self-drawing lines, flash, hush, news cards).
- **Cues by text**: SFX offsets can be `"w:token"`, `"w:token#1"`, `"w:token+0.3"` (beats.json now has `txt`). Pages may declare
  `const AMB = [[t0, t1, "amb-x.mp3", vol]]` in chapter time; assemble.py collects them. Put a quiet bed under title cards or
  silencedetect flags a 2.4 s gap.
- **Fonts**: the DMSans-*.woff2 files hold almost no glyphs; any `font: ... 'DM Sans'` without a fallback rendered serif (Ep 3 shipped
  that way). lib.css now maps "DM Sans" to Geist.
- **Aired in Ep 4** (don't reuse as explainer scenes): arrivals, reformbath, diner93, taiwan60, canal, tacoma, kentucky, dorm70, tobacco,
  corridor70, oregon, kitchen70, gym, dinerKitchen, eelab, chipoffice, vcoffice, pcstore, tokyoroom, nightoffice, lanparty, living01,
  unilab, gameshop, crashfloor, lonelyroad, toronto, sfloft, port, arena, castle, tattoo, lecture, stormcliff, hqdawn, kyspring.
- **9:16 reel from a long-form chapter**: re-render the chapter with `#sub{display:none}`, then `compose_reel.py` (in the Ep 4 folder):
  blurred fill, full 16:9 frame at y 560, hook title, word-highlight captions, audio from the final mix.

### Ep 5 additions (2026-11-30): built for the analytics
- **Why**: Ep 1 lost over half its viewers by 0:08. Now: frame 0 = the thumbnail's object, 5 places in the first 10 s, no chapter title cards
  (`title_lead: 0`), no lab / recap / early subscribe roast, subtitles 44 px bold with a dark halo, a visual change every 3-5 s, and a 7 s end-screen
  tail (pad the last voice.wav, raise its `dur` in chapters.json; last shot `cam: 'still'` so YouTube's elements line up).
- **One-call boot**: `EP5({id, n, DUR, G0, BEATS, SUBS, pal})` in `edited_videos/ep05_gta6/_work/build/ep5.js` returns everything, plus props
  (`H.p_stick/phone/btn/x/walker/kid/laptop/tv/kbd/mouse/key/bar`). Keep the text `DOOM(` in the page (a comment is fine): mk.py looks for it.
- **Alignment**: props that must sit on a set's back layer need `parallax: false` on the shot. `ww()` matches by prefix: 'no' also hits 'novel', 'a' hits 'and'.
  `fromTo` with opacity 1 shows the object from frame 0: add `immediateRender: false`.
- **Check claims on screen too**: no invented quotes, counts or room numbers in cards.
- **Aired in Ep 5** (don't reuse): hotelpink, hotelblue, evidence, courtshop, spiretown, pirateharbour, jobcentre, sevendoors, motorwayhotel, blueprint,
  datacity, bighouse, corpdoor, archive5, ridestreet, keymarket, kitchen5, kitchenAM, bath5, bedroom5, towercut, ceiling5, hearing, studio5, scaffold,
  site5, costroom, hotelhall, jury12, ward5, neoncity, sidedoor, doorstreet, faxstudy, fortress5.

### Ep 6 additions (2026-12-03): "Did AI Just Break Encryption?"
- **Creator rules from Ep 6**: clean voice (no radio effect); Dr. Zeroday narrates only, no personal asides or "I'm from the future"; no personal lines at all, not even a creator line (from Ep 7); two thumbnails for Test & Compare (host vs no host, same palette).
- **One-call boot**: `EP6(...)` in `animated/zeroday/ep6.js` (build theme.js = `animated/zeroday/theme_ep4.js` + `ep6.js`, as the episode snap.sh does) (EP5 + props `H.p_lock(kind: old|new|crack|ok)`, `p_paper`, `p_post`, `p_lattice`, `p_noise`, `p_qchip`, `p_browser`, `p_search`, `p_sms`, `p_update`, `p_prime`, `p_snail`, `p_shield`, `p_bankapp`).
- **Set density check without a browser**: `node count6.js sets.js` style script (stub `window.SETS` with a fake `K`, call `ST.shapes(name)`); every new set must reach ~300 shapes before rendering. A set whose function has no `const front` line needs extras inserted before its `return`.
- **Aired in Ep 6** (don't reuse): bank6, trader6, attic6, bus6, chalk6, hall6, tower6, quantum6, forge6, papers6, seminar6, observ6, plinth6, branch6, scam6, doors6, devdesk6, park6.

### Ep 7 additions (2026-12-04): "GTA 6 Is Too Much for the PS5"
- **Real media in topic videos** (creator: people who click GTA 6 and see none of it leave). Official press screenshots
  as full frames (`H.real`), on drawn TVs/monitors/frames (`H.screenImg`, `H.photo`) and captured news pages in a browser
  frame (`H.page`), each with a source chip. Never the game's audio. Look at every screenshot before using it: Ep 7 dropped
  one with characters holding guns and one framed on a bikini close-up. Sites behind bot checks become text news cards.
- **Sound budget is enforced in `mk.py`**: no glitch sounds, 4 s between any two SFX, 20 s between "big" ones
  (crowd, sting, bass-drop, drumroll, heartbeat, tension, record-scratch, impact-bass). It prints what it drops; plan
  around it (Ep 7 averaged 3-4 SFX per chapter).
- Ep 7 props live in `_work/build/ep7.js`, which wraps `EP6` (same boot line). **Never reuse an existing `H.` name** for a
  prop: `H.drop` (the drop-in motion) was silently replaced by a water-drop drawing and every drop-in vanished.
  Ep 7 also replaces `H.card` with a solid label (dark ink on any colour); the old `e3card` text could vanish on light cards.
- **`sh.cam(at, v, d, e)` only knows `io` / `in` / `out`.** A GSAP ease name there throws during seek and freezes every
  frame after that moment, with no console error in `validate`. Snapshot the moments after each camera move.
- Cards under a zoomed camera move: a card at y 860 with the camera at 1.5x on y 520 lands under the subtitles. Keep
  cards in the middle band or out them before the push.
- Sets for an episode go in `_work/build/sets7*.js`, merged into `build/sets.js` by `_work/mksets7.py` (counts shapes,
  loop kinds, light). A wrap-style enrichment pass (`enrich7`) adds texture to sparse sets until all pass 300+/3+.
- **Aired in Ep 7** (don't reuse as new): showroom7, bargain7, devnight7, gallery7, garagestreet7, flipdesk7, consoleHQ7, livingA7, railtown7, fanroom7, coastroad7, interchange7, busstop7, crossing7, duskpark7, artroom7, theatre7, boardwalk7, lawn7, filmlab7, stuntlot7, measure7, framewall7, awards7, diorama7, pressdesk7, frontier7, queue7, pcden7, vault7, garage7, livingB7, consoleTop7 (these live only in ep07_gta6_30fps/_work/build, not the kit).
