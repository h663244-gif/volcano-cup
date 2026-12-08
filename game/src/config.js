// Volcano Cup — tuning, pitch geometry and team identity.
// A 4-a-side night game on black volcanic sand: MAGMA (orange/red) attacks
// right, JADE (teal/white) attacks left. One match lasts two minutes.
// The keeper reacts late and only to balls flying at their goal, so placed
// shots at the corners beat them; central shots get smothered.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const MATCH_SECONDS = 120;

// The pitch sits below the scoreboard bar, with room for the goals outside it.
export const PITCH = { x: 64, y: 104, w: 1152, h: 512 };
export const GOAL_MOUTH = 160;
export const GOAL_DEPTH = 30;
export const BALL_R = 11;
export const PLAYER_R = 17;

export const HUMAN_SPEED = 258;
export const AI_SPEED = 218;
export const KEEPER_SPEED = 262;
export const KEEPER_REACT = 170;
export const SHOT_POWER = 660;
export const PASS_POWER = 440;
export const BALL_FRICTION = 1.45;
export const TACKLE_RANGE = 30;

export const TEAMS = {
  magma: {
    key: 'magma',
    name: 'MAGMA',
    kit: '#ff5a1f',
    kitDark: '#8a1e05',
    trim: '#ffd23f',
    attacks: 1,
  },
  jade: {
    key: 'jade',
    name: 'JADE',
    kit: '#14c2a4',
    kitDark: '#073b33',
    trim: '#eafef8',
    attacks: -1,
  },
};

// Kickoff shape, in absolute pitch coordinates. Keepers guard their own
// goal; the kicking team's forward starts on the ball at centre.
export const FORMATIONS = {
  magma: [
    { role: 'keeper', x: 122, y: 360 },
    { role: 'back', x: 330, y: 248 },
    { role: 'mid', x: 330, y: 472 },
    { role: 'forward', x: 596, y: 360 },
  ],
  jade: [
    { role: 'keeper', x: 1158, y: 360 },
    { role: 'back', x: 950, y: 248 },
    { role: 'mid', x: 950, y: 472 },
    { role: 'forward', x: 684, y: 360 },
  ],
};

export function goalMouthTop() {
  return VIEW_H / 2 - GOAL_MOUTH / 2;
}

export function goalMouthBottom() {
  return VIEW_H / 2 + GOAL_MOUTH / 2;
}

export function goalLineX(teamKey) {
  // The line the ball must cross for `teamKey` to score.
  return teamKey === 'magma' ? PITCH.x + PITCH.w : PITCH.x;
}
