// Lantern Clash — deterministic screenshot scenes. Each scene plays the real
// game forward from a fresh match with a seeded autopilot, so the frame is
// what real play looks like and the same seed always gives the same frame.
// ?shot=menu | fight | special | ko

import { mulberry32 } from './config.js';
import { POSE } from './fighters.js';

const STEP = 1 / 60;

function emptyIntent() {
  return { move: 0, jump: false, block: false, punch: false, kick: false, special: false };
}

/** Simple autopilot: close the gap, attack in range, block sometimes, jump rarely. */
function autopilot(game, me, foe, rng) {
  const intent = emptyIntent();
  const gap = foe.x - me.x;
  const dist = Math.abs(gap);
  const dir = gap > 0 ? 1 : -1;
  if (me.busy || me.pose === POSE.HIT) return intent;
  if (rng() < 0.06) intent.block = true;
  if (dist > 90) {
    intent.move = dir;
    if (rng() < 0.01) intent.jump = true;
  } else if (dist > 60) {
    intent.move = dir;
    if (rng() < 0.25) intent.kick = true;
  } else if (rng() < 0.4) {
    intent.punch = true;
  } else if (rng() < 0.12 && me.meter >= 50) {
    intent.special = true;
  } else if (rng() < 0.1) {
    intent.kick = true;
  }
  return intent;
}

function simulate(game, seconds, seed, stopWhen) {
  const rng = mulberry32(seed);
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i++) {
    const i1 = autopilot(game, game.p1, game.p2, rng);
    const i2 = autopilot(game, game.p2, game.p1, rng);
    game.update(STEP, i1, i2);
    if (stopWhen && stopWhen(game)) break;
  }
}

/** Stage `name` on a fresh game and return the screen to show. */
export function stageShot(name, game) {
  game.startMatch();
  if (name === 'menu') {
    game.screen = 'menu';
    game.stateTime = 0;
    return;
  }
  // Skip the intro so the fight is live.
  game.screen = 'fight';
  game.stateTime = 0;
  if (name === 'fight') {
    simulate(game, 5.5, 7);
    return;
  }
  if (name === 'special') {
    // Wear both fighters down, then force a special: P1 fires a Foxfire Bolt
    // across the stage while Sora is at low health.
    simulate(game, 4, 11);
    game.p2.health = 22;
    game.p1.meter = 100;
    game.p1.x = 300; game.p2.x = 660;
    game.p1.facing = 1; game.p2.facing = -1;
    // Clear any stun/move left over from the simulated fight, then fire.
    game.p1.move = null; game.p1.hitStun = 0; game.p1.pose = 'idle'; game.p1.poseTime = 0; game.p1.onGround = true;
    game.p1.tryStartMove('special', null);
    for (let i = 0; i < 60; i++) {
      game.update(STEP, emptyIntent(), emptyIntent());
      if (game.projectiles.length > 0) break;
    }
    // Let the bolt fly clear of Rin's hand so it reads as a projectile.
    for (let i = 0; i < 12; i++) game.update(STEP, emptyIntent(), emptyIntent());
    return;
  }
  if (name === 'ko') {
    // Fight until a KO lands, then hold the round-end banner.
    simulate(game, 60, 23, (g) => g.screen === 'roundEnd');
    if (game.screen !== 'roundEnd') {
      game.p2.health = 1;
      game.p1.x = game.p2.x - 60;
      game.p1.facing = 1; game.p2.facing = -1;
      game.p1.tryStartMove('kick', null);
      simulate(game, 2, 29, (g) => g.screen === 'roundEnd');
    }
    game.stateTime = 0.6; // banner fully visible, before the next round starts
    game.effects.flashWhite = 0.08; // let the KO flash fade so the stage reads
    return;
  }
  game.screen = 'menu';
}
