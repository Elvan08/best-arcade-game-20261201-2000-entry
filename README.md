# VOIDPULSE — Harvest the Static

[![make.fun bounty](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Elvan08/best-arcade-game-20261201-2000-entry/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Elvan08/best-arcade-game-20261201-2000-entry/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

An original arcade game for the make.fun bounty
[**Make the best arcade game**](https://make.fun/bounty/best-arcade-game-20261201-2000).

The Hollow Circuit is drowning in static wraiths, and you are its last
Pulsekeeper. Your orb carries a pulse with one rule, learned in ten seconds:

- **Dash through a wraith while your charge ring is full to harvest it.**
- **Touch one while the ring is empty and it takes a life.**

Chain harvests inside a single dash to raise the combo multiplier, graze past
hungry wraiths for bonus points, crack the two-hit Wardens, and survive waves
that deal a thicker, faster field every time — hounds that hunt you, darts
that telegraph and lunge, wardens that lumber and split your ring's courage.

## Play

Serve `game/` with any static file server and open it in a desktop browser —
no build step, no network, everything is synthesized in the page:

```sh
node serve.ts   # then open http://localhost:8080
```

| Action | Keys |
| --- | --- |
| Move | WASD / arrow keys / hold the mouse |
| Dash | Space / Shift / click |
| Pause | P or Esc |
| Sound on/off | M |
| Start / restart | Enter |

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to the
  output and writes the dossier with the kit's vendored library.
- `game/` — the playable game, plain static files. Its source is split by job:
  `config.js` (tuning and palette), `random.js` (seeded deals), `input.js`,
  `audio.js` (WebAudio synth — no audio files), `world.js` (the simulation),
  `render.js` (sprites and screens), `shots.js` (screenshot scenes),
  `main.js` (the loop and screens).
- `screenshots/` — real renders of the game, staged by `game/src/shots.js`.
- `vendor/makefun-game.ts` — the make.fun kit library, unchanged.

MIT licensed — see `LICENSE`.
