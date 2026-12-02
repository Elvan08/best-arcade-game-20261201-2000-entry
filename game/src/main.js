// VOIDPULSE — boot, the loop and the screen state machine. The world does the
// simulating, render.js does the drawing, this file does the wiring: input in,
// sound out, and title -> play -> game over -> straight back in, no menus in
// between, because an arcade game restarts the moment you ask it to.

import { STAGE_H, STAGE_W } from './config.js';
import { attachInput, input } from './input.js';
import { isMuted, sfx, tickMusic, toggleMute, wakeAudio } from './audio.js';
import { createWorld } from './world.js';
import { render } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
canvas.width = STAGE_W;
canvas.height = STAGE_H;

function fitCanvas() {
  const scale = Math.min(window.innerWidth / STAGE_W, window.innerHeight / STAGE_H);
  canvas.style.width = `${Math.floor(STAGE_W * scale)}px`;
  canvas.style.height = `${Math.floor(STAGE_H * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

function toStage(clientX, clientY) {
  const r = canvas.getBoundingClientRect();
  return {
    x: ((clientX - r.left) / r.width) * STAGE_W,
    y: ((clientY - r.top) / r.height) * STAGE_H,
  };
}
attachInput(canvas, toStage);

// Sound effects are the world's events, translated here.
function emit(name, arg) {
  if (name === 'dash') sfx.dash();
  else if (name === 'harvest') sfx.harvest(arg ?? 1);
  else if (name === 'crack') sfx.crack();
  else if (name === 'graze') sfx.graze();
  else if (name === 'death') sfx.death();
  else if (name === 'wave') sfx.wave();
  else if (name === 'extra') sfx.extraLife();
  else if (name === 'over') sfx.over();
}

let best = 0;
try { best = Number(localStorage.getItem('voidpulse-best') ?? 0) || 0; } catch { best = 0; }
function keepBest(score) {
  if (score <= best) return;
  best = score;
  try { localStorage.setItem('voidpulse-best', String(best)); } catch { /* a private window keeps no best */ }
}

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') ?? 20261201);

const world = createWorld(seed, emit);
let screen = 'title';
world.startRun();

if (shotName) {
  // A screenshot scene: stage it, draw it once, and say when it is ready.
  screen = stageShot(world, shotName);
  render(ctx, world, { screen, best, muted: false });
  requestAnimationFrame(() => {
    render(ctx, world, { screen, best, muted: false });
    window.__shotReady = true;
  });
} else {
  let last = performance.now();
  let acc = 0;
  const STEP = 1 / 120;

  const announce = (msg) => { if (status) status.textContent = msg; };

  function frame(now) {
    requestAnimationFrame(frame);
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0.25) dt = 0.25;
    acc += dt;

    if (input.mutePressed()) toggleMute();
    wakeOnGesture();

    if (screen === 'title') {
      // The field drifts behind the title; the keeper cannot die there.
      world.player.shieldT = Math.max(world.player.shieldT, 1);
      while (acc > STEP) { world.update(STEP, idleControls()); acc -= STEP; }
      if (input.confirmPressed()) {
        wakeAudio();
        world.startRun();
        screen = 'play';
        announce('Run started. Dash through wraiths to harvest them.');
      }
    } else if (screen === 'play') {
      if (input.pausePressed()) {
        screen = 'paused';
        announce('Paused.');
      } else {
        while (acc > STEP) { world.update(STEP, liveControls()); acc -= STEP; }
        if (world.gameOver) {
          keepBest(world.score);
          screen = 'over';
          announce(`Game over. Final score ${world.score}. Press Enter to run again.`);
        }
      }
    } else if (screen === 'paused') {
      acc = 0;
      if (input.pausePressed() || input.confirmPressed()) screen = 'play';
    } else if (screen === 'over') {
      while (acc > STEP) { world.update(STEP, idleControls()); acc -= STEP; }
      if (input.confirmPressed()) {
        world.startRun();
        screen = 'play';
        announce('Run started.');
      }
    }

    tickMusic(dt, screen === 'play');
    render(ctx, world, { screen, best, muted: isMuted() });
  }

  function idleControls() {
    return { axis: { x: 0, y: 0 }, dash: false, mouse: { held: false, x: 0, y: 0 } };
  }
  function liveControls() {
    return {
      axis: input.axis(),
      dash: input.dashPressed(),
      mouse: { held: input.mouseHeld(), x: input.mousePos().x, y: input.mousePos().y },
    };
  }

  let woke = false;
  function wakeOnGesture() {
    if (woke) return;
    woke = true;
    wakeAudio();
  }

  requestAnimationFrame(frame);
}
