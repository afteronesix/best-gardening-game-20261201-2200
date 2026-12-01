# VERDANT VALE — A Year in the Garden

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/afteronesix/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/afteronesix/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

A cozy gardening game built for the make.fun [best-gardening-game-20261201-2200](https://make.fun/bounty/best-gardening-game-20261201-2200) bounty ($100). You are the gardener of Verdant Vale: sow seeds in four raised beds, keep the soil moist with your watering can, watch crops grow through seed, sprout and leafy stages, harvest them into your basket, sell the produce and fill customer orders — all across one full year of spring, summer, autumn and winter. Earn 600 coins before the year ends to become Master Gardener.

## Play

Open `game/index.html` in a desktop browser — no build step, no network. Or serve the folder:

```sh
python3 -m http.server 8080 --directory game
# then open http://localhost:8080
```

## How to play

- **Plant** — pick a seed in the Seed Shop, then click a garden plot (or walk up and press Space).
- **Water** — crops only grow in moist soil. Thirsty plots show a droplet; soak them with the can.
- **Harvest** — ripe crops glow and say RIPE. Pick them into the basket, then sell the basket for coins.
- **Orders** — neighbours ask for produce and pay well above shop price. Deliver from the basket.
- **Seasons** — each season lasts 7 days and favours different crops. Out-of-season crops wither when the season turns, so plan the beds ahead.

Crops: Turnip and Carrot for spring, Tomato and Sunflower for summer, Pumpkin for autumn, hardy Kale for the snow.

## Controls

| Input | Action |
|---|---|
| WASD / Arrow keys | Walk |
| Mouse click | Use tool on a plot / press panel buttons |
| 1–4 | Plant · Water · Harvest · Clear |
| Q | Cycle seed |
| Space / E | Use tool on nearest plot |
| B | Sell basket |
| P / Esc | Pause |
| M | Mute |
| Enter | Start / play again |

## Layout

- `game/` — the game itself: `index.html` plus ES modules in `game/src/` (`config`, `world`, `render`, `input`, `audio`, `shots`, `main`). Vanilla canvas, no libraries, every sound synthesized with WebAudio.
- `main.ts` + `vendor/makefun-game.ts` — the make.fun hand-in program: copies `game/` and `screenshots/` to `/output` and writes the dossier.
- `screenshots/` — renders of the game (spring cover, title, autumn, year-end summary).

Screenshot scenes: `?shot=cover`, `?shot=title`, `?shot=autumn`, `?shot=yearend`. A headless self-test lives at `?test=1`.
