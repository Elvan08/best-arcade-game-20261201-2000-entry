// VOIDPULSE — the simulation. One rule, learned in ten seconds: your orb
// carries a pulse. Dash through a wraith while the pulse is charged and you
// harvest it; touch one while the ring is empty and it takes a life. Chains
// inside one dash build the combo multiplier, near misses pay graze points,
// and every wave deals a thicker, faster field than the one before.

import { COLORS, DASH, GRAZE_RANGE, PLAYER, SCORE, STAGE_H, STAGE_W, WALL, WRAITHS, wavePlan } from './config.js';
import { makeRandom } from './random.js';

// How much a harvest pays, by kind, before the combo multiplier: the kinds
// that hunt you are worth more than the ones that merely drift.
const HARVEST_VALUE = { drift: 1, hound: 1, dart: 2, warden: 3 };

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const dist2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;

export function createWorld(seed, emit) {
  const rng = makeRandom(seed);
  const world = {
    seed,
    emit,
    time: 0,
    score: 0,
    lives: PLAYER.startLives,
    wave: 0,
    combo: 0,
    comboT: 0,
    bestCombo: 0,
    nextExtraAt: SCORE.extraLifeAt,
    bannerT: 0,
    gameOver: false,
    stats: { harvested: 0, grazes: 0, deaths: 0 },
    player: null,
    wraiths: [],
    particles: [],
    texts: [],
  };

  const freshPlayer = () => ({
    x: STAGE_W / 2,
    y: STAGE_H / 2,
    vx: 0,
    vy: 0,
    faceX: 1,
    faceY: 0,
    dashT: 0,
    dashX: 1,
    dashY: 0,
    chargeT: 0,
    shieldT: 0,
    dead: false,
  });
  world.player = freshPlayer();

  world.chargeRatio = () => 1 - clamp(world.player.chargeT / DASH.cooldownSec, 0, 1);
  world.multiplier = () => Math.max(1, world.combo);

  function burst(x, y, color, n, speed, size = 3) {
    for (let i = 0; i < n; i++) {
      const a = rng.range(0, Math.PI * 2);
      const v = rng.range(speed * 0.25, speed);
      world.particles.push({
        x, y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        life: rng.range(0.3, 0.8),
        maxLife: 0.8,
        color,
        size: rng.range(1.5, size + 1.5),
      });
    }
  }
  world.burst = burst;

  function popup(x, y, str, color) {
    world.texts.push({ x, y, str, color, life: 0.9 });
  }
  world.popup = popup;

  function spawnWave(n) {
    const { plan, speedScale } = wavePlan(n);
    const kinds = [];
    for (const [kind, count] of Object.entries(plan)) for (let i = 0; i < count; i++) kinds.push(kind);
    world.wraiths = kinds.map((kind) => {
      const spec = WRAITHS[kind];
      // Deal wraiths around the arena's rim, never on top of the player.
      let x = 0;
      let y = 0;
      for (let tries = 0; tries < 12; tries++) {
        const edge = rng.int(0, 3);
        x = edge === 0 ? WALL + 40 : edge === 1 ? STAGE_W - WALL - 40 : rng.range(WALL + 60, STAGE_W - WALL - 60);
        y = edge === 2 ? WALL + 40 : edge === 3 ? STAGE_H - WALL - 40 : rng.range(WALL + 60, STAGE_H - WALL - 60);
        if (dist2({ x, y }, world.player) > 280 ** 2) break;
      }
      // Deal them moving at the arena's heart, give or take a spread, so a
      // wave arrives as a threat instead of drifting in from the rim all day.
      const inward = Math.atan2(STAGE_H / 2 - y, STAGE_W / 2 - x) + rng.range(-0.7, 0.7);
      return {
        kind, x, y,
        vx: Math.cos(inward) * spec.speed * speedScale,
        vy: Math.sin(inward) * spec.speed * speedScale,
        hp: spec.hp,
        speedScale,
        phase: rng.range(0, Math.PI * 2),
        mode: 'roam',
        modeT: rng.range(0.8, 2.2),
        lungeX: 0,
        lungeY: 0,
        grazeT: 0,
        wobble: rng.range(0.6, 1.4),
      };
    });
    world.bannerT = 1.7;
    emit('wave');
  }

  world.startRun = () => {
    world.score = 0;
    world.lives = PLAYER.startLives;
    world.wave = 1;
    world.combo = 0;
    world.comboT = 0;
    world.bestCombo = 0;
    world.nextExtraAt = SCORE.extraLifeAt;
    world.gameOver = false;
    world.stats = { harvested: 0, grazes: 0, deaths: 0 };
    world.player = freshPlayer();
    world.particles = [];
    world.texts = [];
    spawnWave(1);
  };

  function startDash(dirX, dirY) {
    const p = world.player;
    p.dashT = DASH.durationSec;
    p.dashX = dirX;
    p.dashY = dirY;
    p.chargeT = DASH.cooldownSec;
    emit('dash');
  }

  function harvest(w) {
    const p = world.player;
    w.hp -= 1;
    if (w.hp > 0) {
      // A warden cracks but holds: knock it back and take the chain anyway.
      w.x += p.dashX * 34;
      w.y += p.dashY * 34;
      burst(w.x, w.y, w.kind === 'warden' ? '#e0aaff' : COLORS.charge, 10, 220);
      emit('crack');
      return;
    }
    world.wraiths.splice(world.wraiths.indexOf(w), 1);
    world.combo = world.comboT > 0 ? world.combo + 1 : 1;
    world.comboT = DASH.chainWindowSec;
    world.bestCombo = Math.max(world.bestCombo, world.combo);
    const gained = SCORE.harvestBase * HARVEST_VALUE[w.kind] * world.multiplier();
    world.score += gained;
    world.stats.harvested += 1;
    burst(w.x, w.y, WRAITHS[w.kind].color, 16, 300);
    popup(w.x, w.y - 14, `+${gained}`, COLORS.charge);
    emit('harvest', world.combo);
    checkExtraLife();
  }

  function checkExtraLife() {
    if (world.score >= world.nextExtraAt) {
      world.nextExtraAt += SCORE.extraLifeAt;
      world.lives += 1;
      popup(world.player.x, world.player.y - 34, 'EXTRA LIFE', COLORS.gold);
      emit('extra');
    }
  }

  function die() {
    const p = world.player;
    world.lives -= 1;
    world.stats.deaths += 1;
    world.combo = 0;
    world.comboT = 0;
    burst(p.x, p.y, COLORS.player, 30, 380, 4);
    burst(p.x, p.y, COLORS.danger, 18, 260);
    emit('death');
    if (world.lives <= 0) {
      world.gameOver = true;
      p.dead = true;
      emit('over');
      return;
    }
    world.player = freshPlayer();
    world.player.shieldT = PLAYER.respawnShieldSec;
  }

  function steerWraith(w, dt) {
    const p = world.player;
    const spec = WRAITHS[w.kind];
    const speed = spec.speed * w.speedScale * (world.bannerT > 0 ? 0.35 : 1);
    w.phase += dt * w.wobble;
    if (w.kind === 'drift' || w.kind === 'warden') {
      // Wanderers: a slow sinus turn, wardens leaning toward the player.
      const turn = Math.sin(w.phase * 1.7) * 0.9 * dt;
      const cos = Math.cos(turn);
      const sin = Math.sin(turn);
      const nx = w.vx * cos - w.vy * sin;
      const ny = w.vx * sin + w.vy * cos;
      w.vx = nx;
      w.vy = ny;
      if (w.kind === 'warden') {
        w.vx += (p.x - w.x) * dt * 0.55;
        w.vy += (p.y - w.y) * dt * 0.55;
      }
      const v = Math.hypot(w.vx, w.vy) || 1;
      w.vx = (w.vx / v) * speed;
      w.vy = (w.vy / v) * speed;
    } else if (w.kind === 'hound') {
      w.vx += (p.x - w.x) * dt * 1.4;
      w.vy += (p.y - w.y) * dt * 1.4;
      const v = Math.hypot(w.vx, w.vy) || 1;
      const cap = speed * (1 + 0.16 * Math.sin(w.phase * 2.3));
      w.vx = (w.vx / v) * cap;
      w.vy = (w.vy / v) * cap;
    } else if (w.kind === 'dart') {
      w.modeT -= dt;
      if (w.mode === 'roam') {
        const v = Math.hypot(w.vx, w.vy) || 1;
        w.vx = (w.vx / v) * speed;
        w.vy = (w.vy / v) * speed;
        if (w.modeT <= 0) { w.mode = 'aim'; w.modeT = 0.55; }
      } else if (w.mode === 'aim') {
        w.vx *= 0.8;
        w.vy *= 0.8;
        if (w.modeT <= 0) {
          const d = Math.hypot(p.x - w.x, p.y - w.y) || 1;
          w.lungeX = ((p.x - w.x) / d) * 470 * w.speedScale;
          w.lungeY = ((p.y - w.y) / d) * 470 * w.speedScale;
          w.mode = 'lunge';
          w.modeT = 0.42;
        }
      } else {
        w.vx = w.lungeX;
        w.vy = w.lungeY;
        if (w.modeT <= 0) { w.mode = 'roam'; w.modeT = rng.range(1.1, 2.1); }
      }
    }
    w.x += w.vx * dt;
    w.y += w.vy * dt;
    // Bounce inside the walls, keeping the full body in the arena.
    const r = spec.radius;
    if (w.x < WALL + r) { w.x = WALL + r; w.vx = Math.abs(w.vx); }
    if (w.x > STAGE_W - WALL - r) { w.x = STAGE_W - WALL - r; w.vx = -Math.abs(w.vx); }
    if (w.y < WALL + r) { w.y = WALL + r; w.vy = Math.abs(w.vy); }
    if (w.y > STAGE_H - WALL - r) { w.y = STAGE_H - WALL - r; w.vy = -Math.abs(w.vy); }
    w.grazeT = Math.max(0, w.grazeT - dt);
  }

  world.update = (dt, controls) => {
    world.time += dt;
    const p = world.player;
    world.bannerT = Math.max(0, world.bannerT - dt);
    world.comboT = Math.max(0, world.comboT - dt);
    if (world.comboT === 0) world.combo = 0;

    if (!world.gameOver) {
      // --- the player ---
      p.chargeT = Math.max(0, p.chargeT - dt);
      p.shieldT = Math.max(0, p.shieldT - dt);
      let ax = controls.axis.x;
      let ay = controls.axis.y;
      if (controls.mouse.held) {
        const dx = controls.mouse.x - p.x;
        const dy = controls.mouse.y - p.y;
        if (Math.hypot(dx, dy) > 12) { ax = dx; ay = dy; }
      }
      const aLen = Math.hypot(ax, ay);
      if (controls.dash && p.dashT <= 0 && p.chargeT <= 0) {
        let dx = ax;
        let dy = ay;
        if (aLen < 0.01) { dx = p.faceX; dy = p.faceY; }
        const d = Math.hypot(dx, dy) || 1;
        startDash(dx / d, dy / d);
      }
      if (p.dashT > 0) {
        p.dashT -= dt;
        p.vx = p.dashX * DASH.speed;
        p.vy = p.dashY * DASH.speed;
        world.particles.push({
          x: p.x, y: p.y, vx: -p.dashX * 40, vy: -p.dashY * 40,
          life: 0.3, maxLife: 0.3, color: COLORS.player, size: 5,
        });
      } else if (aLen > 0.01) {
        p.vx += (ax / aLen) * PLAYER.accel * dt;
        p.vy += (ay / aLen) * PLAYER.accel * dt;
        const v = Math.hypot(p.vx, p.vy);
        if (v > PLAYER.maxSpeed) {
          p.vx = (p.vx / v) * PLAYER.maxSpeed;
          p.vy = (p.vy / v) * PLAYER.maxSpeed;
        }
        p.faceX = ax / aLen;
        p.faceY = ay / aLen;
      } else {
        const damp = Math.exp(-PLAYER.friction * dt);
        p.vx *= damp;
        p.vy *= damp;
      }
      p.x = clamp(p.x + p.vx * dt, WALL + PLAYER.radius, STAGE_W - WALL - PLAYER.radius);
      p.y = clamp(p.y + p.vy * dt, WALL + PLAYER.radius, STAGE_H - WALL - PLAYER.radius);

      // --- the field ---
      for (const w of [...world.wraiths]) steerWraith(w, dt);

      // --- contact: the whole game in one distance check ---
      for (const w of [...world.wraiths]) {
        const rr = PLAYER.radius + WRAITHS[w.kind].radius;
        const d2 = dist2(p, w);
        if (d2 < rr * rr) {
          if (p.dashT > 0) harvest(w);
          else if (p.shieldT > 0) {
            // The respawn shield shoves the wraith off instead of dying to it.
            const d = Math.sqrt(d2) || 1;
            w.x += ((w.x - p.x) / d) * 10;
            w.y += ((w.y - p.y) / d) * 10;
          } else {
            die();
            break;
          }
        } else if (p.dashT <= 0 && p.shieldT <= 0 && w.grazeT <= 0 && d2 < (rr + GRAZE_RANGE) ** 2) {
          w.grazeT = 1.4;
          world.score += SCORE.graze;
          world.stats.grazes += 1;
          popup(p.x, p.y - 26, `GRAZE +${SCORE.graze}`, COLORS.textDim);
          emit('graze');
        }
      }

      if (!world.gameOver && world.wraiths.length === 0) {
        const bonus = SCORE.waveClear * world.wave;
        world.score += bonus;
        popup(STAGE_W / 2, STAGE_H / 2 - 60, `WAVE ${world.wave} CLEAR  +${bonus}`, COLORS.gold);
        checkExtraLife();
        world.wave += 1;
        spawnWave(world.wave);
      }
    }

    // --- dressing: particles and popups always settle, even on game over ---
    for (const pt of world.particles) {
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.92;
      pt.vy *= 0.92;
    }
    world.particles = world.particles.filter((pt) => pt.life > 0);
    for (const t of world.texts) {
      t.life -= dt;
      t.y -= 44 * dt;
    }
    world.texts = world.texts.filter((t) => t.life > 0);
  };

  return world;
}
