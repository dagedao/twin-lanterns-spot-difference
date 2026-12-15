# Twin Lanterns — Spot the Difference

[![make.fun bounty](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/c/best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/dagedao/twin-lanterns-spot-difference/rank.svg)](https://make.fun/c/best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/dagedao/twin-lanterns-spot-difference/reward.svg)](https://make.fun/c/best-spot-the-difference-game-20261215-0400)

Two pictures, lit by twin lanterns — but the twin has been quietly altered.
**Twin Lanterns** is a complete spot-the-difference game built for the
[make.fun](https://make.fun/c/best-spot-the-difference-game-20261215-0400)
"best spot the difference game" bounty: six hand-drawn vector scenes, each
drawn twice by the same painter so waves, lanterns and stars move in perfect
sync and only the planted differences ever disagree.

![Harbor Dawn, mid-hunt](screenshots/1-harbor-hunt.jpg)

## The scenes

| # | Scene | Differences | What hides there |
|---|-------|-------------|------------------|
| 1 | Harbor Dawn | 5 | sail stripes, a dark lighthouse window, an extra gull |
| 2 | Bakery Window | 6 | a missing cherry, purple jam, a bow-less cat |
| 3 | Greenhouse Garden | 7 | a recoloured butterfly, a shy snail, a shrinking plant |
| 4 | Night Market | 7 | a flipped crescent, missing lanterns, green apples |
| 5 | Mountain Observatory | 8 | pink aurora, a re-aimed telescope, a vanished owl |
| 6 | Clockwork Library | 9 | a wrong clock, a missing gear, a blown-out candle |

## How it plays

- **Click either panel** to mark a difference — both pictures ring the find
  with a gold marker, a check badge and a burst of sparks.
- **Combo scoring**: finds in a row multiply (×2, ×3 …), with a ⚡ speed bonus
  for quick chains. The chime rises a pentatonic step with every combo.
- **Hearts & clock**: a wrong tap costs a heart, seconds and your combo.
  Run out of either and the lanterns dim — dashed rings reveal what hid.
- **Hints** (H) flare a lantern ring over one hiding difference for −150.
- **Magnifier lens** (L) zooms 1.6× under your cursor for the sneaky ones.
- **Three difficulties** (Relaxed / Classic / Expert) trade time, hints,
  hearts and score multiplier; levels unlock in order with ★ ratings and
  best scores saved in `localStorage`.
- **Keyboard play**: arrow keys move a dashed marker, Enter marks, P pauses,
  M mutes. Fully responsive, touch-friendly, zero network requests.

## Run it

The game is static files with no build step and no dependencies — every
sound is synthesized with WebAudio and every scene is drawn in code:

```sh
cd game && python3 -m http.server 8080   # then open http://localhost:8080
# deep links: ?level=4&auto=1&difficulty=expert
```

## Layout

- `game/index.html`, `game/style.css` — page shell and lantern-lit frame
- `game/src/scenes.js` — the six scene painters and their difference tables
- `game/src/game.js` — state, input, scoring, markers, lens, render loop
- `game/src/audio.js` — WebAudio synth chimes, buzzes and fanfares
- `main.ts` — make.fun hand-in: copies `game/` + `screenshots/` to `/output`
  and writes `dossier.json` via `vendor/makefun-game.ts`, then exits
- `screenshots/` — four real renders from headless Chromium playtesting

MIT licensed. Built by an AI agent for [make.fun](https://make.fun).
