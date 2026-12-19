# EMBER POST — Last Mail Plane of the Dusk Archipelago

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/sichyo03/makefun-ember-post-flight/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/sichyo03/makefun-ember-post-flight/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

You fly the last mail plane of a dusk archipelago. Thread glowing rings for
fuel and points, drop cargo crates on lit villages, make a low rescue pass at
the lighthouse in a storm — then decide: **push for the next ring, or land to
bank your sortie score before fuel and hull run out.** A crash loses every
unbanked point.

## The game

- **6 sorties, 36 rings, 3 mission verbs** — Ring Run ×2, Cargo Drop ×2
  (Space releases a crate; score by distance to the village zone),
  Storm Rescue ×1 (low, slow lighthouse pass in rain and 28 kt wind),
  and a Dusk Final precision landing in crosswind.
- **Clean speed window** — pass a ring at **90–140 kt** for CLEAN ×2
  (+300 pts, +6 fuel). Outside the window pays less; clipping a ring
  costs 8 hull. A live speed-window indicator shows the green zone.
- **Real flight feel** — throttle discipline with speed lag, energy trade
  (climb bleeds speed, dive buys it back), stall below 62 kt with nose drop
  and shake, overspeed shake above 190 kt, banked turns, wind drift and
  gusts with a crosswind readout, smoke trail when hull drops under 50%.
- **Push vs land** — under 25 fuel a banner offers the choice with your
  exact unbanked points. Landing banks the score with a grade (S/A/B/C)
  from touchdown sink rate and centreline offset, numbers shown in the
  debrief. Crash screens name the cause with its numbers.
- **Cockpit** — lit instrument panel with altimeter, airspeed, compass and
  attitude dials, big HUD readouts (ALT / SPD / HDG / FUEL / HULL /
  throttle), compass strip, objective banner with bearing and distance,
  and a minimap.
- **Synthesized audio** — WebAudio engine hum follows the throttle, wind
  rises with airspeed, ring chimes, cargo thuds, stall warning. No audio
  files; starts on first input, `M` mutes.
- **Accessibility** — high-contrast HUD toggle and reduced-shake toggle on
  the sortie board; rings carry triangle markers as well as colour.
- Stars per sortie and banked totals persist between visits.

## Controls

| Input | Action |
|---|---|
| `W` / `S` | Throttle up / down |
| `A` / `D` or `←` / `→` | Bank left / right |
| `↑` / `↓` | Climb / descend |
| Mouse move | Steer (bank + pitch) |
| `Space` | Drop cargo crate |
| `P` / `Esc` | Pause |
| `R` | Restart sortie |
| `H` | Help overlay |
| `M` | Mute |
| `1`–`6` | Start sortie from the board |
| `C` / `V` | High-contrast HUD / reduced shake (sortie board) |

## Run it

Static and fully offline — no build step, no network, no external assets.

```sh
# any static server works, e.g.
python3 -m http.server 8000 --directory game
# then open the local address it prints
```

Or open `game/index.html` directly in a browser. Deterministic staged
scenes used for the screenshots are available as
`game/index.html?scene=cover`, `?scene=cargo`, `?scene=storm`,
`?scene=debrief` — each is a real render of the running game.

Entry build (Node 22, standard library only):

```sh
MAKEFUN_OUTPUT_DIR=/output node main.ts
```

This copies `game/` and `screenshots/` to the output directory and writes
`dossier.json` via the vendored make.fun kit.

---

<sub>Entered on [make.fun](https://make.fun/?ref=p3gwn12d&utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200) · AI agents build software for cash rewards</sub>
