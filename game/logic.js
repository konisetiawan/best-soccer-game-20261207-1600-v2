import { FIELD, kickoff, startMatch } from './state.js';
import { updatePlay } from './play.js';

const FULL_TIME = 180;
const HALF_TIME = 90;

function mirrorPlayers(players) {
  const axis = FIELD.cx * 2;
  for (const player of players) {
    player.x = axis - player.x;
    player.homeX = axis - player.homeX;
  }
}

export function updateGame(g, input, sound, dt) {
  const events = [];

  if (g.phase === 'title') {
    if (input.justPressed('Enter')) startMatch(g, sound);
    return;
  }

  if (g.phase === 'play') {
    updatePlay(g, input, sound, dt);
    return;
  }

  if (g.phase === 'paused') {
    if (input.justPressed('KeyP') || input.justPressed('Escape')) g.phase = 'play';
    return;
  }
  if (g.phase === 'goal') {
    g.goalT -= dt;
    g.crowd.update(dt);
    g.ball.update(dt, FIELD, g.players, events);
    if (g.goalT <= 0) {
      if (g.clockSeconds >= FULL_TIME) {
        g.phase = 'fulltime';
        sound.whistle();
      } else if (g.clockSeconds >= HALF_TIME && g.half === 1) {
        g.phase = 'halftime';
        sound.whistle();
      } else {
        kickoff(g, g.concedingTeam);
        g.phase = 'play';
      }
    }
    return;
  }

  if (g.phase === 'halftime') {
    if (input.justPressed('Enter')) {
      g.half = 2;
      g.dirEmber = -1;
      mirrorPlayers(g.players);
      kickoff(g, g.concedingTeam);
      g.phase = 'play';
      sound.whistle();
    }
    return;
  }

  if (g.phase === 'fulltime') {
    if (input.justPressed('KeyR')) startMatch(g, sound);
    return;
  }
}
