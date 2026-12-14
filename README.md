# Dawncatch Cove

[![make.fun](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/c/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/viseweb3/dawncatch-cove-makefun-20261213/rank.svg)](https://make.fun/c/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/viseweb3/dawncatch-cove-makefun-20261213/reward.svg)](https://make.fun/c/best-fishing-game-20261213-1200)

One dock, three spots, a whole day of fish. **Dawncatch Cove** is a complete
fishing game in the browser: cast into the golden feeding ring, ignore the
nibble fake-outs, strike on the plunge, then fight the fish on a tension
meter — reel in the green, ease off the red, lean against its pull. Every
catch is counted, weighed, logged and paid; at dusk the day is worth what
the log says, and the dockside shop turns coins into a better rod, line,
bait and lantern for tomorrow's quota.

![Fighting a Crown Bass at dusk](screenshots/1-fight.jpg)

## How to play

- **1 / 2 / 3** or click the tabs — choose a spot: Reed Shallows (fast,
  small), Kelp Drop (bigger mouths), Lantern Deep (slow, strange, valuable).
  Dawn wakes the shallows, midday the kelp, dusk the deep.
- **Hold SPACE / mouse** to charge the cast (the white tick is the feeding
  ring), **release** to throw. Landing in the ring means faster, better bites.
- **Wait.** A shadow circles your bobber. Small dips are nibbles — striking
  then scares the fish away. The plunge and the **!** are the real bite:
  press SPACE / click at once.
- **Fight:** hold to reel, release to ease. Tension in the green gains line;
  red snaps it, slack lets the fish shake free. It telegraphs its runs —
  ease off, and lean **A / D** against the sideways pull. Leaps spike the
  tension if you keep winding.
- **L** — catch log + shop (the day clock pauses). **H** help, **P** pause,
  **M** mute. Beat the daily coin quota before the light goes.

Thirteen original species from Glass Minnow to the Gilded Arowana, each with
its own pattern, weight range, fight and price; four gear ladders with three
upgrades each; a dawn-to-dusk day whose light, spots and fish all change
with the hour. All art is canvas paths and all sound is synthesized
WebAudio — no assets, no network.

## Run it

Static files, no build step:

```sh
node serve.ts          # serves game/ at http://localhost:8080
```

or open `game/index.html` from any static server. Screenshot scenes are
built in: `?shot=title|cast|fight|log&seed=1`.

## Layout

- `game/index.html` — the page; `game/src/` holds the game, one job per file:
  `main.js` (state machine and the fishing), `species.js` (fish, spots, gear),
  `art.js` (sky, water, dock, every fish), `hud.js` (meters, log, shop),
  `audio.js` (synthesized sound), `rng.js` (seeded randomness),
  `shots.js` (deterministic screenshot scenes).
- `main.ts` — hands the entry in: copies `game/` and `screenshots/` to the
  output and writes `dossier.json` with `vendor/makefun-game.ts`.
- `screenshots/` — four real renders of the game; the first is the cover.

## License

MIT — see [LICENSE](LICENSE).
