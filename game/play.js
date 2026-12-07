import { updatePlayers, nearestToBall, teammatesOf } from './players.js';
import { FIELD, mmss } from './state.js';
import { tryShoot, tryPass, switchActive } from './actions.js';

const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

function performRestart(g) {
  const b = g.ball;
  if (g.pendingRestart === 'throw') {
    const throwingTeam = g.lastTouch === 'ember' ? 'heron' : 'ember';
    const mates = teammatesOf(g.players, throwingTeam);
    const taker = nearestToBall(mates, b) || mates[0];
    const edgeY = b.y < FIELD.minY ? FIELD.minY + 6 : FIELD.maxY - 6;
    const px = clamp(b.x, FIELD.minX + 10, FIELD.maxX - 10);
    b.x = px;
    b.y = edgeY;
    b.vx = 0;
    b.vy = 0;
    b.z = 0;
    b.vz = 0;
    b.owner = taker || null;
    g.active = taker || null;
    g.lastTouch = throwingTeam;
  } else if (g.pendingRestart === 'goalkick') {
    const crossedMin = b.x < FIELD.minX;
    const defending = crossedMin
      ? (g.dirEmber > 0 ? 'ember' : 'heron')
      : (g.dirEmber > 0 ? 'heron' : 'ember');
    const mates = teammatesOf(g.players, defending);
    const gk = mates.find((p) => p.role === 'GK') || mates[0];
    const gx = crossedMin ? FIELD.minX + 120 : FIELD.maxX - 120;
    b.x = gx;
    b.y = FIELD.cy;
    b.vx = 0;
    b.vy = 0;
    b.z = 0;
    b.vz = 0;
    b.owner = gk || null;
    g.active = gk || null;
    g.lastTouch = defending;
  }
  g.pendingRestart = null;
}

export function updatePlay(g, input, sound, dt) {
  g.clockSeconds += dt;
  const left = input.isDown('KeyA') || input.isDown('ArrowLeft');
  const right = input.isDown('KeyD') || input.isDown('ArrowRight');
  const up = input.isDown('KeyW') || input.isDown('ArrowUp');
  const down = input.isDown('KeyS') || input.isDown('ArrowDown');
  let x = Number(right) - Number(left);
  let y = Number(down) - Number(up);
  const magnitude = Math.hypot(x, y);
  if (magnitude > 0) {
    x /= magnitude;
    y /= magnitude;
  }
  const inputVec = {
    x,
    y,
    sprint: input.isDown('ShiftLeft') || input.isDown('ShiftRight'),
  };
  g.inputVec = inputVec;
  g.heldCharge = input.charge();

  tryShoot(g, input, sound);
  tryPass(g, input, sound);
  switchActive(g);
  updatePlayers(g.players, g.ball, g.active, inputVec, dt, FIELD, g.dirEmber);
  g.crowd.update(dt);

  if (g.restartT > 0) {
    g.restartT -= dt;
    if (g.restartT <= 0) {
      g.restartT = 0;
      performRestart(g);
    }
  } else {
    const events = [];
    g.ball.update(dt, FIELD, g.players, events);
    if (events.includes('post')) sound.postClang();

    if (!g.ball.owner) {
      const inMouth = g.ball.y >= FIELD.goalTop && g.ball.y <= FIELD.goalBottom;
      let scoringTeam = null;
      if (g.ball.x - 9 < FIELD.minX && inMouth) scoringTeam = 'heron';
      else if (g.ball.x + 9 > FIELD.maxX && inMouth) scoringTeam = 'ember';
      if (scoringTeam) {
        const scorerPlayer = nearestToBall(
          teammatesOf(g.players, scoringTeam),
          g.ball,
        );
        const fallback = scoringTeam === 'ember' ? 'Blaze' : 'Gull';
        const scorer = scorerPlayer ? scorerPlayer.name : fallback;
        const teamName = scoringTeam === 'ember' ? 'Ember Foxes' : 'Harbor Herons';
        if (scoringTeam === 'ember') g.scoreEmber += 1;
        else g.scoreHeron += 1;
        g.scorers.push({ time: mmss(g.clockSeconds), name: scorer, team: scoringTeam });
        g.banner = {
          text: 'GOAL!',
          sub: scorer + ' scores for ' + teamName,
          t0: g.time,
        };
        g.concedingTeam = scoringTeam === 'ember' ? 'heron' : 'ember';
        g.crowd.celebrate();
        sound.cheer();
        sound.horn();
        g.phase = 'goal';
        g.goalT = 2.5;
        return;
      }

      const outsideTouchline = g.ball.y < FIELD.minY || g.ball.y > FIELD.maxY;
      const outsideGoalLine =
        (g.ball.x < FIELD.minX || g.ball.x > FIELD.maxX) && !inMouth;
      if ((outsideTouchline || outsideGoalLine) && g.restartT <= 0) {
        g.restartT = 0.8;
        g.pendingRestart = outsideTouchline ? 'throw' : 'goalkick';
      }
    }
  }

  if (g.clockSeconds >= 180) {
    g.phase = 'fulltime';
    sound.whistle();
    return;
  }
  if (g.clockSeconds >= 90 && g.half === 1) {
    g.phase = 'halftime';
    sound.whistle();
    return;
  }
  if (input.justPressed('KeyP') || input.justPressed('Escape')) {
    g.phase = 'paused';
    return;
  }
  if (input.justPressed('KeyM')) sound.toggleMute();
}
