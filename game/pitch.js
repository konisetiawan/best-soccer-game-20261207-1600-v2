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

function drawGoal(ctx, leftEnd) {
  const x0 = leftEnd ? FIELD.minX - FIELD.goalDepth : FIELD.maxX;
  const x1 = leftEnd ? FIELD.minX : FIELD.maxX + FIELD.goalDepth;
  const y0 = FIELD.goalTop;
  const y1 = FIELD.goalBottom;

  ctx.fillStyle = 'rgba(235, 242, 222, 0.18)';
  ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 1;
  for (let x = x0 + 9; x < x1; x += 9) {
    ctx.beginPath();
    ctx.moveTo(x, y0);
    ctx.lineTo(x, y1);
    ctx.stroke();
  }
  for (let y = y0 + 9; y < y1; y += 9) {
    ctx.beginPath();
    ctx.moveTo(x0, y);
    ctx.lineTo(x1, y);
    ctx.stroke();
  }

  ctx.strokeStyle = '#65705f';
  ctx.lineWidth = 2;
  ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(leftEnd ? FIELD.minX : FIELD.maxX, y0);
  ctx.lineTo(leftEnd ? FIELD.minX : FIELD.maxX, y1);
  ctx.stroke();

  for (const y of [y0, y1]) {
    ctx.beginPath();
    ctx.arc(leftEnd ? FIELD.minX : FIELD.maxX, y, FIELD.postR, 0, Math.PI * 2);
    ctx.fillStyle = '#fffdf5';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#777b76';
    ctx.stroke();
  }
}

export function drawPitch(ctx, time) {
  ctx.fillStyle = '#2a2118';
  ctx.fillRect(0, 0, 1280, 720);

  const stripeWidth = (FIELD.maxX - FIELD.minX) / 12;
  for (let i = 0; i < 12; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? '#43a34e' : '#389147';
    ctx.fillRect(FIELD.minX + i * stripeWidth, FIELD.minY, stripeWidth + 0.5, FIELD.maxY - FIELD.minY);
  }

  drawGoal(ctx, true);
  drawGoal(ctx, false);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.lineWidth = 3;
  ctx.strokeRect(FIELD.minX, FIELD.minY, FIELD.maxX - FIELD.minX, FIELD.maxY - FIELD.minY);

  ctx.beginPath();
  ctx.moveTo(FIELD.cx, FIELD.minY);
  ctx.lineTo(FIELD.cx, FIELD.maxY);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(FIELD.cx, FIELD.cy, 80, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(FIELD.cx, FIELD.cy, 4, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
  ctx.fill();

  const boxTop = FIELD.cy - 130;
  const boxHeight = 260;
  const areaTop = FIELD.cy - 80;
  const areaHeight = 160;
  ctx.strokeRect(FIELD.minX, boxTop, 150, boxHeight);
  ctx.strokeRect(FIELD.maxX - 150, boxTop, 150, boxHeight);
  ctx.strokeRect(FIELD.minX, areaTop, 70, areaHeight);
  ctx.strokeRect(FIELD.maxX - 70, areaTop, 70, areaHeight);

  const leftSpotX = FIELD.minX + 105;
  const rightSpotX = FIELD.maxX - 105;
  for (const x of [leftSpotX, rightSpotX]) {
    ctx.beginPath();
    ctx.arc(x, FIELD.cy, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(leftSpotX, FIELD.cy, 90, -Math.PI / 3, Math.PI / 3);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(rightSpotX, FIELD.cy, 90, (2 * Math.PI) / 3, (4 * Math.PI) / 3);
  ctx.stroke();

  const cornerR = 18;
  const corners = [
    [FIELD.minX, FIELD.minY, 0, Math.PI / 2],
    [FIELD.maxX, FIELD.minY, Math.PI / 2, Math.PI],
    [FIELD.maxX, FIELD.maxY, Math.PI, (3 * Math.PI) / 2],
    [FIELD.minX, FIELD.maxY, (3 * Math.PI) / 2, Math.PI * 2],
  ];
  for (const [x, y, start, end] of corners) {
    ctx.beginPath();
    ctx.arc(x, y, cornerR, start, end);
    ctx.stroke();
  }

  ctx.strokeStyle = '#20242a';
  ctx.lineWidth = 5;
  ctx.strokeRect(FIELD.minX - 6, FIELD.minY - 6,
    FIELD.maxX - FIELD.minX + 12, FIELD.maxY - FIELD.minY + 12);
}

export class Crowd {
  constructor() {
    this.dots = [];
    this.excitement = 0;
    const colors = ['#ff9f43', '#0fb5ae', '#f5f0e6', '#e8413f', '#ffd32a', '#7b61ff'];
    const stands = [
      { x: 8, y: 18, width: 1264, height: 74, horizontal: true },
      { x: 8, y: 628, width: 1264, height: 74, horizontal: true },
      { x: 8, y: 110, width: 80, height: 500, horizontal: false },
      { x: 1192, y: 110, width: 80, height: 500, horizontal: false },
    ];

    for (const stand of stands) {
      for (let i = 0; i < 105; i += 1) {
        const x = stand.x + ((i * 37) % stand.width);
        const offsetY = (i * 53) % stand.height;
        const baseY = stand.horizontal ? stand.y + offsetY : stand.y + offsetY;
        this.dots.push({
          x,
          baseY,
          color: colors[i % colors.length],
          phase: i * 0.7,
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
    for (let i = 0; i < this.dots.length; i += 1) {
      const dot = this.dots[i];
      const jump = this.excitement > 0.05
        ? Math.abs(Math.sin(time * 9 + dot.phase)) * 11 * this.excitement
        : Math.sin(time * 2 + dot.phase) * 1.6;
      const y = dot.baseY - jump;

      ctx.beginPath();
      ctx.arc(dot.x, y, 3.5, 0, Math.PI * 2);
      ctx.fillStyle = dot.color;
      ctx.fill();

      if (this.excitement > 0.62 && i % 21 === 0) {
        ctx.strokeStyle = dot.color;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(dot.x - 2, y - 2);
        ctx.lineTo(dot.x - 5, y - 7);
        ctx.moveTo(dot.x + 2, y - 2);
        ctx.lineTo(dot.x + 5, y - 7);
        ctx.stroke();
      }
    }
  }
}
