# Emberfield — a golden-hour street soccer match

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/konisetiawan/best-soccer-game-20261207-1600-v2/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/konisetiawan/best-soccer-game-20261207-1600-v2/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

Emberfield is a top-down 5v5 street soccer match at golden hour, with the Ember Foxes facing the Harbor Herons on a warm asphalt pitch. You pass, press, shoot, and watch your stamina as the light fades; a hard shot lifts the ball off the ground so it can clear a sliding defender. The crowd swells with every goal, and the game is played as two 90-second halves. Everything is drawn and sounded with Canvas 2D and WebAudio, using no external assets.

## Run it

Serve the game over local HTTP so the browser can load and play it cleanly:

```bash
python3 -m http.server 8080 --directory game
```

Then open http://localhost:8080 (or run `xdg-open http://localhost:8080`).

To build the competition output:

```bash
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
