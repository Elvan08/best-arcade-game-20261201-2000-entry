// VOIDPULSE — tuning table and palette. Every number the game balances on lives here,
// so world.js and render.js read like rules, not arithmetic.

// The arena is a fixed 1280x800 stage; main.js scales the canvas to the window.
export const STAGE_W = 1280;
export const STAGE_H = 800;
export const WALL = 26; // arena border thickness the player and wraiths bounce inside

export const PLAYER = {
  radius: 15,
  accel: 2600, // px per second^2 while a direction is held
  maxSpeed: 335,
  friction: 5.2, // exponential damp per second when no direction is held
  startLives: 3,
  respawnShieldSec: 2.2, // invulnerable glide after a death
};

// The dash is the whole game: crossing a wraith while dashing harvests it,
// touching one any other time costs a life. The charge ring is the contract
// the player reads: full ring = the next touch is a harvest, empty = run.
export const DASH = {
  durationSec: 0.21,
  speed: 1180,
  cooldownSec: 0.85, // time from dash start until the charge ring is full again
  chainWindowSec: 0.9, // harvests inside one dash-and-glide build the combo
};

export const SCORE = {
  harvestBase: 25, // times the live combo multiplier
  graze: 5, // a wraith slipping past inside graze range while you are vulnerable
  waveClear: 150, // times the wave number
  extraLifeAt: 10000,
};

export const GRAZE_RANGE = 46; // px from the player's centre that counts as a near miss

// Wraith kinds. drift: slow wanderer. hound: steers at the player. dart: holds
// still, telegraphs, then lunges in a straight line. warden: two harvests to
// break, and it knows it — it lumbers.
export const WRAITHS = {
  drift: { radius: 17, speed: 62, hp: 1, color: '#ff5470' },
  hound: { radius: 16, speed: 96, hp: 1, color: '#ff9f1c' },
  dart: { radius: 14, speed: 54, hp: 1, color: '#e0aaff' },
  warden: { radius: 27, speed: 40, hp: 2, color: '#c77dff' },
};

// Wave n fields count wraiths and unlocks kinds on a readable ladder:
// drifters first, hounds join at 2, darts at 3, wardens at 4, then the mix
// thickens and everything gets a little faster every wave.
export function wavePlan(n) {
  const total = Math.min(6 + n * 3, 34);
  const plan = { drift: total, hound: 0, dart: 0, warden: 0 };
  if (n >= 2) { plan.hound = Math.min(2 + n, 10); plan.drift -= plan.hound; }
  if (n >= 3) { plan.dart = Math.min(n, 8); plan.drift -= plan.dart; }
  if (n >= 4) { plan.warden = Math.min(n - 3, 5); plan.drift -= plan.warden; }
  plan.drift = Math.max(plan.drift, 3);
  return { plan, speedScale: 1 + (n - 1) * 0.07 };
}

export const COLORS = {
  void: '#070714', // the Hollow Circuit's floor
  grid: '#1b1b3a',
  gridGlow: '#26265c',
  wall: '#2d2a55',
  wallEdge: '#4a3aff',
  player: '#37f4ff',
  playerDim: '#5b7a8c',
  charge: '#ffe74c',
  text: '#f4f1de',
  textDim: '#9d99c9',
  danger: '#ff5470',
  gold: '#ffd60a',
};
