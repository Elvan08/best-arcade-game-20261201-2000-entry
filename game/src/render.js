// VOIDPULSE — everything the eye sees. Bold geometric sprites on a deep-void
// grid, one hot colour per wraith kind, and a HUD that reads at a glance in a
// shrunken screenshot: score across the top, lives in the left corner, the
// wave in the right, and the player's charge ring always telling the truth.

import { COLORS, PLAYER, STAGE_H, STAGE_W, WALL, WRAITHS } from './config.js';

const TAU = Math.PI * 2;

function text(ctx, str, x, y, size, color, align = 'center', weight = 800) {
  ctx.font = `${weight} ${size}px "Avenir Next", "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function glowText(ctx, str, x, y, size, color) {
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = 26;
  text(ctx, str, x, y, size, color);
  ctx.restore();
}

function drawArena(ctx, time) {
  ctx.fillStyle = COLORS.void;
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);
  // The circuit grid, breathing very slightly so the void never feels dead.
  ctx.strokeStyle = COLORS.grid;
  ctx.lineWidth = 1;
  const breathe = 0.5 + 0.5 * Math.sin(time * 0.7);
  ctx.globalAlpha = 0.5 + breathe * 0.2;
  ctx.beginPath();
  for (let x = WALL + 40; x < STAGE_W - WALL; x += 40) { ctx.moveTo(x, WALL); ctx.lineTo(x, STAGE_H - WALL); }
  for (let y = WALL + 40; y < STAGE_H - WALL; y += 40) { ctx.moveTo(WALL, y); ctx.lineTo(STAGE_W - WALL, y); }
  ctx.stroke();
  ctx.globalAlpha = 1;
  // Walls: a heavy frame with a neon inner edge.
  ctx.fillStyle = COLORS.wall;
  ctx.fillRect(0, 0, STAGE_W, WALL);
  ctx.fillRect(0, STAGE_H - WALL, STAGE_W, WALL);
  ctx.fillRect(0, 0, WALL, STAGE_H);
  ctx.fillRect(STAGE_W - WALL, 0, WALL, STAGE_H);
  ctx.strokeStyle = COLORS.wallEdge;
  ctx.lineWidth = 2;
  ctx.strokeRect(WALL, WALL, STAGE_W - WALL * 2, STAGE_H - WALL * 2);
}

function drawDrift(ctx, w, time) {
  const spec = WRAITHS[w.kind];
  ctx.save();
  ctx.translate(w.x, w.y);
  ctx.rotate(w.phase * 0.9);
  ctx.fillStyle = spec.color;
  ctx.beginPath();
  const spikes = 8;
  for (let i = 0; i < spikes * 2; i++) {
    const a = (i / (spikes * 2)) * TAU;
    const r = i % 2 === 0 ? spec.radius : spec.radius * 0.55;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#1a0b12';
  ctx.beginPath();
  ctx.arc(0, 0, spec.radius * 0.34, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function drawHound(ctx, w) {
  const spec = WRAITHS[w.kind];
  const a = Math.atan2(w.vy, w.vx);
  ctx.save();
  ctx.translate(w.x, w.y);
  ctx.rotate(a);
  ctx.fillStyle = spec.color;
  ctx.beginPath();
  ctx.moveTo(spec.radius * 1.25, 0);
  ctx.lineTo(-spec.radius * 0.8, spec.radius * 0.85);
  ctx.lineTo(-spec.radius * 0.35, 0);
  ctx.lineTo(-spec.radius * 0.8, -spec.radius * 0.85);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#160d02';
  ctx.beginPath();
  ctx.arc(spec.radius * 0.35, 0, spec.radius * 0.22, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function drawDart(ctx, w, player) {
  const spec = WRAITHS[w.kind];
  const aiming = w.mode === 'aim';
  const a = aiming || w.mode === 'lunge'
    ? Math.atan2(w.lungeY || (player.y - w.y), w.lungeX || (player.x - w.x))
    : Math.atan2(w.vy, w.vx);
  ctx.save();
  ctx.translate(w.x, w.y);
  if (aiming) {
    // The telegraph: a shaking violet needle and a hairline to its target.
    ctx.rotate(Math.atan2(player.y - w.y, player.x - w.x));
    ctx.strokeStyle = 'rgba(224,170,255,0.4)';
    ctx.setLineDash([6, 8]);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.hypot(player.x - w.x, player.y - w.y), 0);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.translate(Math.sin(w.phase * 40) * 1.6, 0);
  } else {
    ctx.rotate(a);
  }
  ctx.fillStyle = aiming ? '#f3c4ff' : spec.color;
  ctx.beginPath();
  ctx.moveTo(spec.radius * 1.5, 0);
  ctx.lineTo(-spec.radius, spec.radius * 0.6);
  ctx.lineTo(-spec.radius * 0.55, 0);
  ctx.lineTo(-spec.radius, -spec.radius * 0.6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawWarden(ctx, w, time) {
  const spec = WRAITHS[w.kind];
  ctx.save();
  ctx.translate(w.x, w.y);
  ctx.rotate(w.phase * 0.35);
  ctx.fillStyle = spec.color;
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    const px = Math.cos(a) * spec.radius;
    const py = Math.sin(a) * spec.radius;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  // The core pulses; once cracked (hp 1) it burns brighter and shows fractures.
  const pulse = 0.6 + 0.4 * Math.sin(time * 5 + w.phase);
  ctx.fillStyle = w.hp === 1 ? '#ffe74c' : '#2a1052';
  ctx.beginPath();
  ctx.arc(0, 0, spec.radius * (0.3 + 0.08 * pulse), 0, TAU);
  ctx.fill();
  if (w.hp === 1) {
    ctx.strokeStyle = '#1c0b33';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-spec.radius * 0.7, -spec.radius * 0.4);
    ctx.lineTo(-spec.radius * 0.1, 0);
    ctx.lineTo(-spec.radius * 0.5, spec.radius * 0.6);
    ctx.moveTo(spec.radius * 0.65, -spec.radius * 0.55);
    ctx.lineTo(spec.radius * 0.15, -spec.radius * 0.05);
    ctx.lineTo(spec.radius * 0.55, spec.radius * 0.5);
    ctx.stroke();
  }
  ctx.restore();
}

function drawWraith(ctx, w, world) {
  if (w.kind === 'drift') drawDrift(ctx, w, world.time);
  else if (w.kind === 'hound') drawHound(ctx, w);
  else if (w.kind === 'dart') drawDart(ctx, w, world.player);
  else drawWarden(ctx, w, world.time);
}

function drawPlayer(ctx, world) {
  const p = world.player;
  if (p.dead) return;
  // Bright while the pulse can kill: fully charged, or inside the dash the
  // charge bought. Slate only while the ring is refilling and you must run.
  const charged = p.chargeT <= 0 || p.dashT > 0;
  const blink = p.shieldT > 0 && Math.sin(world.time * 16) > -0.2;
  ctx.save();
  ctx.translate(p.x, p.y);
  if (p.shieldT > 0 && blink) {
    ctx.strokeStyle = 'rgba(55,244,255,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, PLAYER.radius + 10, 0, TAU);
    ctx.stroke();
  }
  // The charge ring: gold filling back up is the game's whole contract.
  ctx.strokeStyle = 'rgba(244,241,222,0.18)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, PLAYER.radius + 5, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = COLORS.charge;
  ctx.beginPath();
  ctx.arc(0, 0, PLAYER.radius + 5, -Math.PI / 2, -Math.PI / 2 + TAU * world.chargeRatio());
  ctx.stroke();
  // The orb itself: bright cyan at full pulse, slate while it recharges.
  const grad = ctx.createRadialGradient(-4, -4, 2, 0, 0, PLAYER.radius);
  grad.addColorStop(0, '#e8fdff');
  grad.addColorStop(0.45, charged ? COLORS.player : COLORS.playerDim);
  grad.addColorStop(1, charged ? '#0e7d99' : '#2c4250');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, PLAYER.radius, 0, TAU);
  ctx.fill();
  // A facing tick so a still orb still shows its dash direction.
  ctx.fillStyle = charged ? '#06303a' : '#10151c';
  ctx.beginPath();
  ctx.arc(p.faceX * 6, p.faceY * 6, 3.4, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function drawHud(ctx, world, best) {
  // Score across the top, lives counted in the left corner, wave at the right.
  text(ctx, 'SCORE', 70, 44, 13, COLORS.textDim, 'left', 700);
  text(ctx, String(world.score).padStart(6, '0'), 70, 70, 30, COLORS.text, 'left');
  for (let i = 0; i < Math.min(world.lives, 8); i++) {
    ctx.fillStyle = COLORS.player;
    ctx.beginPath();
    ctx.arc(84 + i * 26, 102, 7, 0, TAU);
    ctx.fill();
  }
  text(ctx, `WAVE ${world.wave}`, STAGE_W - 70, 52, 30, COLORS.text, 'right');
  text(ctx, `BEST ${Math.max(best, world.score)}`, STAGE_W - 70, 84, 14, COLORS.textDim, 'right', 700);
  if (world.combo > 1) {
    glowText(ctx, `COMBO x${world.multiplier()}`, STAGE_W / 2, 58, 26, COLORS.charge);
  }
}

const WAVE_FLAVOR = {
  1: 'THE STATIC STIRS',
  2: 'THE HOUNDS SMELL YOU',
  3: 'DARTS TAKE AIM',
  4: 'A WARDEN STIRS',
};

function drawBanner(ctx, world) {
  if (world.bannerT <= 0 || world.gameOver) return;
  const a = Math.min(1, world.bannerT / 0.5);
  ctx.save();
  ctx.globalAlpha = a;
  glowText(ctx, `WAVE ${world.wave}`, STAGE_W / 2, STAGE_H / 2 - 90, 64, COLORS.text);
  text(ctx, WAVE_FLAVOR[world.wave] ?? 'THE STATIC THICKENS', STAGE_W / 2, STAGE_H / 2 - 38, 20, COLORS.charge);
  ctx.restore();
}

function drawTitle(ctx, world, best) {
  ctx.fillStyle = 'rgba(7,7,20,0.45)';
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);
  glowText(ctx, 'VOIDPULSE', STAGE_W / 2, 218, 96, COLORS.player);
  text(ctx, 'HARVEST THE STATIC  ·  MIND YOUR PULSE', STAGE_W / 2, 282, 21, COLORS.charge);
  text(ctx, 'The Hollow Circuit is drowning in wraiths. You are its last Pulsekeeper.', STAGE_W / 2, 348, 20, COLORS.text);
  text(ctx, 'DASH through a wraith to harvest it. Touch one with an empty ring and it takes a life.', STAGE_W / 2, 382, 20, COLORS.text);
  text(ctx, 'Chain harvests inside one dash to raise the combo. Graze the hungry ones for bonus points.', STAGE_W / 2, 416, 20, COLORS.textDim);
  glowText(ctx, 'PRESS ENTER OR CLICK TO START', STAGE_W / 2, 492, 26, COLORS.text);
  text(ctx, 'MOVE  WASD / ARROWS / HOLD MOUSE      DASH  SPACE / SHIFT / CLICK      PAUSE  P      SOUND  M', STAGE_W / 2, 548, 16, COLORS.textDim, 'center', 700);
  if (best > 0) text(ctx, `BEST ${best}`, STAGE_W / 2, 596, 18, COLORS.gold);
}

function drawOver(ctx, world, best) {
  ctx.fillStyle = 'rgba(7,7,20,0.62)';
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);
  glowText(ctx, 'SIGNAL LOST', STAGE_W / 2, 190, 72, COLORS.danger);
  text(ctx, 'FINAL SCORE', STAGE_W / 2, 268, 17, COLORS.textDim, 'center', 700);
  glowText(ctx, String(world.score).padStart(6, '0'), STAGE_W / 2, 312, 54, COLORS.text);
  const rows = [
    ['WAVES SURVIVED', String(world.wave)],
    ['WRAITHS HARVESTED', String(world.stats.harvested)],
    ['BEST COMBO', `x${Math.max(1, world.bestCombo)}`],
    ['GRAZES', String(world.stats.grazes)],
    ['BEST SCORE', String(Math.max(best, world.score))],
  ];
  rows.forEach(([label, value], i) => {
    const y = 386 + i * 36;
    text(ctx, label, STAGE_W / 2 - 30, y, 18, COLORS.textDim, 'right', 700);
    text(ctx, value, STAGE_W / 2 + 30, y, 18, COLORS.text, 'left');
  });
  glowText(ctx, 'PRESS ENTER — RUN IT AGAIN', STAGE_W / 2, 610, 24, COLORS.charge);
}

export function render(ctx, world, ui) {
  drawArena(ctx, world.time);
  for (const w of world.wraiths) drawWraith(ctx, w, world);
  for (const pt of world.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;
  drawPlayer(ctx, world);
  for (const t of world.texts) {
    ctx.globalAlpha = Math.min(1, t.life / 0.4);
    text(ctx, t.str, t.x, t.y, 17, t.color);
  }
  ctx.globalAlpha = 1;
  drawHud(ctx, world, ui.best);
  drawBanner(ctx, world);
  if (ui.screen === 'title') drawTitle(ctx, world, ui.best);
  if (ui.screen === 'over') drawOver(ctx, world, ui.best);
  if (ui.screen === 'paused') {
    ctx.fillStyle = 'rgba(7,7,20,0.55)';
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);
    glowText(ctx, 'PAUSED', STAGE_W / 2, STAGE_H / 2, 56, COLORS.text);
  }
  if (ui.muted) text(ctx, 'MUTED', STAGE_W / 2, STAGE_H - 44, 14, COLORS.textDim, 'center', 700);
}
