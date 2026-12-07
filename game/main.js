import { Input } from './input.js';
import { Ball } from './ball.js';
import { createTeams } from './players.js';
import { FIELD, Crowd } from './pitch.js';
import { render } from './render.js';
import { Sound } from './sound.js';
import { createState } from './state.js';
import { updateGame } from './logic.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = new Input(canvas);
const sound = new Sound();
const teams = createTeams();
const players = [...teams.ember, ...teams.heron];
const ball = new Ball(FIELD.cx, FIELD.cy);
const crowd = new Crowd();
const g = createState(players, ball, crowd);
let unlocked = false;
let last = 0;
function frame(t) {
  const dt = last === 0 ? 0.016 : Math.min(0.033, (t - last) / 1000);
  last = t;
  g.time += dt;

  if (!unlocked && (input.justPressed('Enter') || input.justPressed('Space'))) {
    sound.unlock();
    unlocked = true;
  }

  updateGame(g, input, sound, dt);
  render(ctx, g);
  input.endFrame();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
window.__emberfield = {
  state: () => ({
    phase: g.phase,
    scoreEmber: g.scoreEmber,
    scoreHeron: g.scoreHeron,
    clockSeconds: g.clockSeconds,
    ball: { x: ball.x, y: ball.y, z: ball.z, speed: Math.hypot(ball.vx, ball.vy) },
  }),
  debugSet: (o) => {
    if (o.scoreEmber != null) g.scoreEmber = o.scoreEmber;
    if (o.scoreHeron != null) g.scoreHeron = o.scoreHeron;
    if (o.clockSeconds != null) g.clockSeconds = o.clockSeconds;
    if (o.phase) {
      g.phase = o.phase;
      if (o.phase === 'goal') {
        g.banner = { text: 'GOAL!', sub: 'Blaze scores for Ember Foxes', t0: g.time };
        g.goalT = 2.5;
        crowd.celebrate();
      }
      if (o.phase === 'fulltime' && g.scorers.length === 0) {
        g.scorers = [
          { time: '00:47', name: 'Blaze', team: 'ember' },
          { time: '01:32', name: 'Gull', team: 'heron' },
          { time: '02:41', name: 'Blaze', team: 'ember' },
        ];
      }
    }
  },
};
