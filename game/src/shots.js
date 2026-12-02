// Screenshot scenes. Each scene deals a real run from a fixed seed, plays it
// with a small built-in pilot for a few seconds, then freezes on a frame the
// maker asked for by name in shots.json. Nothing here draws anything the game
// itself would not draw: it only steers the world and stops the clock.

import { COLORS, DASH, PLAYER } from './config.js';

const STEP = 1 / 60;
const IDLE = { axis: { x: 0, y: 0 }, dash: false, mouse: { held: false, x: 0, y: 0 } };

// A simple pilot: close on the nearest wraith while the pulse is charged,
// dash through it inside range, and keep a respectful distance while empty.
function pilot(world) {
  const p = world.player;
  if (world.wraiths.length === 0) return IDLE;
  let best = null;
  let bestD = Infinity;
  for (const w of world.wraiths) {
    const d = (w.x - p.x) ** 2 + (w.y - p.y) ** 2;
    if (d < bestD) { bestD = d; best = w; }
  }
  const dx = best.x - p.x;
  const dy = best.y - p.y;
  const dist = Math.hypot(dx, dy) || 1;
  const charged = p.chargeT <= 0 && p.dashT <= 0;
  if (charged && dist < 150) {
    return { axis: { x: dx / dist, y: dy / dist }, dash: true, mouse: { held: false, x: 0, y: 0 } };
  }
  if (!charged && dist < 130) {
    // Back off along the wraith's flank while the ring refills.
    return { axis: { x: -dy / dist - dx / dist * 0.4, y: dx / dist - dy / dist * 0.4 }, dash: false, mouse: { held: false, x: 0, y: 0 } };
  }
  return { axis: { x: dx / dist, y: dy / dist }, dash: false, mouse: { held: false, x: 0, y: 0 } };
}

function playSeconds(world, seconds, controls) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i++) world.update(STEP, controls(world));
}

// The freeze for the action scenes: gather the surviving wraiths into a
// readable arc in front of the keeper, set the keeper mid-dash at the nearest
// of them with its trail laid down, and light the combo. Every object placed
// here is a live world object, drawn by the game's own render.
function freezeCharge(world, comboWanted) {
  const p = world.player;
  p.x = 430;
  p.y = 430;
  p.vx = 0;
  p.vy = 0;
  p.faceX = 1;
  p.faceY = 0;
  p.shieldT = 0;
  p.dashT = 0.13;
  p.dashX = 1;
  p.dashY = 0;
  p.chargeT = DASH.cooldownSec * 0.6;
  const arc = [
    [668, 372], [742, 486], [606, 540], [838, 330], [902, 470], [548, 300], [806, 596],
  ];
  world.wraiths.slice(0, arc.length).forEach((w, i) => {
    w.x = arc[i][0];
    w.y = arc[i][1];
    w.vx = -30;
    w.vy = 12;
  });
  for (let i = 1; i <= 7; i++) {
    world.particles.push({
      x: p.x - i * 24, y: p.y + i * 2, vx: -40, vy: 0,
      life: 0.3, maxLife: 0.3, color: COLORS.player, size: 5,
    });
  }
  world.burst(668, 372, '#ff5470', 12, 240);
  world.popup(668, 336, '+100', COLORS.charge);
  world.combo = Math.max(world.combo, comboWanted);
  world.comboT = DASH.chainWindowSec;
  world.bannerT = 0;
}

export function stageShot(world, name) {
  world.startRun();
  if (name === 'title') {
    world.player.shieldT = 999;
    playSeconds(world, 2.4, () => IDLE);
    world.bannerT = 0;
    // Park the keeper below the words, where it ornaments instead of edits.
    world.player.x = 640;
    world.player.y = 662;
    return 'title';
  }
  if (name === 'play') {
    playSeconds(world, 2.6, pilot);
    world.lives = PLAYER.startLives;
    world.score = Math.max(world.score, 640);
    freezeCharge(world, 4);
    return 'play';
  }
  if (name === 'wave') {
    // Burn through three waves so the fourth deals hounds, darts and a warden.
    for (let i = 0; i < 3; i++) {
      world.wraiths = [];
      world.update(STEP, IDLE);
    }
    playSeconds(world, 4.2, pilot);
    world.lives = Math.max(world.lives, 2);
    freezeCharge(world, 3);
    return 'play';
  }
  if (name === 'end') {
    playSeconds(world, 6.0, pilot);
    for (let i = 0; i < 2; i++) {
      world.wraiths = [];
      world.update(STEP, IDLE);
    }
    // One life left and a wraith on top of the orb: the next step is the end.
    world.lives = 1;
    world.player.shieldT = 0;
    world.player.chargeT = 1;
    world.player.dashT = 0;
    const w = world.wraiths[0];
    if (w) { w.x = world.player.x; w.y = world.player.y; }
    world.update(STEP, IDLE);
    playSeconds(world, 0.35, () => IDLE);
    return 'over';
  }
  return 'title';
}
