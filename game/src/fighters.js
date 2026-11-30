// Lantern Clash — one fighter: physics, move state machine, hitboxes.
// A move has startup (vulnerable, no hit yet), active (hitbox out) and
// recovery (punishable). Blocking cuts damage to 1 and blocks pushback.

import { FLOOR_Y, GRAVITY, MAX_HEALTH, MAX_METER, SPECIAL_COST } from './config.js';

export const POSE = {
  IDLE: 'idle', WALK: 'walk', JUMP: 'jump', PUNCH: 'punch', KICK: 'kick',
  SPECIAL: 'special', BLOCK: 'block', HIT: 'hit', KO: 'ko', WIN: 'win',
};

export class Fighter {
  constructor(def, x, facing) {
    this.def = def;
    this.x = x;
    this.y = FLOOR_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing; // 1 = faces right, -1 = faces left
    this.width = 46;
    this.height = 108;
    this.health = MAX_HEALTH;
    this.meter = 0;
    this.pose = POSE.IDLE;
    this.poseTime = 0;
    this.move = null; // active move: { kind, def, t, hasHit }
    this.blocking = false;
    this.onGround = true;
    this.hitStun = 0;
    this.walkPhase = 0;
    this.flash = 0;
  }

  get alive() { return this.health > 0; }
  get busy() { return this.move !== null || this.hitStun > 0; }

  reset(x, facing) {
    this.x = x; this.y = FLOOR_Y; this.vx = 0; this.vy = 0;
    this.facing = facing;
    this.health = MAX_HEALTH; this.meter = 0;
    this.pose = POSE.IDLE; this.poseTime = 0; this.move = null;
    this.blocking = false; this.onGround = true; this.hitStun = 0; this.flash = 0;
  }

  gainMeter(amount) { this.meter = Math.min(MAX_METER, this.meter + amount); }

  tryStartMove(kind, sfx) {
    if (this.busy || !this.onGround) return null;
    if (kind === 'special') {
      if (this.meter < SPECIAL_COST) return 'no-meter';
      this.meter -= SPECIAL_COST;
      this.move = { kind, def: null, t: 0, hasHit: false, fired: false };
      this.pose = POSE.SPECIAL; this.poseTime = 0;
      if (sfx) sfx.special();
      return 'special';
    }
    const def = kind === 'punch' ? this.def.punch : this.def.kick;
    this.move = { kind, def, t: 0, hasHit: false };
    this.pose = kind === 'punch' ? POSE.PUNCH : POSE.KICK; this.poseTime = 0;
    if (sfx) sfx.whiff();
    return kind;
  }

  /** Attack hitbox while the move is in its active window, else null. */
  attackBox() {
    if (!this.move || !this.move.def) return null;
    const { startup, active, reach, height } = this.move.def;
    if (this.move.t < startup || this.move.t >= startup + active) return null;
    const front = this.facing === 1 ? this.x + this.width / 2 : this.x - this.width / 2 - reach;
    return { x: front, y: this.y - this.height - 6 + (this.height - height), w: reach, h: height };
  }

  hurtBox() {
    const crouch = this.blocking ? 14 : 0;
    return { x: this.x - this.width / 2, y: this.y - this.height + crouch, w: this.width, h: this.height - crouch };
  }

  takeHit(damage, push, attacker, effects, sfx) {
    const blocked = this.blocking && this.onGround && this.facing === -attacker.facing;
    const dealt = blocked ? 1 : damage;
    this.health = Math.max(0, this.health - dealt);
    this.flash = 0.12;
    if (blocked) {
      this.gainMeter(4);
      attacker.gainMeter(2);
      if (sfx) sfx.block();
      if (effects) effects.spark(this.x + (this.facing * this.width) / 2, this.y - 70, '#cfe8ff', 6, 'block');
    } else {
      this.hitStun = damage >= 11 ? 0.38 : 0.26;
      this.move = null;
      this.pose = POSE.HIT; this.poseTime = 0;
      this.gainMeter(5);
      attacker.gainMeter(8);
      if (sfx) sfx.kick();
      if (effects) effects.spark(this.x, this.y - 70, attacker.def.accent, 14, 'hit');
      if (effects) effects.damageNumber(this.x, this.y - 130, dealt, attacker.def.color);
    }
    this.vx = attacker.facing * (blocked ? push * 0.4 : push);
    return { blocked, dealt, ko: this.health <= 0 };
  }

  update(dt, intent, sfx) {
    this.poseTime += dt;
    if (this.flash > 0) this.flash -= dt;
    if (this.hitStun > 0) {
      this.hitStun -= dt;
      if (this.hitStun <= 0) { this.pose = POSE.IDLE; this.poseTime = 0; }
    }
    if (this.move) {
      this.move.t += dt;
      const total = this.move.def
        ? this.move.def.startup + this.move.def.active + this.move.def.recovery
        : 0.45;
      if (this.move.t >= total) { this.move = null; this.pose = POSE.IDLE; this.poseTime = 0; }
    }
    if (!this.busy) {
      this.blocking = intent.block && this.onGround;
      if (this.blocking) { this.pose = POSE.BLOCK; }
      else if (intent.jump && this.onGround) {
        this.vy = -this.def.jumpSpeed; this.onGround = false; this.pose = POSE.JUMP; this.poseTime = 0;
        if (sfx) sfx.jump();
      } else if (intent.move !== 0) {
        this.vx = intent.move * this.def.walkSpeed;
        this.pose = POSE.WALK; this.walkPhase += dt * 10;
      } else {
        this.vx = 0;
        if (this.pose !== POSE.IDLE) { this.pose = POSE.IDLE; this.poseTime = 0; }
      }
      if (intent.punch) this.tryStartMove('punch', sfx);
      else if (intent.kick) this.tryStartMove('kick', sfx);
      else if (intent.special) this.tryStartMove('special', sfx);
    } else {
      this.blocking = false;
    }
    // Physics: gravity, floor, arena walls.
    this.vy += GRAVITY * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    if (this.y >= FLOOR_Y) { this.y = FLOOR_Y; this.vy = 0; this.onGround = true; if (this.pose === POSE.JUMP) { this.pose = POSE.IDLE; this.poseTime = 0; } }
    else this.onGround = false;
    this.x = Math.max(60, Math.min(900, this.x));
    if (this.busy || this.blocking) this.vx *= Math.max(0, 1 - dt * 8);
  }
}

/** A fireball / wave projectile fired by a special move. */
export class Projectile {
  constructor(owner, def) {
    this.owner = owner;
    this.def = def;
    this.x = owner.x + owner.facing * 50;
    this.y = owner.y - 72;
    this.vx = owner.facing * def.special.speed;
    this.w = def.special.width;
    this.h = def.special.height;
    this.dead = false;
    this.life = 2.2;
  }

  update(dt) {
    this.x += this.vx * dt;
    this.life -= dt;
    if (this.x < 20 || this.x > 940 || this.life <= 0) this.dead = true;
  }

  box() { return { x: this.x - this.w / 2, y: this.y - this.h / 2, w: this.w, h: this.h }; }
}

export function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}
