// Staged screenshot scenes. Each one mutates the same world state the
// live game uses, with fixed numbers, so a capture is identical on every
// run. `?shot=start|play|action|end` selects the scene.

import { MATCH_SECONDS } from './config.js';
import { resetKickoff } from './world.js';

function place(world, team, role, x, y, face) {
  const p = world.players.find((q) => q.team === team && q.role === role);
  p.x = x;
  p.y = y;
  p.vx = 0;
  p.vy = 0;
  if (face !== undefined) p.face = face;
  return p;
}

export function stageShot(world, name) {
  world.time = 8;
  world.burst = null;
  world.kickFlash = 0;
  if (name === 'start') {
    resetKickoff(world, 'magma');
    world.score.magma = 0;
    world.score.jade = 0;
    world.clock = MATCH_SECONDS;
    world.phase = 'title';
    world.phaseT = 0;
    return;
  }
  if (name === 'play') {
    resetKickoff(world, 'jade');
    world.score.magma = 1;
    world.score.jade = 0;
    world.clock = 83;
    world.phase = 'play';
    world.phaseT = 0;
    // MAGMA forward dribbling into the JADE half, chased by a defender.
    const carrier = place(world, 'magma', 'forward', 830, 320, 0.15);
    world.ball.owner = carrier;
    world.ball.x = carrier.x + 30;
    world.ball.y = carrier.y + 4;
    place(world, 'jade', 'back', 920, 300, Math.PI);
    place(world, 'jade', 'mid', 880, 450, Math.PI);
    place(world, 'magma', 'mid', 700, 470, 0);
    place(world, 'magma', 'back', 560, 240, 0);
    place(world, 'jade', 'forward', 640, 400, Math.PI);
    world.controlled = carrier;
    return;
  }
  if (name === 'action') {
    resetKickoff(world, 'magma');
    world.score.magma = 1;
    world.score.jade = 1;
    world.clock = 41;
    world.phase = 'play';
    world.phaseT = 0;
    // A shot flying at the JADE goal's top corner; the keeper dives
    // across it, a stride too late.
    world.ball.owner = null;
    world.ball.x = 1050;
    world.ball.y = 318;
    world.ball.vx = 560;
    world.ball.vy = -18;
    world.ball.pickupCd = 1;
    world.kickFlash = 0.15;
    world.burst = { x: 1216, y: 318, t: 0.25 };
    const shooter = place(world, 'magma', 'forward', 946, 356, 0.1);
    world.controlled = shooter;
    place(world, 'jade', 'keeper', 1168, 386, Math.PI);
    place(world, 'jade', 'back', 1090, 470, Math.PI);
    place(world, 'magma', 'mid', 860, 470, 0);
    place(world, 'jade', 'mid', 1000, 240, Math.PI);
    place(world, 'magma', 'back', 620, 250, 0);
    return;
  }
  if (name === 'end') {
    resetKickoff(world, 'jade');
    world.score.magma = 3;
    world.score.jade = 2;
    world.clock = 0;
    world.phase = 'fulltime';
    world.phaseT = 0;
    world.ball.owner = null;
    world.ball.x = 640;
    world.ball.y = 360;
    world.ball.vx = 0;
    world.ball.vy = 0;
    place(world, 'magma', 'forward', 700, 330, 0.4);
    place(world, 'magma', 'mid', 560, 470, 0);
    place(world, 'jade', 'forward', 590, 400, Math.PI);
    place(world, 'jade', 'keeper', 1158, 360, Math.PI);
    return;
  }
  // Unknown scene: fall back to the title screen.
  resetKickoff(world, 'magma');
  world.phase = 'title';
}

export const SHOT_NAMES = ['start', 'play', 'action', 'end'];
