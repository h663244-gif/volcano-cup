// Volcano Cup simulation: players, ball, goals, clock and AI.
// The world is plain data; rendering lives in render.js and the staged
// screenshot scenes in shots.js only mutate this same state.
// AI ball carriers dribble toward the opposing goal and shoot from range,
// aiming at the corners; keepers react late, only to balls flying at them.

import {
  AI_SPEED,
  BALL_FRICTION,
  BALL_R,
  FORMATIONS,
  GOAL_DEPTH,
  HUMAN_SPEED,
  KEEPER_REACT,
  KEEPER_SPEED,
  MATCH_SECONDS,
  PASS_POWER,
  PITCH,
  PLAYER_R,
  SHOT_POWER,
  TACKLE_RANGE,
  TEAMS,
  VIEW_H,
  goalLineX,
  goalMouthBottom,
  goalMouthTop,
} from './config.js';
import { chance, makeRng, range } from './rng.js';

export function createWorld(seed) {
  const rng = makeRng(seed);
  const world = {
    seed,
    rng,
    time: 0,
    clock: MATCH_SECONDS,
    phase: 'title',
    phaseT: 0,
    score: { magma: 0, jade: 0 },
    players: [],
    ball: { x: 640, y: 360, vx: 0, vy: 0, owner: null, pickupCd: 0 },
    tackleCd: 0,
    kickFlash: 0,
    burst: null,
    lastGoal: null,
    controlled: null,
    cracks: makeLavaCracks(rng),
    embers: makeEmbers(rng),
  };
  resetKickoff(world, 'magma');
  world.ball.owner = world.players.find((p) => p.team === 'magma' && p.role === 'forward');
  return world;
}

// Glowing cracks across the black sand, fixed per seed.
function makeLavaCracks(rng) {
  const cracks = [];
  for (let i = 0; i < 9; i++) {
    const points = [];
    let x = range(rng, PITCH.x + 60, PITCH.x + PITCH.w - 60);
    let y = range(rng, PITCH.y + 30, PITCH.y + PITCH.h - 30);
    const segs = 4 + Math.floor(rng() * 3);
    for (let s = 0; s < segs; s++) {
      points.push({ x, y });
      x += range(rng, -70, 90);
      y += range(rng, -46, 46);
    }
    cracks.push(points);
  }
  return cracks;
}

// Drifting ember particles, animated purely from world.time so a frozen
// frame is identical every time it is rendered.
function makeEmbers(rng) {
  const embers = [];
  for (let i = 0; i < 80; i++) {
    embers.push({
      x: range(rng, 0, 1280),
      y0: range(rng, 0, VIEW_H),
      r: range(rng, 1, 3.2),
      speed: range(rng, 12, 42),
      sway: range(rng, 0, Math.PI * 2),
    });
  }
  return embers;
}

function makePlayer(team, role, x, y) {
  return {
    team,
    role,
    x,
    y,
    hx: x,
    hy: y,
    vx: 0,
    vy: 0,
    face: team === 'magma' ? 0 : Math.PI,
    holdT: 0,
  };
}

export function resetKickoff(world, kickingTeam) {
  world.players = [];
  for (const teamKey of ['magma', 'jade']) {
    for (const spot of FORMATIONS[teamKey]) {
      world.players.push(makePlayer(teamKey, spot.role, spot.x, spot.y));
    }
  }
  const kicker = world.players.find((p) => p.team === kickingTeam && p.role === 'forward');
  world.ball.x = 640;
  world.ball.y = 360;
  world.ball.vx = 0;
  world.ball.vy = 0;
  world.ball.owner = kicker;
  world.ball.pickupCd = 0;
  world.tackleCd = 0.5;
  world.burst = null;
  world.controlled = world.players.find((p) => p.team === 'magma' && p.role === 'forward');
}

export function fullReset(world) {
  world.score.magma = 0;
  world.score.jade = 0;
  world.clock = MATCH_SECONDS;
  world.lastGoal = null;
  resetKickoff(world, 'magma');
  world.phase = 'play';
  world.phaseT = 0;
}

function dist(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function clampToPitch(p, margin) {
  p.x = Math.max(PITCH.x + margin, Math.min(PITCH.x + PITCH.w - margin, p.x));
  p.y = Math.max(PITCH.y + margin, Math.min(PITCH.y + PITCH.h - margin, p.y));
}

function steer(player, tx, ty, speed, dt, fullSpeed) {
  const dx = tx - player.x;
  const dy = ty - player.y;
  const d = Math.hypot(dx, dy);
  let want = speed;
  if (!fullSpeed && d < 36) want = speed * (d / 36);
  const txv = d > 1 ? (dx / d) * want : 0;
  const tyv = d > 1 ? (dy / d) * want : 0;
  const k = 1 - Math.exp(-8 * dt);
  player.vx += (txv - player.vx) * k;
  player.vy += (tyv - player.vy) * k;
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  if (Math.hypot(player.vx, player.vy) > 12) {
    player.face = Math.atan2(player.vy, player.vx);
  }
}

function updateAI(world, dt) {
  const ball = world.ball;
  const owner = ball.owner;
  for (const p of world.players) {
    if (p === world.controlled) continue;
    if (p.role === 'keeper') {
      updateKeeper(world, p, dt);
      continue;
    }
    // The ball carrier drives at the opposing goal and shoots from range.
    if (owner === p) {
      const goalX = goalLineX(p.team);
      const goalY = VIEW_H / 2;
      const dGoal = Math.hypot(goalX - p.x, goalY - p.y);
      const pressed = world.players.some(
        (q) => q.team !== p.team && q.role !== 'keeper' && dist(q, p) < 52,
      );
      steer(p, goalX, goalY * 0.85 + p.y * 0.15, AI_SPEED * 1.06, dt);
      clampToPitch(p, PLAYER_R);
      if (dGoal < 450 && chance(world.rng, 2.4, dt)) {
        shootBall(world, p, goalX + range(world.rng, -30, 30), goalY + range(world.rng, -75, 75), SHOT_POWER * 0.92);
      } else if (pressed && chance(world.rng, 2.2, dt)) {
        const mate = bestPassTarget(world, p);
        if (mate) shootBall(world, p, mate.x, mate.y, PASS_POWER);
      }
      continue;
    }
    const myTeamHasBall = owner && owner.team === p.team;
    const ballLoose = !owner;
    // The two closest outfielders press whenever the other team has the
    // ball or it is loose; the rest hold shape.
    const chasers = world.players
      .filter((q) => q.team === p.team && q.role !== 'keeper')
      .sort((a, b) => dist(a, ball) - dist(b, ball))
      .slice(0, 2);
    const pressing = chasers.includes(p) && !myTeamHasBall;
    let tx = p.hx + (ball.x - 640) * 0.22;
    let ty = p.hy + (ball.y - 360) * 0.22;
    let speed = AI_SPEED;
    if (myTeamHasBall) {
      // Spread out ahead of the carrier, one runner making a forward run.
      tx = p.hx + (ball.x - 640) * 0.35 + (p.role === 'forward' ? 90 * TEAMS[p.team].attacks : 0);
      ty = p.hy + (ball.y - 360) * 0.3;
    } else if (pressing) {
      // Press the carrier himself, not the ball's offset dribble spot.
      tx = owner ? owner.x : ball.x;
      ty = owner ? owner.y : ball.y;
      speed = AI_SPEED * 1.08;
    }
    steer(p, tx, ty, speed, dt, pressing);
    clampToPitch(p, PLAYER_R);
  }
}

function updateKeeper(world, keeper, dt) {
  const ball = world.ball;
  const ownGoalX = keeper.team === 'magma' ? PITCH.x : PITCH.x + PITCH.w;
  const inset = keeper.team === 'magma' ? 26 : -26;
  const flyingAtGoal =
    !ball.owner &&
    Math.hypot(ball.vx, ball.vy) > 120 &&
    ((keeper.team === 'magma' && ball.vx < 0) || (keeper.team === 'jade' && ball.vx > 0));
  let tx = ownGoalX + inset;
  let ty = Math.max(goalMouthTop() + 24, Math.min(goalMouthBottom() - 24, ball.y));
  let speed = KEEPER_SPEED;
  if (flyingAtGoal && Math.abs(ball.x - ownGoalX) < KEEPER_REACT) {
    tx = ball.x;
    ty = ball.y;
    speed = KEEPER_SPEED * 1.3;
  }
  steer(keeper, tx, ty, speed, dt, flyingAtGoal && Math.abs(ball.x - ownGoalX) < KEEPER_REACT);
  keeper.x = Math.max(PITCH.x - 6, Math.min(PITCH.x + PITCH.w + 6, keeper.x));
  keeper.y = Math.max(goalMouthTop() - 40, Math.min(goalMouthBottom() + 40, keeper.y));
  // A keeper who gathers the ball punts it upfield after a short hold.
  if (ball.owner === keeper) {
    keeper.holdT += dt;
    if (keeper.holdT > 0.7) {
      keeper.holdT = 0;
      const dir = TEAMS[keeper.team].attacks;
      shootBall(world, keeper, 640 + dir * 260, 360 + range(world.rng, -120, 120), PASS_POWER * 1.25);
    }
  } else {
    keeper.holdT = 0;
  }
}

function bestPassTarget(world, player) {
  let best = null;
  let bestScore = -Infinity;
  for (const mate of world.players) {
    if (mate.team !== player.team || mate === player) continue;
    const dx = mate.x - player.x;
    const dy = mate.y - player.y;
    const d = Math.hypot(dx, dy);
    if (d < 40 || d > 560) continue;
    // Prefer mates ahead of the carrier, in the attacking direction.
    const ahead = (dx * TEAMS[player.team].attacks) / d;
    const openness = nearestOpponentDist(world, mate);
    const score = ahead * 2 + openness * 0.004 - d * 0.001;
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  return best;
}

function nearestOpponentDist(world, player) {
  let best = Infinity;
  for (const q of world.players) {
    if (q.team === player.team) continue;
    best = Math.min(best, dist(q, player));
  }
  return best;
}

function shootBall(world, player, tx, ty, power) {
  const ball = world.ball;
  const dx = tx - player.x;
  const dy = ty - player.y;
  const d = Math.hypot(dx, dy) || 1;
  ball.owner = null;
  ball.x = player.x + (dx / d) * (PLAYER_R + BALL_R + 3);
  ball.y = player.y + (dy / d) * (PLAYER_R + BALL_R + 3);
  ball.vx = (dx / d) * power;
  ball.vy = (dy / d) * power;
  ball.pickupCd = 0.3;
  world.kickFlash = 0.15;
}

function updateHuman(world, dt, input) {
  const ball = world.ball;
  const controlled = world.controlled;
  if (!controlled) return;
  const mv = input.moveVector();
  const k = 1 - Math.exp(-10 * dt);
  controlled.vx += (mv.x * HUMAN_SPEED - controlled.vx) * k;
  controlled.vy += (mv.y * HUMAN_SPEED - controlled.vy) * k;
  controlled.x += controlled.vx * dt;
  controlled.y += controlled.vy * dt;
  if (Math.hypot(mv.x, mv.y) > 0) {
    controlled.face = Math.atan2(mv.y, mv.x);
  } else {
    controlled.face = Math.atan2(input.mouse.y - controlled.y, input.mouse.x - controlled.x);
  }
  clampToPitch(controlled, PLAYER_R);
  if (ball.owner === controlled) {
    if (input.shootRequested()) {
      shootBall(world, controlled, input.mouse.x, input.mouse.y, SHOT_POWER);
    } else if (input.passRequested()) {
      const mate = bestPassTarget(world, controlled);
      if (mate) shootBall(world, controlled, mate.x, mate.y, PASS_POWER);
      else shootBall(world, controlled, controlled.x + Math.cos(controlled.face) * 100, controlled.y + Math.sin(controlled.face) * 100, PASS_POWER * 0.6);
    }
  }
}

function updateControlledSelection(world) {
  const ball = world.ball;
  const candidates = world.players.filter((p) => p.team === 'magma' && p.role !== 'keeper');
  if (ball.owner && ball.owner.team === 'magma' && ball.owner.role !== 'keeper') {
    world.controlled = ball.owner;
    return;
  }
  let best = candidates[0];
  let bestD = Infinity;
  for (const p of candidates) {
    const d = dist(p, ball);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  if (world.controlled && world.controlled.role !== 'keeper') {
    const currentD = dist(world.controlled, ball);
    if (currentD < bestD + 34) return;
  }
  world.controlled = best;
}

function updateBall(world, dt) {
  const ball = world.ball;
  if (ball.pickupCd > 0) ball.pickupCd -= dt;
  if (world.tackleCd > 0) world.tackleCd -= dt;
  if (world.kickFlash > 0) world.kickFlash -= dt;
  if (ball.owner) {
    const o = ball.owner;
    ball.x = o.x + Math.cos(o.face) * (PLAYER_R + BALL_R + 2);
    ball.y = o.y + Math.sin(o.face) * (PLAYER_R + BALL_R + 2);
    ball.vx = 0;
    ball.vy = 0;
    return;
  }
  const friction = Math.exp(-BALL_FRICTION * dt);
  ball.vx *= friction;
  ball.vy *= friction;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  const top = goalMouthTop();
  const bottom = goalMouthBottom();
  const inMouth = ball.y > top && ball.y < bottom;
  // Goal detection first: the ball fully crossing a goal line in the mouth.
  if (ball.x < PITCH.x - BALL_R * 0.5 && inMouth) {
    scoreGoal(world, 'jade');
    return;
  }
  if (ball.x > PITCH.x + PITCH.w + BALL_R * 0.5 && inMouth) {
    scoreGoal(world, 'magma');
    return;
  }
  // Walls: the goal line is a wall outside the mouth; top/bottom always.
  if (ball.y < PITCH.y + BALL_R) {
    ball.y = PITCH.y + BALL_R;
    ball.vy = Math.abs(ball.vy) * 0.55;
  }
  if (ball.y > PITCH.y + PITCH.h - BALL_R) {
    ball.y = PITCH.y + PITCH.h - BALL_R;
    ball.vy = -Math.abs(ball.vy) * 0.55;
  }
  if (!inMouth) {
    if (ball.x < PITCH.x + BALL_R) {
      ball.x = PITCH.x + BALL_R;
      ball.vx = Math.abs(ball.vx) * 0.55;
    }
    if (ball.x > PITCH.x + PITCH.w - BALL_R) {
      ball.x = PITCH.x + PITCH.w - BALL_R;
      ball.vx = -Math.abs(ball.vx) * 0.55;
    }
  } else {
    // Inside the mouth channel the ball may travel into the net; the
    // back of the net stops it.
    if (ball.x < PITCH.x - GOAL_DEPTH + BALL_R) {
      ball.x = PITCH.x - GOAL_DEPTH + BALL_R;
      ball.vx = Math.abs(ball.vx) * 0.2;
    }
    if (ball.x > PITCH.x + PITCH.w + GOAL_DEPTH - BALL_R) {
      ball.x = PITCH.x + PITCH.w + GOAL_DEPTH - BALL_R;
      ball.vx = -Math.abs(ball.vx) * 0.2;
    }
  }
  // Pickup by the nearest player in reach.
  if (ball.pickupCd <= 0) {
    let best = null;
    let bestD = PLAYER_R + BALL_R + 6;
    for (const p of world.players) {
      const d = dist(p, ball);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    if (best) ball.owner = best;
  }
}

function scoreGoal(world, teamKey) {
  world.score[teamKey] += 1;
  world.lastGoal = teamKey;
  world.phase = 'goal';
  world.phaseT = 0;
  world.burst = { x: world.ball.x, y: world.ball.y, t: 0 };
  world.ball.vx = 0;
  world.ball.vy = 0;
}

function updateTackles(world) {
  const ball = world.ball;
  if (!ball.owner || world.tackleCd > 0) return;
  const owner = ball.owner;
  for (const q of world.players) {
    if (q.team === owner.team) continue;
    if (dist(q, owner) < TACKLE_RANGE) {
      // A clean tackle: the tackler takes the ball at once.
      ball.owner = q;
      ball.pickupCd = 0.3;
      world.tackleCd = 0.9;
      return;
    }
  }
}

function updatePlay(world, dt, input) {
  updateControlledSelection(world);
  updateHuman(world, dt, input);
  updateAI(world, dt);
  updateTackles(world);
  updateBall(world, dt);
  if (world.burst) {
    world.burst.t += dt;
    if (world.burst.t > 1.2) world.burst = null;
  }
}

export function stepWorld(world, dt, input) {
  world.time += dt;
  if (world.phase === 'title') {
    if (input.confirmRequested()) {
      resetKickoff(world, 'magma');
      world.phase = 'play';
    }
    idleDrift(world, dt);
    return;
  }
  if (world.phase === 'goal') {
    world.phaseT += dt;
    idleDrift(world, dt);
    if (world.phaseT > 1.8) {
      if (world.clock <= 0) {
        world.phase = 'fulltime';
        world.phaseT = 0;
      } else {
        const conceding = world.lastGoal === 'magma' ? 'jade' : 'magma';
        resetKickoff(world, conceding);
        world.phase = 'play';
      }
    }
    return;
  }
  if (world.phase === 'fulltime') {
    if (input.confirmRequested()) fullReset(world);
    idleDrift(world, dt);
    return;
  }
  // Phase 'play'.
  world.clock -= dt;
  if (world.clock <= 0) {
    world.clock = 0;
    world.phase = 'fulltime';
    world.phaseT = 0;
    return;
  }
  updatePlay(world, dt, input);
}

// Gentle idle motion on the menu screens so the scene never looks frozen.
function idleDrift(world, dt) {
  for (const p of world.players) {
    p.face += Math.sin(world.time * 0.7 + p.x * 0.01) * dt * 0.12;
  }
}
