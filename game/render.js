import { drawPitch } from './pitch.js';

const FIELD = {
  minX: 100, maxX: 1180, minY: 110, maxY: 610,
  goalTop: 300, goalBottom: 420, goalDepth: 26, postR: 6,
  cx: 640, cy: 360,
};

const SANS = '"Segoe UI", "Helvetica Neue", Arial, sans-serif';
const TEAM = {
  ember: { shirt: '#E8590C', outline: '#8a3404' },
  heron: { shirt: '#0B7285', outline: '#064a58' },
};
const CONFETTI = ['#ffd43b', '#f76707', '#0ca678', '#ffffff', '#fa5252'];

function mmss(seconds) {
  const total = Math.max(0, Math.floor(seconds || 0));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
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

function text(ctx, value, x, y, font, color, align = 'center', baseline = 'middle') {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.fillText(value, x, y);
}

function outlineText(ctx, value, x, y, font, fill, stroke, width) {
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.strokeText(value, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(value, x, y);
}

function dim(ctx, alpha) {
  ctx.save();
  ctx.fillStyle = `rgba(8,10,16,${alpha})`;
  ctx.fillRect(0, 0, 1280, 720);
  ctx.restore();
}
const FSTACK = 'system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';

function drawPlayer(ctx, p, time, active) {
  const fill = p.team === 'ember' ? '#E8590C' : '#0B7285';
  const edge = p.team === 'ember' ? '#7a2c06' : '#063d45';
  const d = Math.hypot(p.faceX, p.faceY) || 1;
  const fx = p.faceX / d, fy = p.faceY / d;
  const frac = Math.max(0, Math.min(1, p.stamina / 100));
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath();
  ctx.ellipse(p.x + 3, p.y + 7, 14, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.strokeStyle = frac > 0.5 ? '#51cf66' : frac > 0.25 ? '#fcc419' : '#fa5252';
  ctx.beginPath();
  ctx.arc(p.x, p.y, 17, -Math.PI / 18, -Math.PI / 18 + ((Math.PI * 10) / 9) * frac);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(p.x, p.y, 13, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = edge;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(p.x + fx * 3, p.y + fy * 3, 4.5, 0, Math.PI * 2);
  ctx.fillStyle = '#f2c89b';
  ctx.fill();
  const bx = p.x + fx * 12, by = p.y + fy * 12;
  ctx.beginPath();
  ctx.moveTo(bx + fx * 7, by + fy * 7);
  ctx.lineTo(bx - fy * 4, by + fx * 4);
  ctx.lineTo(bx + fy * 4, by - fx * 4);
  ctx.closePath();
  ctx.fillStyle = '#fff3e0';
  ctx.fill();
  ctx.font = '700 11px ' + FSTACK;
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.number), p.x, p.y + 0.5);
  if (active) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 18, 0, Math.PI * 2);
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#ffd43b';
    ctx.stroke();
    const ay = p.y - 30 + Math.sin(time * 6) * 3;
    ctx.beginPath();
    ctx.moveTo(p.x, ay + 9);
    ctx.lineTo(p.x - 8, ay - 5);
    ctx.lineTo(p.x + 8, ay - 5);
    ctx.closePath();
    ctx.fillStyle = '#ffd43b';
    ctx.fill();
  }
  ctx.restore();
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function label(ctx, str, x, y, size, weight, colour, align = 'center') {
  ctx.font = `${weight} ${size}px ${FSTACK}`;
  ctx.fillStyle = colour;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function bigText(ctx, str, x, y, size, colour) {
  ctx.font = `900 ${size}px ${FSTACK}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(5, size * 0.13);
  ctx.strokeStyle = 'rgba(12,8,2,0.9)';
  ctx.strokeText(str, x, y);
  ctx.fillStyle = colour;
  ctx.fillText(str, x, y);
}

function drawHUD(ctx, g) {
  rr(ctx, 280, 14, 720, 44, 14);
  ctx.fillStyle = 'rgba(10,14,20,0.88)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 1;
  ctx.stroke();

  rr(ctx, 300, 29, 13, 13, 3);
  ctx.fillStyle = '#E8590C';
  ctx.fill();
  label(ctx, 'EMB', 320, 37, 26, '800', '#ffffff', 'left');

  rr(ctx, 404, 29, 13, 13, 3);
  ctx.fillStyle = '#0B7285';
  ctx.fill();
  label(ctx, 'HAR', 424, 37, 26, '800', '#ffffff', 'left');

  label(ctx, `${g.scoreEmber} – ${g.scoreHeron}`, 640, 37, 28, '800', '#ffffff');
  label(ctx, mmss(g.clockSeconds), 748, 37, 24, '700', '#ffffff', 'left');
  label(ctx, g.half === 1 ? '1ST HALF' : '2ND HALF', 862, 37, 15, '800', '#ffd43b', 'left');

  label(ctx, 'Move: WASD · Shoot: Space (hold to charge) · Pass: X / Click · Sprint: Shift', 640, 712, 14, '500', 'rgba(255,255,255,0.75)');
}

function drawGoalBanner(ctx, g) {
  const t = Math.max(0, g.time - g.banner.t0);
  const pal = ['#ffd43b', '#f76707', '#20c997', '#ffffff', '#fa5252'];
  for (let i = 0; i < 90; i++) {
    const x = (i * 97) % 1280;
    const speed = 60 + ((i * 13) % 140);
    const y = ((i * 53 + t * speed) % 760) - 20;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(t * (1 + (i % 5) * 0.4) + i);
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = pal[i % pal.length];
    ctx.fillRect(-3, -6, 6, 12);
    ctx.restore();
  }
  bigText(ctx, 'GOAL!', 640, 300, 76, '#ffd43b');
  label(ctx, g.banner.sub || '', 640, 372, 26, '800', '#ffffff');
}

function dimScreen(ctx, alpha) {
  ctx.save();
  ctx.fillStyle = `rgba(8,10,16,${alpha})`;
  ctx.fillRect(0, 0, 1280, 720);
  ctx.restore();
}

function centreText(ctx, str, y, size, weight, colour) {
  label(ctx, str, 640, y, size, weight, colour, 'center');
}

function drawTitle(ctx, g) {
  dimScreen(ctx, 0.72);
  centreText(ctx, 'EMBERFIELD', 235, 64, 900, '#ffd43b');
  centreText(ctx, 'a golden-hour street soccer match', 292, 22, 600, '#ffffff');
  centreText(ctx, 'Ember Foxes vs Harbor Herons — 5-a-side', 338, 24, 700, '#ffffff');
  centreText(ctx, 'WASD move · Space shoot · X pass · Shift sprint', 392, 18, 500, 'rgba(255,255,255,0.86)');
  centreText(ctx, 'First to the final whistle — 2 halves of 90 seconds', 426, 18, 500, 'rgba(255,255,255,0.80)');
  ctx.save();
  ctx.globalAlpha = 0.65 + 0.35 * Math.sin(g.time * 3);
  centreText(ctx, 'Press Enter to kick off', 500, 22, 800, '#ffd43b');
  ctx.restore();
}

function drawHalftime(ctx, g) {
  dimScreen(ctx, 0.62);
  centreText(ctx, 'HALFTIME', 260, 56, 900, '#ffffff');
  centreText(ctx, `EMB ${g.scoreEmber} – ${g.scoreHeron} HAR`, 330, 40, 800, '#ffffff');
  ctx.save();
  ctx.globalAlpha = 0.65 + 0.35 * Math.sin(g.time * 3);
  centreText(ctx, 'Press Enter for the second half', 400, 20, 700, '#ffd43b');
  ctx.restore();
}
function drawFulltime(ctx, g) {
  dimScreen(ctx, 0.72);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = '#ffd43b';
  ctx.font = `bold 60px ${SANS}`;
  ctx.fillText('FULL TIME', 640, 120);

  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 44px ${SANS}`;
  ctx.fillText(`EMB ${g.scoreEmber} – ${g.scoreHeron} HAR`, 640, 188);

  ctx.font = `bold 18px ${SANS}`;
  const scorers = (g.scorers || []).slice(0, 8);
  scorers.forEach((s, i) => {
    const when = typeof s.time === 'number' ? mmss(s.time) : String(s.time);
    const team = String(s.team || '').toUpperCase();
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.94)' : 'rgba(255,255,255,0.78)';
    ctx.fillText(`${when} — ${s.name} (${team})`, 640, 248 + i * 30);
  });

  ctx.fillStyle = '#ffffff';
  ctx.font = `24px ${SANS}`;
  let result = 'A hard-fought draw at Emberfield!';
  if (g.scoreEmber > g.scoreHeron) result = 'Ember Foxes win the Emberfield Cup!';
  else if (g.scoreHeron > g.scoreEmber) result = 'Harbor Herons win the Emberfield Cup!';
  ctx.fillText(result, 640, 560);

  ctx.globalAlpha = 0.7 + 0.3 * Math.sin(g.time * 4);
  ctx.fillStyle = '#ffd43b';
  ctx.font = `20px ${SANS}`;
  ctx.fillText('Press R to play again', 640, 608);
  ctx.restore();
}
function drawPause(ctx) {
  dimScreen(ctx, 0.55);
  ctx.save();
  ctx.font = `bold 36px ${SANS}`;
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Paused — press P to resume', 640, 360);
  ctx.restore();
}

export function render(ctx, g) {
  ctx.save();
  drawPitch(ctx, g.time);
  g.crowd.draw(ctx, g.time);
  for (const p of g.players) drawPlayer(ctx, p, g.time, p === g.active);
  g.ball.draw(ctx);
  drawHUD(ctx, g);
  if (g.phase === 'title') drawTitle(ctx, g);
  else if (g.phase === 'goal' && g.banner) drawGoalBanner(ctx, g);
  else if (g.phase === 'halftime') drawHalftime(ctx, g);
  else if (g.phase === 'fulltime') drawFulltime(ctx, g);
  else if (g.phase === 'paused') drawPause(ctx);
  ctx.restore();
}
