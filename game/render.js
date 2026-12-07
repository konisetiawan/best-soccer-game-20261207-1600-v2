import { drawPitch } from './pitch.js';

const INK = '#171b22';
const GOLD = '#ffd43b';
const EMBER = '#E8590C';
const HERON = '#0B7285';
const TAU = Math.PI * 2;

function mmss(seconds) {
  const n = Math.max(0, Math.floor(seconds || 0));
  return `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;
}

function text(ctx, value, x, y, size, color, weight = 600, align = 'center') {
  ctx.font = `${weight} ${size}px Arial, Helvetica, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
}

function shade(ctx, alpha = 0.72) {
  ctx.fillStyle = `rgba(8,10,16,${alpha})`;
  ctx.fillRect(0, 0, 1280, 720);
}

function triangle(ctx, x, y, ux, uy, length, width) {
  const px = -uy, py = ux;
  ctx.beginPath();
  ctx.moveTo(x + ux * length, y + uy * length);
  ctx.lineTo(x - ux * length * 0.55 + px * width, y - uy * length * 0.55 + py * width);
  ctx.lineTo(x - ux * length * 0.55 - px * width, y - uy * length * 0.55 - py * width);
  ctx.closePath();
  ctx.fill();
}

function drawPlayer(ctx, p, active, time) {
  const ember = p.team === 'ember';
  const shirt = ember ? EMBER : HERON;
  const edge = ember ? '#9e3510' : '#064653';
  let fx = Number.isFinite(p.faceX) ? p.faceX : 1;
  let fy = Number.isFinite(p.faceY) ? p.faceY : 0;
  const facing = Math.hypot(fx, fy) || 1;
  fx /= facing; fy /= facing;

  ctx.save();
  ctx.fillStyle = 'rgba(12,15,20,0.34)';
  ctx.beginPath();
  ctx.ellipse(p.x + 1, p.y + 8, 15, 7, 0, 0, TAU);
  ctx.fill();

  if (active) {
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 18, 0, TAU);
    ctx.stroke();
  }

  ctx.fillStyle = shirt;
  ctx.strokeStyle = edge;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 13, 0, TAU);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(p.x + fx * 3, p.y + fy * 3, 4.5, 0, TAU);
  ctx.fill();

  ctx.fillStyle = '#fff';
  ctx.font = 'bold 11px Arial, Helvetica, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.number), p.x, p.y + 0.5);

  ctx.fillStyle = '#f8f4ec';
  triangle(ctx, p.x + fx * 11, p.y + fy * 11, fx, fy, 4, 2.5);

  const stamina = Math.max(0, Math.min(100, Number(p.stamina) || 0));
  const start = Math.PI / 2 - (200 * Math.PI / 180) / 2;
  const sweep = (200 * Math.PI / 180) * stamina / 100;
  const staminaColor = stamina > 50 ? '#51cf66' : stamina >= 25 ? '#fcc419' : '#fa5252';
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(10,14,20,0.7)';
  ctx.beginPath();
  ctx.arc(p.x, p.y, 17, start, start + 200 * Math.PI / 180);
  ctx.stroke();
  ctx.strokeStyle = staminaColor;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 17, start, start + sweep);
  ctx.stroke();

  if (active) {
    const bob = Math.sin(time * 5) * 3;
    ctx.fillStyle = GOLD;
    triangle(ctx, p.x, p.y - 27 + bob, 0, -1, 6, 5);
  }
  ctx.restore();
}

function drawHud(ctx, g) {
  ctx.save();
  ctx.fillStyle = 'rgba(10,14,20,0.88)';
  ctx.beginPath();
  ctx.roundRect(290, 14, 700, 50, 12);
  ctx.fill();

  ctx.fillStyle = EMBER;
  ctx.fillRect(318, 29, 16, 16);
  text(ctx, 'EMB', 345, 37, 26, '#fff', 700, 'left');
  ctx.fillStyle = HERON;
  ctx.fillRect(486, 29, 16, 16);
  text(ctx, 'HAR', 513, 37, 26, '#fff', 700, 'left');
  text(ctx, `${g.scoreEmber} – ${g.scoreHeron}`, 650, 38, 28, '#fff', 700);
  text(ctx, mmss(g.clockSeconds), 802, 38, 24, '#fff', 700);
  text(ctx, g.half === 2 ? '2ND HALF' : '1ST HALF', 920, 38, 15, '#fcc66b', 700);

  text(ctx, 'Move: WASD · Shoot: Space (hold to charge) · Pass: X / Click · Sprint: Shift',
    640, 706, 14, 'rgba(255,255,255,0.75)', 500);
  ctx.restore();
}

function drawTitle(ctx, g) {
  shade(ctx);
  text(ctx, 'EMBERFIELD', 640, 205, 64, GOLD, 800);
  text(ctx, 'a golden-hour street soccer match', 640, 263, 22, '#fff', 500);
  text(ctx, 'Ember Foxes vs Harbor Herons — 5-a-side', 640, 322, 24, '#fff', 600);
  text(ctx, 'WASD move · Space shoot · X pass · Shift sprint', 640, 389, 18, '#f1eee8', 500);
  text(ctx, 'First to the final whistle — 2 halves of 90 seconds', 640, 427, 18, '#f1eee8', 500);
  const pulse = 0.76 + 0.24 * (0.5 + 0.5 * Math.sin(g.time * 3.2));
  ctx.save();
  ctx.globalAlpha = pulse;
  text(ctx, 'Press Enter to kick off', 640, 503, 22, '#ffc857', 700);
  ctx.restore();
}

function drawHalftime(ctx, g) {
  shade(ctx);
  text(ctx, 'HALFTIME', 640, 259, 56, '#fff', 800);
  text(ctx, `EMB ${g.scoreEmber} – ${g.scoreHeron} HAR`, 640, 347, 40, '#fff', 700);
  text(ctx, 'Press Enter for the second half', 640, 428, 20, '#ffc857', 700);
}

function drawGoal(ctx, g) {
  const elapsed = Math.max(0, g.time - (g.banner?.t0 || 0));
  const colors = [GOLD, '#ff922b', HERON, '#fff', '#fa5252'];
  ctx.save();
  for (let i = 0; i < 90; i++) {
    const x = (i * 97) % 1280;
    const speed = 60 + (i * 13) % 140;
    const y = (i * 47 + elapsed * speed) % 790 - 35;
    ctx.fillStyle = colors[i % colors.length];
    ctx.fillRect(x, y, 7 + (i % 4), 9 + (i % 5));
  }
  ctx.lineJoin = 'round';
  ctx.lineWidth = 6;
  ctx.strokeStyle = 'rgba(28,25,18,0.86)';
  ctx.font = 'bold 76px Arial, Helvetica, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.strokeText('GOAL!', 640, 290);
  ctx.fillStyle = GOLD;
  ctx.fillText('GOAL!', 640, 290);
  text(ctx, g.banner?.sub || '', 640, 357, 26, '#fff', 700);
  ctx.restore();
}

function drawFulltime(ctx, g) {
  shade(ctx);
  text(ctx, 'FULL TIME', 640, 98, 60, GOLD, 800);
  text(ctx, `EMB ${g.scoreEmber} – ${g.scoreHeron} HAR`, 640, 165, 44, '#fff', 700);

  const scorers = Array.isArray(g.scorers) ? g.scorers : [];
  const visible = scorers.slice(-9);
  visible.forEach((scorer, i) => {
    const stamp = typeof scorer.time === 'number' ? mmss(scorer.time) : String(scorer.time ?? '00:00');
    const side = scorer.team === 'ember' ? 'EMB' : 'HAR';
    text(ctx, `${stamp} — ${scorer.name} (${side})`, 640, 224 + i * 34, 20, '#f6f4ef', 500);
  });

  let result = 'A hard-fought draw at Emberfield!';
  if (g.scoreEmber > g.scoreHeron) result = 'Ember Foxes win the Emberfield Cup!';
  if (g.scoreHeron > g.scoreEmber) result = 'Harbor Herons win the Emberfield Cup!';
  text(ctx, result, 640, 584, 24, '#fff', 700);
  text(ctx, 'Press R to play again', 640, 644, 20, '#ffc857', 700);
}

function drawPause(ctx) {
  shade(ctx, 0.68);
  text(ctx, 'Paused — press P to resume', 640, 360, 36, '#fff', 700);
}

export function render(ctx, g) {
  drawPitch(ctx, g.time);
  g.crowd.draw(ctx, g.time);
  for (const player of g.players) {
    drawPlayer(ctx, player, player === g.active, g.time);
  }
  g.ball.draw(ctx);
  drawHud(ctx, g);

  if (g.phase === 'title') drawTitle(ctx, g);
  else if (g.phase === 'goal' && g.banner) drawGoal(ctx, g);
  else if (g.phase === 'halftime') drawHalftime(ctx, g);
  else if (g.phase === 'fulltime') drawFulltime(ctx, g);
  else if (g.phase === 'paused') drawPause(ctx);
}
