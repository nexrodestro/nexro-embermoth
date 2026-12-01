[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/nexrodestro/nexro-embermoth/rank.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/nexrodestro/nexro-embermoth/reward.svg)](https://make.fun/c/best-arcade-game-20261201-2000)

# Glowmoth

An original night-garden arcade game, built for the make.fun competition
[Make the best arcade game](https://make.fun/c/best-arcade-game-20261201-2000).
You are a glowmoth. Fly the dark garden, eat glowing pollen, dodge the
thorn-bats that patrol in sine waves, chain one colour of pollen for a
streak multiplier up to x5, and risk a dive for the rare golden moonpetal —
worth 100 times the multiplier, usually drifting close to a bat. Three
lives; a hit costs one and leaves the moth flashing and briefly
invulnerable. Every ten pollen raises the wave: more bats, faster patrols,
faster pollen.

## How to play

Open `game/index.html` in desktop Chrome (or serve `game/` with any static
server, e.g. `node serve.ts` then http://localhost:8080). No network, no
build step, no files outside `game/`.

- **Arrows / WASD** or **mouse** — fly (steer toward the pointer)
- **Space** — dash (short cooldown, shown as a bar under the lives)
- **P** — pause · **M** — mute · **R** — restart instantly
- **Space** on the title or game-over screen — play / play again

Score sits at the top centre with the best beneath it, lives as moth icons
at the top left, the wave at the top right. Game over shows the final score
large. Sound is a small WebAudio synth (pluck, petal chord, hit thud,
quiet pad) and starts only after the first gesture.

## Files

| File | Job |
| --- | --- |
| `game/index.html` | The page: full-window canvas, status line, one module script |
| `game/src/config.js` | Tuning numbers, palette, wave table, key bindings |
| `game/src/random.js` | Seeded random generator (mulberry32) |
| `game/src/audio.js` | Synth sound effects and the quiet pad, mute control |
| `game/src/world.js` | Entities, spawning, movement, collisions, scoring, streaks, waves, lives, dash |
| `game/src/input.js` | Keyboard, mouse steering, dash, pause and mute keys |
| `game/src/art.js` | Background, moon, hills, flowers, fireflies, moth, bats, pollen, petals, particles |
| `game/src/render.js` | HUD (score, lives, wave, best) and the four screens |
| `game/src/shots.js` | Screenshot staging through real play |
| `game/src/main.js` | Boot, fixed-step loop, state machine, screenshot mode |
| `main.ts` | Hand-in program: copies `game/` + `screenshots/`, writes `dossier.json` |
| `serve.ts` | Local static server for play-testing |
| `vendor/makefun-game.ts` | The kit's dossier library, unchanged |

## Screenshots

Four staged renders of the game's own code (`screenshots/`, 1280×480):
title over the living garden, mid-play in wave 2 with a streak running, a
wave-4 surge with a golden moonpetal on screen, and game over with the
final score. Each is staged by playing the real rules forward with the
autopilot in `game/src/shots.js` (`?shot=start|play|surge|end&seed=7`).

## License

MIT — see `LICENSE`.
