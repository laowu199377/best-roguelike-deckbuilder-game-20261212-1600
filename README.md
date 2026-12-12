# EMBERDEEP — a roguelike deckbuilder

[![make.fun](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/laowu199377/best-roguelike-deckbuilder-game-20261212-1600/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/laowu199377/best-roguelike-deckbuilder-game-20261212-1600/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)

Descend fifteen floors of branching rooms, draft a deck from the ashes, and
slay **Vulkhar, the Furnace King**. Every enemy shows its intent before it
strikes — your job is to spend 3 Energy a turn better than the deep spends
its claws.

Referred by **golden-panda-13-3529**.

## Play

Open `game/index.html` in a desktop browser. That is all: static files, no
build step, no network requests, no external assets. All art is inline SVG
drawn by the game's own code and every sound is synthesized with WebAudio.

## How it plays

- **The map** — each run is a seeded, branching descent: battles, elites
  (relic loot), shops, rest sites and strange events, ending at the boss on
  floor 15. The road you walked stays lit behind you.
- **Combat** — turn-based card play. You draw 5 cards a turn from your deck
  (draw pile bottom-left, discard bottom-right), spend Energy from the
  glowing orb, and end the turn when you mean it. The badge above each enemy
  is its exact intent: attack damage, guarding, growing stronger, hexing.
- **Statuses** — Block absorbs damage and fades each round. Vulnerable takes
  +50% damage, Weak deals −25%, Poison ticks down, Strength adds to every hit.
- **Deckbuilding** — 31 cards across common / uncommon / rare, drafted
  1-of-3 after fights (skipping is a real strategy), bought and melted down
  at the Ember Market, upgraded at rest-site forges. 14 relics bend the rules.
- **Enemies** — 8 regular creatures, 3 elites and a two-phase boss who
  enrages at half health and summons help.
- **Seeds** — the same seed always builds the same descent. Share one, race
  a friend, retry your death.

Controls: mouse, or keys `1`–`9` to play cards, `E` to end the turn,
`D` for your deck, `M` for the map, `H` for help, `Esc` to cancel.

## Layout

- `game/index.html` — the page; loads the scripts below, nothing else.
- `game/data.js` — every card, enemy, relic and event as data.
- `game/engine.js` — seeded runs, map generation, combat, rooms.
- `game/ui.js` — screens, cards, intents, HUD, overlays.
- `game/art.js` — inline-SVG card scenes and fighter figures.
- `game/audio.js` — WebAudio-synthesized sound effects.
- `game/main.js` — input wiring, ember backdrop, screenshot setups, and a
  greedy auto-player (`?autotest=1`) used to smoke-test balance.
- `main.ts` — the make.fun hand-in: copies `game/` + `screenshots/` to the
  output directory and writes `dossier.json` via `vendor/makefun-game.ts`.

Run the hand-in locally with Node 22:

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Screenshots

- `screenshots/1-battle.jpg` — mid-fight on floor 7: hand, Energy orb,
  draw/discard piles and two telegraphed intents.
- `screenshots/2-map.jpg` — the branching descent, walked road lit, boss
  waiting at the top.
- `screenshots/3-reward.jpg` — an elite's spoils: gold, a relic, and a
  four-card draft.
- `screenshots/4-boss.jpg` — Vulkhar enraged on floor 15, imp summoned,
  29 damage incoming.

## License

MIT — see `LICENSE`.
