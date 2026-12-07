const BASE_SPEED = { FW: 185, MF: 175, DF: 165, GK: 150 };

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
    this.speed = BASE_SPEED[role] || BASE_SPEED.MF;
    this.diveT = 0;
  }
}

export function createTeams() {
  return {
    ember: [
      new Player('ember', 'GK', 1, 'Ash', 140, 360),
      new Player('ember', 'DF', 2, 'Rowan', 320, 220),
      new Player('ember', 'DF', 3, 'Flint', 320, 500),
      new Player('ember', 'MF', 4, 'Cinder', 480, 360),
      new Player('ember', 'FW', 9, 'Blaze', 590, 360),
    ],
    heron: [
      new Player('heron', 'GK', 1, 'Marina', 1140, 360),
      new Player('heron', 'DF', 2, 'Coral', 960, 220),
      new Player('heron', 'DF', 3, 'Reed', 960, 500),
      new Player('heron', 'MF', 4, 'Tide', 800, 360),
      new Player('heron', 'FW', 9, 'Gull', 690, 360),
    ],
  };
}

export function nearestToBall(players, ball) {
  if (!players || players.length === 0) return null;
  let nearest = null;
  let best = Infinity;
  for (const player of players) {
    const d2 = (player.x - ball.x) ** 2 + (player.y - ball.y) ** 2;
    if (d2 < best) { best = d2; nearest = player; }
  }
  return nearest;
}

export function teammatesOf(players, team) {
  return players.filter((player) => player.team === team);
}

export function bestPassTarget(player, mates, dx, dy) {
  const options = mates.filter((mate) => mate !== player);
  if (options.length === 0) return null;
  const directionLength = Math.hypot(dx, dy);
  let selected = null;
  let selectedScore = -Infinity;
  let nearest = options[0];
  let nearestDistance = Infinity;
  for (const mate of options) {
    const tx = mate.x - player.x;
    const ty = mate.y - player.y;
    const distance = Math.hypot(tx, ty);
    if (distance < nearestDistance) { nearestDistance = distance; nearest = mate; }
    const alignment = directionLength && distance
      ? (tx * dx + ty * dy) / (distance * directionLength)
      : 0;
    const score = alignment * 2 - distance / 600;
    if (score > selectedScore) { selectedScore = score; selected = mate; }
  }
  return selectedScore > 0.2 ? selected : nearest;
}

function unitToward(fromX, fromY, toX, toY) {
  const dx = toX - fromX;
  const dy = toY - fromY;
  const length = Math.hypot(dx, dy);
  return length > 0.001 ? { x: dx / length, y: dy / length } : { x: 0, y: 0 };
}

function ownGoalX(team, dirEmber, field) {
  if (team === 'ember') return dirEmber > 0 ? field.minX : field.maxX;
  return dirEmber > 0 ? field.maxX : field.minX;
}

function setVelocityToward(player, targetX, targetY, speed) {
  const direction = unitToward(player.x, player.y, targetX, targetY);
  player.vx = direction.x * speed;
  player.vy = direction.y * speed;
}

function playerSpeed(player, moving) {
  const tiredFactor = player.stamina < 25 ? 0.75 : 1;
  return player.speed * tiredFactor * (moving ? 1 : 1);
}

export function updatePlayers(players, ball, active, inputVec, dt, field, dirEmber) {
  if (!players || players.length === 0) return;
  const closest = nearestToBall(players, ball);
  const possessionTeam = ball.owner?.team || closest?.team || null;
  const possessionMates = possessionTeam
    ? players.filter((p) => p.team === possessionTeam && p !== active && p.role !== 'GK')
    : [];
  const runner = nearestToBall(possessionMates, ball);
  const keeperByTeam = new Map();
  for (const player of players) {
    if (player.role === 'GK') keeperByTeam.set(player.team, player);
  }

  for (const player of players) {
    const hasBallTeam = player.team === possessionTeam;
    const defending = possessionTeam !== null && !hasBallTeam;
    const keeper = player.role === 'GK';
    const tiredFactor = player.stamina < 25 ? 0.75 : 1;
    const base = player.speed * tiredFactor;
    player.vx = 0;
    player.vy = 0;

    if (player === active) {
      const ix = inputVec?.x || 0;
      const iy = inputVec?.y || 0;
      const inputLength = Math.hypot(ix, iy);
      const sprinting = inputLength > 0 && !!inputVec?.sprint && player.stamina > 0;
      if (inputLength > 0) {
        const scale = (sprinting ? 1.45 : 1) * base / inputLength;
        player.vx = ix * scale;
        player.vy = iy * scale;
      } else {
        const attack = player.team === 'ember' ? dirEmber : -dirEmber;
        const supportX = ball.x - attack * 42;
        const supportY = ball.y + (player.homeY < field.cy ? -34 : 34);
        setVelocityToward(player, supportX, supportY, base);
      }
      player._sprinting = sprinting;
    } else if (keeper) {
      const goalX = ownGoalX(player.team, dirEmber, field);
      const lineX = goalX === field.minX ? goalX + 16 : goalX - 16;
      player._goalX = lineX;
      player._sprinting = false;
      const yTarget = Math.max(field.goalTop + 10, Math.min(field.goalBottom - 10, ball.y));
      setVelocityToward(player, lineX, yTarget, base * 0.8);
    } else {
      player._sprinting = false;
    }
  }

  const forwardRunner = possessionTeam
    ? nearestToBall(players.filter((p) => p.team === possessionTeam && p.role !== 'GK'), ball)
    : null;
  const pressers = possessionTeam
    ? players.filter((p) => p.team !== possessionTeam && p.role !== 'GK')
        .slice().sort((a, b) =>
          (a.x - ball.x) ** 2 + (a.y - ball.y) ** 2 -
          ((b.x - ball.x) ** 2 + (b.y - ball.y) ** 2))
        .slice(0, 2)
    : [];

  for (const player of players) {
    if (player === active || player.role === 'GK') continue;
    const tiredFactor = player.stamina < 25 ? 0.75 : 1;
    const base = player.speed * tiredFactor;
    if (player.team === possessionTeam) {
      let slotX = player.homeX + (ball.x - field.cx) * 0.25;
      const slotY = player.homeY + (ball.y - field.cy) * 0.35;
      if (player === forwardRunner) {
        slotX += player.team === 'ember' ? dirEmber * 60 : -dirEmber * 60;
      }
      setVelocityToward(player, slotX, slotY, base * 0.55);
    } else if (pressers.includes(player)) {
      setVelocityToward(player, ball.x, ball.y, base * 0.9);
    } else if (possessionTeam) {
      const goalX = ownGoalX(player.team, dirEmber, field);
      const slotX = (ball.x + goalX) * 0.5;
      const slotY = (ball.y + player.homeY) * 0.5;
      setVelocityToward(player, slotX, slotY, base * 0.55);
    }
  }

  for (const keeper of players) {
    if (keeper.role !== 'GK') continue;
    const goalX = ownGoalX(keeper.team, dirEmber, field);
    const towardGoal = goalX === field.minX ? ball.vx < 0 : ball.vx > 0;
    const ballSpeed = Math.hypot(ball.vx || 0, ball.vy || 0);
    const distance = Math.hypot(ball.x - keeper.x, ball.y - keeper.y);
    keeper.diveT = Math.max(0, (keeper.diveT || 0) - dt);
    if (!ball.owner && ballSpeed > 380 && towardGoal && distance <= 280) {
      keeper.diveT = 0.45;
    }
    if (keeper.diveT > 0) {
      const lead = Math.min(0.45, distance / Math.max(ballSpeed, 1));
      const targetX = ball.x + (ball.vx || 0) * lead;
      const targetY = ball.y + (ball.vy || 0) * lead;
      const tiredFactor = keeper.stamina < 25 ? 0.75 : 1;
      setVelocityToward(keeper, targetX, targetY, keeper.speed * tiredFactor * 1.9);
    }
  }

  for (const player of players) {
    player.x += player.vx * dt;
    player.y += player.vy * dt;
    player.x = Math.max(field.minX - 12, Math.min(field.maxX + 12, player.x));
    player.y = Math.max(field.minY - 12, Math.min(field.maxY + 12, player.y));

    const movement = Math.hypot(player.vx, player.vy);
    if (movement > 0.001) {
      player.faceX = player.vx / movement;
      player.faceY = player.vy / movement;
    }

    if (player._sprinting) {
      player.stamina -= 25 * dt;
    } else {
      player.stamina += (movement > 0.001 ? 12 : 20) * dt;
    }
    player.stamina = Math.max(0, Math.min(100, player.stamina));
    delete player._sprinting;
    delete player._goalX;
  }
}
