# Lantern Clash — a two-player fighting game

An original 2D fighting game for the make.fun bounty
**“Make the best two-player fighting game”**
(`best-two-player-fighting-game-20261129-1200`).

Two fighters duel on a lantern-festival rooftop at night: **Rin the Ember Fox**
(fast, short reach, quick Foxfire Bolt) vs **Sora the Tide Heron** (slower,
long reach, heavy Tide Wave). First to win 2 rounds takes the lantern.

## How to play

Open `game/index.html` in desktop Chrome (or serve `game/` with any static
server, e.g. `node serve.ts` → http://localhost:8080). No network needed —
every file the game loads lives under `game/`. Sound is synthesised with
WebAudio; there are no audio files.

| | Player 1 — Rin | Player 2 — Sora |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block (hold) | S | ↓ |
| Punch — fast, short reach, 6–7 dmg | F | , (comma) |
| Kick — slower, long reach, 10–11 dmg | G | . (period) |
| Special — projectile, 12–14 dmg, costs 50 meter | H | / (slash) |

Also: **Enter / Space** or click **▶ START FIGHT** to start; click a fighter
card (or press 1 / 2) on the menu to swap sides; **P** pause, **M** mute,
**R** rematch, **Esc** back to menu from the winner screen.

## Features

- Two distinct fighters with different speed, reach, damage and projectiles
  (Foxfire Bolt vs Tide Wave); a match-up you can learn — Rin's speed vs
  Sora's range.
- Moves with real startup / active / recovery frames, hitstun, knockback,
  blocking (chip damage 1), jumping, and a meter that builds when you deal
  or take hits and powers the special.
- Health bars, special-meter bars (with a “SPECIAL READY” callout), round
  pips, 60-second round timer, round intro, K.O. / TIME UP endings, best-of-3
  rounds (first to 2), winner screen and rematch.
- Feel: hitstop on every landed hit, screen shake, hit sparks, floating
  damage numbers, KO white flash, and synthesised hit / block / special /
  bell / KO sounds plus a quiet bass-and-drum loop (M to mute).
- Original art drawn in code (no copied sprites): lantern-lit rooftop stage
  with swaying lanterns, moon and rooftops; fox vs heron silhouettes.
- Deterministic screenshot scenes via `?shot=menu|fight|special|ko`
  (`game/src/shots.js` plays the real game forward with a seeded autopilot).

## How to run

```sh
node serve.ts            # serves game/ on http://localhost:8080
# or open game/index.html directly in Chrome
```

Build the submission bundle locally (no account needed):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to the output directory and writes `dossier.json` with the vendored
`vendor/makefun-game.ts`.

## File layout

```
main.ts                  entry program (copies game/ + screenshots/, writes dossier.json)
serve.ts                 tiny static server for local play-testing
vendor/makefun-game.ts   make.fun library, copied from the kit UNCHANGED
game/
  index.html             page (canvas + controls hint)
  style.css              page styling
  src/
    config.js            constants, fighter definitions, seeded RNG
    audio.js             synthesised WebAudio sound + music loop
    input.js             keyboard + mouse input, per-player intents
    fighters.js          fighter physics, move state machine, projectiles
    effects.js           hit sparks, particles, damage numbers, shake
    render.js            stage, fighters, HUD, menu / pause / winner screens
    game.js              match state machine, rounds, timer, hit resolution
    shots.js             deterministic screenshot scenes (?shot=…)
    main.js              bootstrap, fixed-timestep loop, menu clicks
screenshots/            1-menu.jpg, 2-fight.jpg, 3-special.jpg, 4-ko.jpg
shots.json               screenshot scenes (name + ?shot= query)
LICENSE                  MIT (Copyright (c) 2026 Zhang Jie)
NOTES.md                 build notes, test results, blockers
```

## License

MIT — see `LICENSE`. Copyright (c) 2026 Zhang Jie.
