// Lantern Clash — shared constants and the two original fighters.
// Rin the Ember Fox (fast, short reach, quick fireball) vs Sora the Tide
// Heron (slower, long reach, heavy wave). Nothing here copies any existing game.

export const VIEW = { width: 960, height: 540 };
export const FLOOR_Y = 452;
export const GRAVITY = 1500;
export const ROUND_TIME = 60;
export const MAX_HEALTH = 100;
export const MAX_METER = 100;
export const SPECIAL_COST = 50;
export const ROUNDS_TO_WIN = 2;

/** Seeded RNG (mulberry32) so screenshot scenes are reproducible. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** One move: startup / active / recovery in seconds, reach in px, damage, push. */
export function makeMove({ startup, active, recovery, reach, damage, push, height }) {
  return { startup, active, recovery, reach, damage, push, height };
}

export const FIGHTERS = {
  rin: {
    id: 'rin',
    name: 'RIN',
    title: 'Ember Fox',
    color: '#ff7a2f',
    dark: '#c94a12',
    light: '#ffc46b',
    accent: '#ffdd55',
    walkSpeed: 265,
    jumpSpeed: 640,
    punch: makeMove({ startup: 0.07, active: 0.06, recovery: 0.13, reach: 56, damage: 6, push: 90, height: 46 }),
    kick: makeMove({ startup: 0.13, active: 0.07, recovery: 0.20, reach: 82, damage: 10, push: 170, height: 52 }),
    specialName: 'Foxfire Bolt',
    special: { speed: 430, damage: 12, width: 34, height: 20 },
  },
  sora: {
    id: 'sora',
    name: 'SORA',
    title: 'Tide Heron',
    color: '#2fb7c9',
    dark: '#14707e',
    light: '#9be8f2',
    accent: '#7ef0c1',
    walkSpeed: 225,
    jumpSpeed: 600,
    punch: makeMove({ startup: 0.09, active: 0.06, recovery: 0.15, reach: 66, damage: 7, push: 100, height: 46 }),
    kick: makeMove({ startup: 0.16, active: 0.08, recovery: 0.24, reach: 96, damage: 11, push: 200, height: 52 }),
    specialName: 'Tide Wave',
    special: { speed: 330, damage: 14, width: 40, height: 26 },
  },
};

export const STAGE = {
  name: 'Lantern Festival Rooftops',
  skyTop: '#1b1035',
  skyMid: '#3d1f5e',
  skyBottom: '#7a2d4d',
  platform: '#4a2c1c',
  platformTop: '#6b4226',
};
