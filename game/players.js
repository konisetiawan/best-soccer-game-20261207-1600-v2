const ROLE_SPEED = Object.freeze({ GK: 150, DF: 165, MF: 175, FW: 185 });
const lastTouchByBall = new WeakMap();

const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const length = (x, y) => Math.hypot(x, y);

function unit(x, y) {
  const mag = length(x, y);
  return mag > 0.0001 ? { x: x / mag, y: y / mag } : { x: 0, y: 0 };
}

function moveToward(player, targetX, targetY, speed) {
  const dir = unit(targetX - player.x, targetY - player.y);
  player.vx = dir.x * speed;
  player.vy = dir.y * speed;
}

function effectiveSpeed(player) {
  return player.speed * (player.stamina < 25 ? 0.75 : 1);
}

function ownGoalXFor(team, dirEmber, field) {
  if (team === 'ember') return dirEmber > 0 ? field.minX : field.maxX;
  return dirEmber > 0 ? field.maxX : field.minX;
}

function distanceSqToBall(player, ball) {
  const dx = player.x - ball.x;
  const dy = player.y - ball.y;
  return dx * dx + dy * dy;
}

export class Player {
  constructor(team, role, number, name, x, y) {
    this.team = team;
    this.role = role;
    this.number = number;
    this.name = name;
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.faceX = team === 'ember' ? 1 : -1;
    this.faceY = 0;
    this.stamina = 100;
    this.homeX = x;
    this.homeY = y;
    this.speed = ROLE_SPEED[role] || 170;
    this.diveT = 0;
  }
}

export function createTeams() {
  const ember = [
    new Player('ember', 'GK', 1, 'Ash', 140, 360),
    new Player('ember', 'DF', 2, 'Rowan', 320, 220),
    new Player('ember', 'DF', 3, 'Flint', 320, 500),
    new Player('ember', 'MF', 4, 'Cinder', 480, 360),
    new Player('ember', 'FW', 9, 'Blaze', 590, 360),
  ];
  const heron = [
    new Player('heron', 'GK', 1, 'Marina', 1140, 360),
    new Player('heron', 'DF', 2, 'Coral', 960, 220),
    new Player('heron', 'DF', 3, 'Reed', 960, 500),
    new Player('heron', 'MF', 4, 'Tide', 800, 360),
    new Player('heron', 'FW', 9, 'Gull', 690, 360),
  ];
  return { ember, heron };
}

export function nearestToBall(players, ball) {
  if (!players || players.length === 0) return null;
  let best = null;
  let bestDist = Infinity;
  for (const p of players) {
    const dx = p.x - ball.x;
    const dy = p.y - ball.y;
    const d = dx * dx + dy * dy;
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  return best;
}

export function teammatesOf(players, team) {
  const mates = [];
  for (const p of players) {
    if (p.team === team) mates.push(p);
  }
  return mates;
}

export function bestPassTarget(player, mates, dx, dy) {
  const others = mates.filter((m) => m !== player);
  if (others.length === 0) return null;
  const aim = Math.hypot(dx, dy) || 1;
  const aimX = dx / aim;
  const aimY = dy / aim;
  let best = null;
  let bestScore = -Infinity;
  let nearest = null;
  let nearestDist = Infinity;
  for (const m of others) {
    const rx = m.x - player.x;
    const ry = m.y - player.y;
    const dist = Math.hypot(rx, ry) || 1;
    const alignment = ((rx / dist) * aimX + (ry / dist) * aimY) * 2;
    const score = alignment - dist / 600;
    if (score > bestScore) {
      bestScore = score;
      best = m;
    }
    if (dist < nearestDist) {
      nearestDist = dist;
      nearest = m;
    }
  }
  return bestScore > 0.2 ? best : nearest;
}
const plLastTouch = new WeakMap();

function plClamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function plDistSq(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

function plSpeed(p) {
  return p.stamina < 25 ? p.speed * 0.75 : p.speed;
}

function plSteer(p, tx, ty, speed, stopWithin) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < stopWithin) {
    p.vx = 0;
    p.vy = 0;
    return;
  }
  p.vx = (dx / d) * speed;
  p.vy = (dy / d) * speed;
}

export function updatePlayers(players, ball, active, inputVec, dt, field, dirEmber) {
  const sprinting = new Set();
  if (ball.owner) plLastTouch.set(ball, ball.owner.team);

  if (active) {
    const iv = inputVec || { x: 0, y: 0, sprint: false };
    const mag = Math.hypot(iv.x, iv.y);
    if (mag > 0.001) {
      const wantsSprint = !!iv.sprint && active.stamina > 0;
      if (wantsSprint) sprinting.add(active);
      const sp = plSpeed(active) * (wantsSprint ? 1.45 : 1);
      active.vx = (iv.x / mag) * sp;
      active.vy = (iv.y / mag) * sp;
    } else {
      const side = active.team === 'ember' ? 1 : -1;
      const supportY = active.homeY < 360 ? -45 : 45;
      plSteer(active, ball.x - side * 70, ball.y + supportY, plSpeed(active) * 0.6, 6);
    }
  }

  for (const team of ['ember', 'heron']) {
    const attack = team === 'ember' ? dirEmber : -dirEmber;
    const ownGoal = team === 'ember'
      ? (dirEmber > 0 ? field.minX : field.maxX)
      : (dirEmber > 0 ? field.maxX : field.minX);
    const ownerTeam = ball.owner ? ball.owner.team : (plLastTouch.has(ball) ? plLastTouch.get(ball) : null);
    const mates = players.filter((p) => p.team === team && p.role !== 'GK');
    if (ownerTeam === team) {
      const runner = nearestToBall(mates, ball);
      for (const p of mates) {
        if (p === active) continue;
        const slotX = p.homeX + (ball.x - 640) * 0.25 + (p === runner ? attack * 60 : 0);
        const slotY = p.homeY + (ball.y - 360) * 0.35;
        plSteer(p, slotX, slotY, plSpeed(p) * 0.55, 10);
      }
    } else {
      const ordered = mates.slice().sort((a, b) => plDistSq(a.x, a.y, ball.x, ball.y) - plDistSq(b.x, b.y, ball.x, ball.y));
      for (let i = 0; i < ordered.length; i++) {
        const p = ordered[i];
        if (p === active) continue;
        if (i < 2) {
          plSteer(p, ball.x, ball.y, plSpeed(p) * 0.9, 2);
        } else {
          plSteer(p, (ball.x + ownGoal) / 2, (ball.y + 360) / 2, plSpeed(p) * 0.55, 10);
        }
      }
    }
  }
  for (const gk of players) {
    if (gk.role !== 'GK') continue;
    if (typeof gk.diveT !== 'number') gk.diveT = 0;
    if (active && gk === active) continue;

    const gkOwnGoal = gk.team === 'ember'
      ? (dirEmber > 0 ? field.minX : field.maxX)
      : (dirEmber > 0 ? field.maxX : field.minX);
    const gkLineX = gkOwnGoal + (gkOwnGoal === field.minX ? 16 : -16);
    const gkGuardY = plClamp(ball.y, field.goalTop + 10, field.goalBottom - 10);

    if (gk.diveT > 0) {
      gk.diveT = Math.max(0, gk.diveT - dt);
      const gkT = ball.vx === 0 ? 1 : plClamp((gkLineX - ball.x) / ball.vx, 0, 1.2);
      const gkPredY = plClamp(ball.y + ball.vy * gkT, field.goalTop + 10, field.goalBottom - 10);
      plSteer(gk, gkLineX, gkPredY, gk.speed * 1.9, 4);
    } else {
      const gkBallDist = Math.hypot(ball.x - gk.x, ball.y - gk.y);
      const gkBallSpeed = Math.hypot(ball.vx, ball.vy);
      const gkBallApproaches = gkOwnGoal === field.minX ? ball.vx < 0 : ball.vx > 0;
      if (!ball.owner && gkBallSpeed > 380 && gkBallApproaches && gkBallDist < 280) {
        gk.diveT = 0.45;
        const gkT = ball.vx === 0 ? 1 : plClamp((gkLineX - ball.x) / ball.vx, 0, 1.2);
        const gkPredY = plClamp(ball.y + ball.vy * gkT, field.goalTop + 10, field.goalBottom - 10);
        plSteer(gk, gkLineX, gkPredY, gk.speed * 1.9, 4);
      } else {
        plSteer(gk, gkLineX, gkGuardY, gk.speed * 0.8, 2);
      }
    }
  }

  for (const p of players) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.x = plClamp(p.x, field.minX - 12, field.maxX + 12);
    p.y = plClamp(p.y, field.minY - 12, field.maxY + 12);

    const pMoveSq = p.vx * p.vx + p.vy * p.vy;
    if (pMoveSq > 1) {
      const pInv = 1 / Math.sqrt(pMoveSq);
      p.faceX = p.vx * pInv;
      p.faceY = p.vy * pInv;
    }

    if (sprinting.has(p)) {
      p.stamina -= 25 * dt;
    } else if (pMoveSq > 1) {
      p.stamina += 12 * dt;
    } else {
      p.stamina += 20 * dt;
    }
    p.stamina = plClamp(p.stamina, 0, 100);
  }
}
