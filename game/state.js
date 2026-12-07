export const FIELD = {
  minX: 100,
  maxX: 1180,
  minY: 110,
  maxY: 610,
  goalTop: 300,
  goalBottom: 420,
  goalDepth: 26,
  postR: 6,
  cx: 640,
  cy: 360,
};

export function mmss(s) {
  const total = Math.max(0, Math.floor(Number(s) || 0));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function opponentGoalX(team, dirEmber) {
  if (team === 'ember') {
    return dirEmber > 0 ? FIELD.maxX : FIELD.minX;
  }
  return dirEmber > 0 ? FIELD.minX : FIELD.maxX;
}
export function createState(players, ball, crowd) {
  return {
    phase: 'title',
    clockSeconds: 0,
    half: 1,
    dirEmber: 1,
    scoreEmber: 0,
    scoreHeron: 0,
    scorers: [],
    players,
    ball,
    crowd,
    active: null,
    banner: null,
    time: 0,
    lastTouch: null,
    restartT: 0,
    goalT: 0,
    heldCharge: 0,
    prevOwnerTeam: null,
    concedingTeam: 'heron',
    pendingRestart: null,
  };
}

function kickingForward(players, team) {
  const squad = players.filter((player) => player.team === team);
  return squad.find((player) => player.role === 'FW') || squad[0] || null;
}

export function kickoff(g, kickingTeam) {
  g.ball.reset(FIELD.cx, FIELD.cy);
  for (const player of g.players) {
    player.x = player.homeX;
    player.y = player.homeY;
    player.vx = 0;
    player.vy = 0;
    player.stamina = 100;
  }
  const forward = kickingForward(g.players, kickingTeam);
  const side = kickingTeam === 'ember' ? g.dirEmber : -g.dirEmber;
  if (forward) {
    forward.x = FIELD.cx - side * 26;
    forward.y = FIELD.cy;
  }
  g.ball.owner = forward || null;
  g.active = forward || null;
  g.lastTouch = kickingTeam;
  g.restartT = 0;
}
export function startMatch(g, sound) {
  g.scoreEmber = 0;
  g.scoreHeron = 0;
  g.clockSeconds = 0;
  g.half = 1;
  g.dirEmber = 1;
  g.scorers = [];
  kickoff(g, 'ember');
  sound.whistle();
  sound.startMurmur();
  g.phase = 'play';
}
