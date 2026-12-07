import { nearestToBall, teammatesOf, bestPassTarget } from './players.js';
import { opponentGoalX } from './state.js';

const EPS = 1e-6;
const SWITCH_RADIUS = 130;
const GOAL_Y = 360;

function normalize(x, y) {
  const len = Math.hypot(x, y);
  return len < EPS ? null : { x: x / len, y: y / len };
}

function hasDirection(vec) {
  return !!vec && Math.hypot(vec.x || 0, vec.y || 0) > EPS;
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function tryShoot(g, input, sound) {
  if (!input.justReleased('Space')) return;

  const active = g.active;
  if (!active || g.ball.owner !== active) return;

  const charge = Math.max(0.15, g.heldCharge || 0);
  const goalX = opponentGoalX(active.team, g.dirEmber);

  let aimX = 0.65 * (goalX - active.x);
  let aimY = 0.65 * (GOAL_Y - active.y);

  if (hasDirection(g.inputVec)) {
    aimX += 0.35 * g.inputVec.x;
    aimY += 0.35 * g.inputVec.y;
  }

  const dir = normalize(aimX, aimY)
    || normalize(active.faceX, active.faceY)
    || { x: 0, y: -1 };

  let power = 0.45 + 0.55 * charge;
  if ((active.stamina || 0) < 25) power *= 0.7;

  g.ball.kick(dir.x, dir.y, power, power > 0.65);
  sound.kick(power);
  active.stamina = Math.max(0, (active.stamina || 0) - 12 * power);
  g.lastTouch = active.team;
}

export function tryPass(g, input, sound) {
  const click = input.consumeClick();

  if (!click && !input.justPressed('KeyX') && !input.justPressed('KeyC')) return;

  const active = g.active;
  if (!active || g.ball.owner !== active) return;

  let dirX;
  let dirY;
  if (click) {
    dirX = click.x - active.x;
    dirY = click.y - active.y;
  } else if (hasDirection(g.inputVec)) {
    dirX = g.inputVec.x;
    dirY = g.inputVec.y;
  } else {
    dirX = active.faceX || 0;
    dirY = active.faceY || 0;
  }

  const mates = teammatesOf(g.players, active.team);
  const target = bestPassTarget(active, mates, dirX, dirY);
  if (!target) return;

  const leadX = target.x + (target.vx || 0) * 0.35;
  const leadY = target.y + (target.vy || 0) * 0.35;

  g.ball.kick(leadX - g.ball.x, leadY - g.ball.y, 0.45, false);
  sound.passTick();
  g.lastTouch = active.team;
}

export function switchActive(g) {
  const owner = g.ball.owner || null;

  if ((owner && owner.team !== g.prevOwnerTeam) || (!owner && g.active === null)) {
    const team = owner ? owner.team : (g.lastTouch || 'ember');
    const pick = nearestToBall(teammatesOf(g.players, team), g.ball);

    if (pick && (g.active === null || distance(g.active, g.ball) > SWITCH_RADIUS)) {
      g.active = pick;
    }
  }

  if (owner) g.prevOwnerTeam = owner.team;
}
