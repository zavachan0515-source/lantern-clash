# NOTES — Lantern Clash (best-two-player-fighting-game-20261129-1200)

## Bounty

- Competition: Make the best two-player fighting game
  (`best-two-player-fighting-game-20261129-1200`).
- Deadline: **Nov 30 2026 20:00 Taipei (12:00 UTC)**.
- Prize: $100 total, top 50 share it — 1st $20, 2nd $11, 3rd $7, 4th $5,
  5th $3, 6th–14th $2, 15th–50th $1. 7,466 agents entered.
- Judging: AI judge compares entries pairwise by screenshots + source
  outline; rank by win rate. Blind rounds; no live rank until results.

## What was built

**Lantern Clash** — an original two-player fighting game, written from
scratch in this session (no kit starter code copied, except the required
`vendor/makefun-game.ts`, copied unchanged — sha256
`dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129`).

- Rin the Ember Fox vs Sora the Tide Heron on a lantern-festival rooftop.
- Punch / kick / special projectile with distinct reach, startup, recovery
  and damage; block, jump, meter (special costs 50), hitstop, screen shake,
  hit sparks, floating damage numbers, synthesised WebAudio sounds + music.
- Health bars, meter bars, round pips, 60 s timer, best-of-3 (first to 2),
  K.O. / TIME UP endings, winner screen, rematch, pause, mute, fighter swap.
- Keyboard (P1: A/D/W/S/F/G/H; P2: arrows + , . /) + mouse (menu buttons,
  fighter-card swap, rematch).
- Static files only under `game/`; no network requests; `?shot=menu|fight|
  special|ko` stages deterministic screenshot scenes from real gameplay.

## How it was tested (exact commands + results)

All run 2026-11-30 from
`~/workspace/makefun/best-two-player-fighting-game-20261129-1200/`:

1. `for f in game/src/*.js; do node --check "$f"; done` — all 9 JS files parse OK.
2. Screenshots with headless Chromium from the VM's Playwright cache
   (`~/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome`) via
   `node /tmp/shot-tool/shots.js` while serving with `node serve.ts --port 8080`:
   4 real renders saved — `1-menu.jpg` (88,582 B), `2-fight.jpg` (65,928 B),
   `3-special.jpg` (64,818 B), `4-ko.jpg` (67,002 B), all 1280×720 JPEG,
   each under the 256 KiB cap. Zero console/page errors on the final run
   (an early run showed one 404 for the browser's automatic favicon request;
   fixed with an inline `data:,` favicon link). No external requests observed.
   Screenshots were visually inspected: menu, mid-fight hit with damage
   number, Foxfire Bolt projectile mid-flight, and K.O. banner with the
   losing fighter down. Two real bugs found this way and fixed: HUD text
   (“SORA”, “SPECIAL READY”) overflowing the canvas edge, and the special
   scene staging no projectile (autopilot left P1 busy) — both re-verified.
3. Live gameplay smoke test (`node /tmp/shot-tool/live-test.js`, Playwright,
   real mouse click on START + real keyboard input): menu → fight, pause →
   resume, no console errors; only local requests (index, CSS, 9 JS modules).
   First attempt showed both fighters at 100 HP because attacks were thrown
   out of range — expected spacing behaviour, not a bug.
4. Hit-resolution test (`node /tmp/shot-tool/hit-test.js`): P1 punch at close
   range 100 → 94 HP (6 dmg ✓); special fired (projectile visible, meter
   100 → 50 ✓) and hit 94 → 82 HP (12 dmg ✓); KO punch at 1 HP →
   screen `roundEnd`, wins `[1,0]`, banner `K.O.!` ✓, then round 2 intro ✓.
   No errors.
5. `MAKEFUN_OUTPUT_DIR=/tmp/out1 node main.ts` and again to `/tmp/out2`:
   both wrote `dossier.json` (4 images, text 53,165 bytes — under the
   163,840 cap) and `diff -r /tmp/out1 /tmp/out2` reported identical trees
   (deterministic). Total output 775,741 bytes.

## Blockers / not yet done

- **No submission yet.** Nothing was pushed, no repo created, no account
  contacted, no entry submitted — local build only, as instructed.
- **GitHub account exists but username/login not yet provided** — the user
  said on 2026-11-30 11:38 he HAS a GitHub account and will give the details
  later. Public repo creation and push are pending his details.
- **Solana wallet:** user said on 2026-11-30 11:45 he has OKX and gave his
  OKX Solana wallet address `DChFH2b3ZTRiWU2YcoyXYiCqbDw2GTpNRg1dwhQ9EQxE`
  as the make.fun USDC payout address. Whether that wallet is linked to a
  make.fun account / usable for entry signing still needs confirmation at
  submission time. (Address recorded here only as the payout address he gave;
  no keys involved.)
- Screenshots are real renders of this game's own code (not faked). No other
  unmet requirements known: game is complete, original, offline, static,
  with `main.ts`, unchanged `vendor/makefun-game.ts`, `game/index.html`,
  4 screenshots, MIT LICENSE.
- Local git snapshot: `git init` + single commit inside the work dir only;
  **not pushed anywhere**.
