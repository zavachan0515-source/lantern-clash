// Lantern Clash — bootstrap: fixed-timestep loop, menu clicks, pause/mute,
// rematch keys, and the ?shot= scene mode used for screenshots.

import { VIEW, FIGHTERS } from './config.js';
import { Game } from './game.js';
import { Renderer } from './render.js';
import { Input, P1_KEYS, P2_KEYS } from './input.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const game = new Game(FIGHTERS.rin, FIGHTERS.sora);
const renderer = new Renderer(canvas);
const input = new Input();
input.attachCanvas(canvas);
window.__game = game; // handy for play-testing in devtools

const params = new URLSearchParams(location.search);
const shot = params.get('shot');

function pointIn(p, box) {
  return box && p.x >= box.x && p.x <= box.x + box.w && p.y >= box.y && p.y <= box.y + box.h;
}

function handleClick() {
  const m = input.mouse;
  if (!m.clicked) return;
  game.sfx.ensure();
  if (game.screen === 'menu') {
    if (pointIn(m, game.menuButton)) {
      game.sfx.click();
      game.sfx.startMusic();
      game.startMatch();
      return;
    }
    // Click a fighter card to swap sides.
    if (m.y >= 190 && m.y <= 298) {
      if (m.x >= 140 && m.x <= 360) { game.swapFighters(); game.sfx.click(); return; }
      if (m.x >= 600 && m.x <= 820) { game.swapFighters(); game.sfx.click(); return; }
    }
  } else if (game.screen === 'over') {
    if (pointIn(m, game.rematchButton)) { game.sfx.click(); game.startMatch(); }
  } else if (game.screen === 'paused') {
    game.screen = 'fight';
  }
}

function handleKeys() {
  if (input.anyPressed(['KeyM'])) {
    game.sfx.ensure();
    game.sfx.setMuted(!game.sfx.muted);
  }
  if (input.anyPressed(['KeyP', 'Escape'])) {
    if (game.screen === 'fight') game.screen = 'paused';
    else if (game.screen === 'paused') game.screen = 'fight';
    else if (game.screen === 'over') game.screen = 'menu';
  }
  if (input.anyPressed(['KeyR'])) {
    if (game.screen === 'over' || game.screen === 'roundEnd' || game.screen === 'fight') game.startMatch();
  }
  if (input.anyPressed(['Enter', 'Space'])) {
    if (game.screen === 'menu') { game.sfx.ensure(); game.sfx.startMusic(); game.startMatch(); }
    else if (game.screen === 'over') game.startMatch();
  }
  if (input.anyPressed(['Digit1', 'Digit2']) && game.screen === 'menu') {
    game.swapFighters();
    game.sfx.click();
  }
}

const STEP = 1 / 60;
let last = performance.now();
let acc = 0;

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  acc += dt;
  while (acc >= STEP) {
    handleKeys();
    handleClick();
    if (game.screen === 'fight' || game.screen === 'intro' || game.screen === 'roundEnd') {
      game.update(STEP, input.playerIntent(P1_KEYS), input.playerIntent(P2_KEYS));
    } else {
      game.update(STEP, { move: 0, jump: false, block: false, punch: false, kick: false, special: false },
        { move: 0, jump: false, block: false, punch: false, kick: false, special: false });
    }
    input.endFrame();
    acc -= STEP;
  }
  renderer.render(game, dt);
  requestAnimationFrame(frame);
}

if (shot) {
  // Screenshot mode: stage one deterministic frame and stop. No loop, no
  // audio, no randomness after staging — the frame is a real render.
  stageShot(shot, game);
  game.frozen = true;
  renderer.render(game, 0);
  document.title = `Lantern Clash — ${shot}`;
} else {
  requestAnimationFrame(frame);
}
