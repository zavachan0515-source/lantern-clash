// Lantern Clash — match state machine: menu, round intro, fight, round end,
// match over, pause. Owns the timer, round wins, hit resolution, projectiles
// and the KO / time-up endings. First to 2 rounds wins the match.

import { ROUND_TIME, ROUNDS_TO_WIN, MAX_HEALTH } from './config.js';
import { Fighter, Projectile, boxesOverlap, POSE } from './fighters.js';
import { Effects } from './effects.js';
import { SoundEngine } from './audio.js';

export class Game {
  constructor(p1Def, p2Def) {
    this.p1Def = p1Def;
    this.p2Def = p2Def;
    this.p1 = new Fighter(p1Def, 320, 1);
    this.p2 = new Fighter(p2Def, 640, -1);
    this.effects = new Effects();
    this.sfx = new SoundEngine();
    this.screen = 'menu'; // menu | intro | fight | roundEnd | over | paused
    this.round = 1;
    this.wins = [0, 0];
    this.timer = ROUND_TIME;
    this.projectiles = [];
    this.bannerText = '';
    this.bannerSub = '';
    this.stateTime = 0;
    this.hitStop = 0;
    this.swap = false;
    this.menuButton = null;
    this.rematchButton = null;
    this.frozen = false; // screenshot mode: render one staged frame, no loop
  }

  swapFighters() {
    const d = this.p1Def; this.p1Def = this.p2Def; this.p2Def = d;
    this.p1 = new Fighter(this.p1Def, 320, 1);
    this.p2 = new Fighter(this.p2Def, 640, -1);
    this.swap = !this.swap;
  }

  startMatch() {
    this.round = 1;
    this.wins = [0, 0];
    this.startRound();
  }

  startRound() {
    this.p1.reset(320, 1);
    this.p2.reset(640, -1);
    this.projectiles = [];
    this.timer = ROUND_TIME;
    this.screen = 'intro';
    this.stateTime = 0;
    this.bannerText = `ROUND ${this.round}`;
    this.bannerSub = 'FIGHT!';
    this.sfx.bell();
  }

  endRound(winnerIndex, reason) {
    const loser = winnerIndex === 0 ? this.p2 : this.p1;
    const winner = winnerIndex === 0 ? this.p1 : this.p2;
    this.wins[winnerIndex]++;
    loser.pose = POSE.KO; loser.poseTime = 0; loser.move = null; loser.flash = 0;
    winner.pose = POSE.WIN; winner.poseTime = 0; winner.flash = 0;
    this.projectiles = [];
    this.effects.flashWhite = 0.5;
    this.effects.shake = 10;
    this.sfx.ko();
    this.screen = 'roundEnd';
    this.stateTime = 0;
    this.bannerText = reason === 'time' ? 'TIME UP!' : 'K.O.!';
    this.bannerSub = `${winner.def.name} takes Round ${this.round}`;
    if (this.wins[winnerIndex] >= ROUNDS_TO_WIN) {
      this.bannerSub = `${winner.def.name} wins the match!`;
    }
  }

  nextAfterRound() {
    if (this.wins[0] >= ROUNDS_TO_WIN || this.wins[1] >= ROUNDS_TO_WIN) {
      this.screen = 'over';
      this.stateTime = 0;
      this.sfx.roundWin();
    } else {
      this.round++;
      this.startRound();
    }
  }

  resolveMelee(attacker, defender) {
    const box = attacker.attackBox();
    if (!box || !attacker.move || attacker.move.hasHit) return;
    if (boxesOverlap(box, defender.hurtBox())) {
      attacker.move.hasHit = true;
      const move = attacker.move.def;
      const result = defender.takeHit(move.damage, move.push, attacker, this.effects, this.sfx);
      this.hitStop = result.blocked ? 0.05 : 0.09;
      if (result.ko) this.endRound(attacker === this.p1 ? 0 : 1, 'ko');
    }
  }

  resolveProjectiles() {
    for (const p of this.projectiles) {
      const target = p.owner === this.p1 ? this.p2 : this.p1;
      if (!p.dead && boxesOverlap(p.box(), target.hurtBox())) {
        p.dead = true;
        const result = target.takeHit(p.def.special.damage, 160, p.owner, this.effects, this.sfx);
        this.hitStop = result.blocked ? 0.05 : 0.1;
        if (result.ko) this.endRound(p.owner === this.p1 ? 0 : 1, 'ko');
      }
    }
    this.projectiles = this.projectiles.filter((p) => !p.dead);
  }

  update(dt, intent1, intent2) {
    this.stateTime += dt;
    this.effects.update(dt);
    if (this.hitStop > 0) { this.hitStop -= dt; return; }
    if (this.screen === 'menu' || this.screen === 'over' || this.screen === 'paused') {
      if (this.screen === 'over') return; // keep the winner / KO poses frozen
      // Idle animation only; fighters stand on the stage behind the overlay.
      this.p1.update(dt, { move: 0, jump: false, block: false, punch: false, kick: false, special: false }, null);
      this.p2.update(dt, { move: 0, jump: false, block: false, punch: false, kick: false, special: false }, null);
      return;
    }
    if (this.screen === 'intro') {
      if (this.stateTime > 1.1) { this.screen = 'fight'; this.stateTime = 0; }
      return;
    }
    if (this.screen === 'roundEnd') {
      if (this.stateTime > 2.2) this.nextAfterRound();
      return;
    }
    // Fight.
    this.timer -= dt;
    if (this.timer <= 0) {
      this.timer = 0;
      if (this.p1.health === this.p2.health) {
        // Draw on equal health: the fighter with more meter takes it.
        this.endRound(this.p1.meter >= this.p2.meter ? 0 : 1, 'time');
      } else {
        this.endRound(this.p1.health > this.p2.health ? 0 : 1, 'time');
      }
      return;
    }
    // Face each other.
    this.p1.facing = this.p1.x <= this.p2.x ? 1 : -1;
    this.p2.facing = this.p2.x <= this.p1.x ? 1 : -1;
    // Special projectiles fire at the end of the special's startup.
    for (const f of [this.p1, this.p2]) {
      if (f.move && f.move.kind === 'special' && !f.move.fired && f.move.t >= 0.22) {
        f.move.fired = true;
        this.projectiles.push(new Projectile(f, f.def));
        this.effects.trail(f.x + f.facing * 50, f.y - 72, f.def.accent);
      }
    }
    this.p1.update(dt, intent1, this.sfx);
    this.p2.update(dt, intent2, this.sfx);
    // Keep fighters from passing through each other.
    const minGap = 52;
    if (Math.abs(this.p1.x - this.p2.x) < minGap && Math.abs(this.p1.y - this.p2.y) < 120) {
      const mid = (this.p1.x + this.p2.x) / 2;
      const dir = this.p1.x <= this.p2.x ? -1 : 1;
      this.p1.x = Math.max(60, mid + dir * minGap / 2);
      this.p2.x = Math.min(900, mid - dir * minGap / 2);
    }
    this.resolveMelee(this.p1, this.p2);
    this.resolveMelee(this.p2, this.p1);
    for (const p of this.projectiles) p.update(dt);
    this.resolveProjectiles();
    void MAX_HEALTH;
  }
}
