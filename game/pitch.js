export const FIELD = { minX: 100, maxX: 1180, minY: 110, maxY: 610, goalTop: 300, goalBottom: 420, goalDepth: 26, postR: 6, cx: 640, cy: 360 };

function netForGoal(ctx, goalX, dir) {
  const top = FIELD.goalTop;
  const height = FIELD.goalBottom - FIELD.goalTop;
  const left = dir < 0 ? goalX - FIELD.goalDepth : goalX;
  const width = FIELD.goalDepth;

  ctx.save();
  ctx.beginPath();
  ctx.rect(left, top, width, height);
  ctx.clip();
  ctx.fillStyle = 'rgba(230, 240, 225, 0.10)';
  ctx.fillRect(left, top, width, height);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 1;
  for (let x = left; x <= left + width; x += 9) {
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x, top + height);
    ctx.stroke();
  }
  for (let y = top; y <= top + height; y += 9) {
    ctx.beginPath();
    ctx.moveTo(left, y);
    ctx.lineTo(left + width, y);
    ctx.stroke();
  }
  ctx.restore();

  ctx.strokeStyle = 'rgba(185, 198, 185, 0.9)';
  ctx.lineWidth = 2;
  ctx.strokeRect(left + 0.5, top + 0.5, width - 1, height - 1);

  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#6f776f';
  ctx.lineWidth = 2;
  for (const y of [FIELD.goalTop, FIELD.goalBottom]) {
    ctx.beginPath();
    ctx.arc(goalX, y, FIELD.postR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(goalX, FIELD.goalTop);
  ctx.lineTo(goalX, FIELD.goalBottom);
  ctx.stroke();
}

export function drawPitch(ctx, time) {
  const { minX, maxX, minY, maxY, cx, cy } = FIELD;
  const width = maxX - minX;
  const height = maxY - minY;
  const stripe = width / 12;

  ctx.fillStyle = '#2a2118';
  ctx.fillRect(0, 0, 1280, 720);

  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#43a34e' : '#389147';
    ctx.fillRect(minX + i * stripe, minY, stripe, height);
  }

  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.strokeRect(minX, minY, width, height);

  ctx.beginPath();
  ctx.moveTo(cx, minY);
  ctx.lineTo(cx, maxY);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, 80, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.beginPath();
  ctx.arc(cx, cy, 4, 0, Math.PI * 2);
  ctx.fill();

  const boxWidth = 150;
  const boxHeight = 260;
  const areaWidth = 70;
  const areaHeight = 160;
  ctx.strokeRect(minX, cy - boxHeight / 2, boxWidth, boxHeight);
  ctx.strokeRect(maxX - boxWidth, cy - boxHeight / 2, boxWidth, boxHeight);
  ctx.strokeRect(minX, cy - areaHeight / 2, areaWidth, areaHeight);
  ctx.strokeRect(maxX - areaWidth, cy - areaHeight / 2, areaWidth, areaHeight);

  const spotInset = 105;
  ctx.beginPath();
  ctx.arc(minX + spotInset, cy, 90, -Math.PI / 3, Math.PI / 3);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(maxX - spotInset, cy, 90, (Math.PI * 2) / 3, (Math.PI * 4) / 3);
  ctx.stroke();

  const corner = 18;
  ctx.beginPath();
  ctx.arc(minX, minY, corner, 0, Math.PI / 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(maxX, minY, corner, Math.PI / 2, Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(maxX, maxY, corner, Math.PI, Math.PI * 1.5);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(minX, maxY, corner, Math.PI * 1.5, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#20242a';
  ctx.lineWidth = 5;
  ctx.strokeRect(minX - 6, minY - 6, width + 12, height + 12);

  netForGoal(ctx, minX, -1);
  netForGoal(ctx, maxX, 1);
}
const CROWD_COLORS = ['#ff9f43', '#0fb5ae', '#f5f0e6', '#e8413f', '#ffd32a', '#7b61ff'];

export class Crowd {
  constructor() {
    this.dots = [];
    this.excitement = 0;

    const stands = [
      { count: 105, x: (i) => 12 + ((i * 37) % 1256), y: (i) => 22 + ((i * 53) % 68) },
      { count: 105, x: (i) => 12 + ((i * 41) % 1256), y: (i) => 632 + ((i * 53) % 68) },
      { count: 105, x: (i) => 12 + ((i * 37) % 72), y: (i) => 22 + ((i * 47) % 676) },
      { count: 105, x: (i) => 1196 + ((i * 37) % 72), y: (i) => 22 + ((i * 47) % 676) }
    ];

    for (const stand of stands) {
      for (let i = 0; i < stand.count; i++) {
        const y = stand.y(i);
        this.dots.push({
          x: stand.x(i),
          baseY: y,
          color: CROWD_COLORS[i % CROWD_COLORS.length],
          phase: i * 0.7,
          arms: i % 11 === 0
        });
      }
    }
  }
  update(dt) {
    this.excitement = Math.max(0, this.excitement - 0.45 * dt);
  }

  celebrate() {
    this.excitement = 1;
  }

  draw(ctx, time) {
    const hype = this.excitement;
    for (const dot of this.dots) {
      const jump = hype > 0.05
        ? Math.abs(Math.sin(time * 9 + dot.phase)) * 11 * hype
        : Math.sin(time * 2 + dot.phase) * 1.6;
      const y = dot.baseY - jump;
      ctx.fillStyle = dot.color;
      ctx.beginPath();
      ctx.arc(dot.x, y, 3.5, 0, Math.PI * 2);
      ctx.fill();
      if (hype > 0.5 && dot.arms) {
        ctx.strokeStyle = dot.color;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(dot.x - 2.6, y - 2);
        ctx.lineTo(dot.x - 4.4, y - 8);
        ctx.moveTo(dot.x + 2.6, y - 2);
        ctx.lineTo(dot.x + 4.4, y - 8);
        ctx.stroke();
      }
    }
  }
}
