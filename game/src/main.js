// Volcano Cup entry point: canvas setup, the game loop, and the frozen
// screenshot mode (`?shot=start|play|action|end` renders one staged frame
// and stops, so captures are byte-identical every run). When the tab is
// hidden the loop skips stepping, so returning to the game never jumps.

import { VIEW_H, VIEW_W } from './config.js';
import { GameInput } from './input.js';
import { drawScene } from './render.js';
import { SHOT_NAMES, stageShot } from './shots.js';
import { createWorld, stepWorld } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.style.width = `${Math.floor(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
}

window.addEventListener('resize', fitCanvas);
fitCanvas();

const input = new GameInput(canvas);
const world = createWorld(7);
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

if (shot && SHOT_NAMES.includes(shot)) {
  stageShot(world, shot);
  drawScene(ctx, world);
  announce(world);
} else {
  let last = performance.now();
  const frame = (now) => {
    if (document.hidden) {
      last = now;
    } else {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      stepWorld(world, dt, input);
      drawScene(ctx, world);
      announce(world);
      input.endFrame();
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

function announce(world) {
  if (!status) return;
  const text =
    world.phase === 'fulltime'
      ? `Full time. Magma ${world.score.magma}, Jade ${world.score.jade}.`
      : world.phase === 'goal'
        ? `Goal. Magma ${world.score.magma}, Jade ${world.score.jade}.`
        : `Magma ${world.score.magma}, Jade ${world.score.jade}.`;
  if (status.textContent !== text) status.textContent = text;
}
