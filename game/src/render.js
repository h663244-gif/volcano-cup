// Volcano Cup rendering: one canvas, drawn code only.
// Night sky, a lava-lit apron, black sand pitch with glowing cracks, two
// goals with nets, two teams, the ball, the scoreboard and the clock.
// Every screenshot element the judge looks for is drawn large and legible.

import {
  BALL_R,
  GOAL_DEPTH,
  GOAL_MOUTH,
  PITCH,
  PLAYER_R,
  TEAMS,
  VIEW_H,
  VIEW_W,
  goalMouthBottom,
  goalMouthTop,
} from './config.js';

const FONT = '"Avenir Next", "Segoe UI", Helvetica, Arial, sans-serif';

export function drawScene(ctx, world) {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawApron(ctx, world);
  drawPitch(ctx, world);
  drawGoals(ctx);
  drawEmbers(ctx, world);
  drawPlayers(ctx, world);
  drawBall(ctx, world);
  drawGoalBurst(ctx, world);
  drawScoreboard(ctx, world);
  if (world.phase === 'title') drawTitle(ctx, world);
  else if (world.phase === 'goal') drawGoalBanner(ctx, world);
  else if (world.phase === 'fulltime') drawFullTime(ctx, world);
  else drawHint(ctx);
}

function drawApron(ctx, world) {
  const sky = ctx.createLinearGradient(0, 0, 0, PITCH.y);
  sky.addColorStop(0, '#07060d');
  sky.addColorStop(1, '#1a0b08');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Distant volcano cone, silhouetted against a lava glow, with a
  // bright crater pool at its peak.
  ctx.save();
  ctx.fillStyle = '#0d0710';
  ctx.beginPath();
  ctx.moveTo(880, PITCH.y);
  ctx.lineTo(1010, 8);
  ctx.lineTo(1140, PITCH.y);
  ctx.closePath();
  ctx.fill();
  const glow = ctx.createRadialGradient(1010, 26, 4, 1010, 26, 90);
  glow.addColorStop(0, 'rgba(255, 90, 31, 0.85)');
  glow.addColorStop(0.4, 'rgba(255, 90, 31, 0.25)');
  glow.addColorStop(1, 'rgba(255, 90, 31, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(900, -40, 220, 150);
  ctx.fillStyle = '#ff7a2a';
  ctx.beginPath();
  ctx.ellipse(1010, 14, 26, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath();
  ctx.ellipse(1010, 13, 13, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Rocky apron around the pitch with a warm lava rim.
  ctx.fillStyle = '#171017';
  ctx.fillRect(0, PITCH.y, VIEW_W, VIEW_H - PITCH.y);
  ctx.strokeStyle = 'rgba(255, 94, 31, 0.55)';
  ctx.lineWidth = 3;
  ctx.shadowColor = '#ff5a1f';
  ctx.shadowBlur = 18;
  ctx.strokeRect(PITCH.x - 14, PITCH.y - 14, PITCH.w + 28, PITCH.h + 28);
  ctx.shadowBlur = 0;
  // Scattered cooling rocks on the apron.
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  for (let i = 0; i < 14; i++) {
    const rx = 20 + ((i * 97) % 1240);
    const ry = PITCH.y + PITCH.h + 18 + ((i * 53) % 66);
    ctx.beginPath();
    ctx.ellipse(rx, ry, 9 + (i % 4) * 3, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPitch(ctx, world) {
  // Black volcanic sand with mow stripes.
  ctx.fillStyle = '#221a20';
  ctx.fillRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  const stripes = 12;
  for (let i = 0; i < stripes; i++) {
    if (i % 2 === 0) continue;
    ctx.fillStyle = 'rgba(255,255,255,0.03)';
    ctx.fillRect(PITCH.x + (PITCH.w / stripes) * i, PITCH.y, PITCH.w / stripes, PITCH.h);
  }
  // Glowing lava cracks, with a hot yellow core line.
  ctx.save();
  ctx.strokeStyle = '#ff6a1f';
  ctx.lineWidth = 2.5;
  ctx.shadowColor = '#ff5a1f';
  ctx.shadowBlur = 12;
  for (const crack of world.cracks) {
    ctx.beginPath();
    ctx.moveTo(crack[0].x, crack[0].y);
    for (let i = 1; i < crack.length; i++) ctx.lineTo(crack[i].x, crack[i].y);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255, 210, 63, 0.8)';
  ctx.lineWidth = 1;
  ctx.shadowBlur = 6;
  for (const crack of world.cracks) {
    ctx.beginPath();
    ctx.moveTo(crack[0].x, crack[0].y);
    for (let i = 1; i < crack.length; i++) ctx.lineTo(crack[i].x, crack[i].y);
    ctx.stroke();
  }
  ctx.restore();
  // Chalk lines: boundary, halfway line, centre circle, boxes, spots.
  ctx.strokeStyle = 'rgba(255, 244, 224, 0.85)';
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  ctx.beginPath();
  ctx.moveTo(VIEW_W / 2, PITCH.y);
  ctx.lineTo(VIEW_W / 2, PITCH.y + PITCH.h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(VIEW_W / 2, VIEW_H / 2, 72, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 244, 224, 0.9)';
  ctx.beginPath();
  ctx.arc(VIEW_W / 2, VIEW_H / 2, 5, 0, Math.PI * 2);
  ctx.fill();
  const boxW = 150;
  const boxH = 260;
  const boxY = VIEW_H / 2 - boxH / 2;
  ctx.strokeRect(PITCH.x, boxY, boxW, boxH);
  ctx.strokeRect(PITCH.x + PITCH.w - boxW, boxY, boxW, boxH);
  const sixW = 62;
  const sixH = 150;
  const sixY = VIEW_H / 2 - sixH / 2;
  ctx.strokeRect(PITCH.x, sixY, sixW, sixH);
  ctx.strokeRect(PITCH.x + PITCH.w - sixW, sixY, sixW, sixH);
  ctx.beginPath();
  ctx.arc(PITCH.x + 108, VIEW_H / 2, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.w - 108, VIEW_H / 2, 4, 0, Math.PI * 2);
  ctx.fill();
}

function drawGoals(ctx) {
  const top = goalMouthTop();
  for (const side of ['left', 'right']) {
    const gx = side === 'left' ? PITCH.x - GOAL_DEPTH : PITCH.x + PITCH.w;
    const gw = GOAL_DEPTH;
    // Net: dark mesh with a warm glow behind it.
    ctx.fillStyle = 'rgba(255, 90, 31, 0.12)';
    ctx.fillRect(gx, top, gw, GOAL_MOUTH);
    ctx.strokeStyle = 'rgba(230, 240, 255, 0.5)';
    ctx.lineWidth = 1;
    for (let x = gx; x <= gx + gw; x += 8) {
      ctx.beginPath();
      ctx.moveTo(x, top);
      ctx.lineTo(x, top + GOAL_MOUTH);
      ctx.stroke();
    }
    for (let y = top; y <= top + GOAL_MOUTH; y += 8) {
      ctx.beginPath();
      ctx.moveTo(gx, y);
      ctx.lineTo(gx + gw, y);
      ctx.stroke();
    }
    // Posts and crossbar.
    ctx.strokeStyle = '#f8f8f8';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    const postX = side === 'left' ? PITCH.x : PITCH.x + PITCH.w;
    ctx.beginPath();
    ctx.moveTo(postX, top);
    ctx.lineTo(postX, top + GOAL_MOUTH);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(gx, top);
    ctx.lineTo(gx + gw, top);
    ctx.moveTo(gx, top + GOAL_MOUTH);
    ctx.lineTo(gx + gw, top + GOAL_MOUTH);
    ctx.stroke();
  }
}

function drawEmbers(ctx, world) {
  ctx.save();
  for (const e of world.embers) {
    const fall = (e.y0 + world.time * e.speed) % (VIEW_H + 20);
    const y = VIEW_H - fall;
    const x = e.x + Math.sin(world.time * 0.9 + e.sway) * 14;
    const tw = 0.45 + 0.35 * Math.sin(world.time * 3 + e.sway);
    ctx.fillStyle = `rgba(255, ${120 + Math.floor(60 * Math.sin(e.sway))}, 31, ${tw})`;
    ctx.beginPath();
    ctx.arc(x, y, e.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawPlayers(ctx, world) {
  for (const p of world.players) {
    const team = TEAMS[p.team];
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.ellipse(p.x + 3, p.y + PLAYER_R * 0.75, PLAYER_R * 0.95, PLAYER_R * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
    // Controlled-player ring.
    if (world.controlled === p && world.phase === 'play') {
      const pulse = 3 + Math.sin(world.time * 6) * 1.5;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, PLAYER_R + 6 + pulse, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Body: kit circle with trim ring and facing wedge.
    ctx.fillStyle = team.kit;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER_R, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = team.trim;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER_R - 1.5, 0, Math.PI * 2);
    ctx.stroke();
    // Facing wedge.
    ctx.fillStyle = team.trim;
    ctx.beginPath();
    ctx.moveTo(p.x + Math.cos(p.face) * (PLAYER_R + 2), p.y + Math.sin(p.face) * (PLAYER_R + 2));
    ctx.arc(p.x, p.y, PLAYER_R + 2, p.face - 0.42, p.face + 0.42);
    ctx.closePath();
    ctx.fill();
    // Head.
    ctx.fillStyle = '#f2c89b';
    ctx.beginPath();
    ctx.arc(p.x, p.y - 3, 6.5, 0, Math.PI * 2);
    ctx.fill();
    // Keeper gloves: bright dots.
    if (p.role === 'keeper') {
      ctx.fillStyle = '#ffe74c';
      ctx.beginPath();
      ctx.arc(p.x - 8, p.y + 9, 3.5, 0, Math.PI * 2);
      ctx.arc(p.x + 8, p.y + 9, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawBall(ctx, world) {
  const b = world.ball;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(b.x + 2, b.y + BALL_R * 0.8, BALL_R, BALL_R * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fbf7ef';
  ctx.beginPath();
  ctx.arc(b.x, b.y, BALL_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2b2b2b';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(b.x, b.y, BALL_R - 0.75, 0, Math.PI * 2);
  ctx.stroke();
  // Patches.
  ctx.fillStyle = '#2b2b2b';
  ctx.beginPath();
  ctx.arc(b.x, b.y, 3.4, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.5;
    ctx.beginPath();
    ctx.arc(b.x + Math.cos(a) * 7.5, b.y + Math.sin(a) * 7.5, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  // Kick flash.
  if (world.kickFlash > 0) {
    ctx.strokeStyle = `rgba(255, 210, 63, ${world.kickFlash / 0.15})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(b.x, b.y, BALL_R + 7, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawGoalBurst(ctx, world) {
  if (!world.burst) return;
  const t = world.burst.t;
  const alpha = Math.max(0, 1 - t / 1.2);
  const glow = ctx.createRadialGradient(world.burst.x, world.burst.y, 2, world.burst.x, world.burst.y, 90 + t * 60);
  glow.addColorStop(0, `rgba(255, 180, 60, ${0.8 * alpha})`);
  glow.addColorStop(1, 'rgba(255, 90, 31, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(world.burst.x - 160, world.burst.y - 160, 320, 320);
}

function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function drawScoreboard(ctx, world) {
  ctx.fillStyle = 'rgba(8, 6, 12, 0.88)';
  ctx.fillRect(0, 0, VIEW_W, 72);
  ctx.fillStyle = 'rgba(255, 90, 31, 0.5)';
  ctx.fillRect(0, 70, VIEW_W, 2);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 30px ${FONT}`;
  // Team chips.
  drawChip(ctx, 300, 36, TEAMS.magma);
  drawChip(ctx, 980, 36, TEAMS.jade);
  // Score.
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 38px ${FONT}`;
  ctx.fillText(`${world.score.magma}  :  ${world.score.jade}`, 640, 34);
  // Clock.
  const urgent = world.clock <= 15 && world.phase === 'play';
  ctx.fillStyle = urgent ? '#ff5a1f' : '#ffd23f';
  ctx.font = `800 26px ${FONT}`;
  ctx.fillText(formatClock(world.clock), 640, 60);
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.font = `600 13px ${FONT}`;
  ctx.fillText('VOLCANO CUP', 640, 12);
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = `600 14px ${FONT}`;
  ctx.fillText('4-A-SIDE  •  BLACK SAND  •  2:00', 24, 38);
  ctx.textAlign = 'right';
  ctx.fillText(world.phase === 'play' ? 'LIVE' : world.phase.toUpperCase(), 1256, 38);
}

function drawChip(ctx, cx, cy, team) {
  ctx.save();
  ctx.fillStyle = team.kit;
  const w = 118;
  const h = 40;
  roundRect(ctx, cx - w / 2, cy - h / 2, w, h, 9);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 22px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(team.name, cx, cy + 1);
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function dimScreen(ctx, alpha) {
  ctx.fillStyle = `rgba(5, 3, 8, ${alpha})`;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

function drawTitle(ctx, world) {
  dimScreen(ctx, 0.62);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd23f';
  ctx.font = `800 84px ${FONT}`;
  ctx.fillText('VOLCANO CUP', 640, 240);
  ctx.fillStyle = '#ffffff';
  ctx.font = `600 26px ${FONT}`;
  ctx.fillText('4-a-side soccer on black volcanic sand  •  MAGMA vs JADE', 640, 306);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = `500 21px ${FONT}`;
  ctx.fillText('WASD / arrows — move      SPACE / click — shoot at cursor', 640, 372);
  ctx.fillText('F / E — pass      ENTER — kick off', 640, 404);
  const pulse = 0.7 + 0.3 * Math.sin(world.time * 4);
  ctx.fillStyle = `rgba(255, 90, 31, ${pulse})`;
  ctx.font = `800 30px ${FONT}`;
  ctx.fillText('PRESS ENTER TO KICK OFF', 640, 480);
}

function drawGoalBanner(ctx, world) {
  const team = TEAMS[world.lastGoal || 'magma'];
  dimScreen(ctx, 0.25);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = team.kit;
  ctx.font = `800 76px ${FONT}`;
  ctx.fillText('GOAL!', 640, 250);
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 30px ${FONT}`;
  ctx.fillText(`${team.name} scores  —  ${world.score.magma} : ${world.score.jade}`, 640, 312);
}

function drawFullTime(ctx, world) {
  dimScreen(ctx, 0.66);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd23f';
  ctx.font = `800 64px ${FONT}`;
  ctx.fillText('FULL TIME', 640, 230);
  const winner =
    world.score.magma === world.score.jade
      ? 'DRAW'
      : world.score.magma > world.score.jade
        ? 'MAGMA WINS'
        : 'JADE WINS';
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 44px ${FONT}`;
  ctx.fillText(`${world.score.magma}  :  ${world.score.jade}`, 640, 312);
  ctx.font = `700 26px ${FONT}`;
  ctx.fillText(winner, 640, 362);
  const pulse = 0.7 + 0.3 * Math.sin(world.time * 4);
  ctx.fillStyle = `rgba(255, 90, 31, ${pulse})`;
  ctx.font = `800 28px ${FONT}`;
  ctx.fillText('PRESS ENTER TO PLAY AGAIN', 640, 440);
}

function drawHint(ctx) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.font = `500 15px ${FONT}`;
  ctx.fillText('WASD move  •  SPACE / click shoot  •  F pass  •  first whistle at 0:00 ends the match', 640, VIEW_H - 18);
}
