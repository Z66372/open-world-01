# Emberwick Vale — The Five Beacons

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/Z66372/open-world-01/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/Z66372/open-world-01/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

One hand-painted valley, five dark beacons. You are Pip, the
courier of Bramblewick Village, sent by Elder Maren to relight the
beacons in order — Millbrook Windmill, Pinewatch Tower,
Stonebridge over the River Liss, the Sunpetal Fields shrine, and
finally the Auroraspire Lighthouse above Mirrormere Lake.

Cross the world **on foot or by cart**: walk the pine woods and
crop fields, or board the striped courier cart and drive the east
road over Stonebridge (the only dry crossing — water and stone
always win). Golden guide-motes stream along the road to the next
beacon, a compass ribbon and minimap keep you oriented, and the
full parchment map (**M**) shows the route, every landmark and
your waypoint pins. Talk to the miller, the fisher, the farmer and
the lightkeeper, gather 12 drifting starpetals, and watch each
beacon answer with a pillar of light.

Built for the make.fun best-open-world-game bounty:
https://make.fun/bounty/best-open-world-game-20261224-0000

## Playing

Plain static files — no build step, no network, no account:

- Open `game/index.html` in a desktop browser, straight off disk.
- Or serve the folder: `node serve.ts`, then open the printed address.

## Controls

| Input | What it does |
| --- | --- |
| `W A S D` / arrow keys | Walk the vale; in the cart, throttle / brake / steer |
| `Shift` (hold) | Sprint, while stamina lasts |
| `E` / `Space` | Talk, relight a beacon, board or leave the cart |
| `M` | Full map — route, landmarks, beacons (click to pin a waypoint) |
| Mouse click | Pin a waypoint in the world, minimap or map; press buttons |
| `P` / `Esc` | Pause |
| `H` / `N` / `R` | Help / sound on-off / restart the journey |
| `Enter` | Begin; keep exploring after the finale |

The HUD keeps the current task, its distance, the five beacon
flames, starpetals, a compass and a minimap in view at all times.
Your best lighting time is remembered between visits.

## What's in the repo

- `game/` — the game: `index.html` plus `src/` modules (world
  geography and collision, procedurally painted valley and
  travellers, synthesised WebAudio tune and effects, quest /
  driving / HUD / map logic). Offline, zero network requests, no
  libraries, no image or audio files — every pixel and sound is
  generated.
- `screenshots/` — four stills: Bramblewick Village with the task
  HUD, the full parchment map, driving the cart over Stonebridge,
  and the lit-vale finale at Auroraspire.
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to
  the output directory and writes `dossier.json` beside them
  (`MAKEFUN_OUTPUT_DIR=out node main.ts` to try it locally).
- `serve.ts` — the tiny local server above.
- `vendor/` — the bounty's dossier builder, used by `main.ts`.
- `shots.json` — which in-game views the screenshots were taken from.
- `LICENSE` — MIT.

See you under the beacons. ✦
