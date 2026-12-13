# Lantern Tide

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/zymphotography/lantern-tide-01/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/zymphotography/lantern-tide-01/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

One lake, one day, twelve kinds of trouble. Fish from dawn to dusk under
the paper lanterns, fill the day's coin quota, and mind the thing that
feeds in the deep channel after dark. A complete fishing game in static
files — no build step, no network, open it and play — entered for
make.fun's **Make the best fishing game** bounty ($100, 50 places paid).

## Run it

```sh
node serve.ts
```

then open http://localhost:8080 — or open `game/index.html` directly.

## How to play

- **Cast:** hold `SPACE` (or the mouse) to charge, release to throw.
  Near casts reach the shallows, far casts the deep water; wind drifts
  the bobber. Keys `1–3` move between Reed Shallows, Lantern Dock and
  the Deep Channel — each spot, zone and hour feeds different fish.
- **Strike:** nibbles are only a taste. Press when the bobber plunges
  and the `!` shows; a perfect hook tires the fish and pays a bonus.
- **Fight:** hold to reel, release to give line. Keep tension in the
  green sweet zone to drain the fish; when it telegraphs a run, ease
  off or the line snaps in the red — but too much slack slips the hook.
- **The day:** 06:00 to 20:00. Every catch is weighed, sold and logged;
  meet the coin quota by dusk for a better grade, then fish tomorrow
  against a bigger one. Eels and koi keep golden-hour appointments;
  the Dusk Leviathan only feeds at dusk, far out, in the deep.
- **Shop & log:** `B` buys rods, line and lures that change the fight;
  `L` opens the species log. `M` mutes, `P` pauses. `?seed=7` replays
  the same lake.

## Structure

- `game/src/species.js` — spots, the twelve species, gear, the day's hours
- `game/src/engine.js` — cast, bite, tension fight, economy (no drawing)
- `game/src/scene.js` — sky by the hour, water, dock, angler, fish painter
- `game/src/panels.js` — HUD, tension meter, catch card, shop, log, settlement
- `game/src/audio.js` — synthesized WebAudio sound, no audio files
- `game/src/main.js` — input, frame loop, staged screenshot scenes
- `main.ts` — hands `game/` + `screenshots/` to the grader with a dossier

---

<sub>Entered on [make.fun](https://make.fun/?ref=fptfxdyj&utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
