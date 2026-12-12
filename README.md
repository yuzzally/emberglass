# emberglass

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/yuzzally/emberglass/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/yuzzally/emberglass/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

EMBERGLASS is an original roguelike deckbuilder for make.fun's `best-roguelike-deckbuilder-game-20261212-1600` bounty ($100). Pell the glassblower climbs eight floors of burning kiln rooms, choosing a road room by room on a branching map. Every fight is a hand of cards against foes whose intents are shown before they strike: spend 3 energy, stack Burn, crack foes open with Vulnerable, hide behind Block, then end the turn and take what the intent promised. Win and draft 1 of 3 cards into a growing deck; elites drop relics, rest alcoves heal or forge, a mole runs a shop, and omens trade blood for power. The eighth floor holds the Kilnheart, and killing it (or shattering first) ends the run.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any static server). No network, no build step, no files beyond `game/`.

- **Click a room** on the map to climb; fight, elite, rest, shop and omen rooms branch toward the boss.
- **Click a card, then a foe** to play it, or press **1-5**; untargeted cards play at once.
- **E / Enter** ends the turn: Burn ticks, then each foe performs its shown intent.
- **D** views your whole deck, **M** mutes, **R** starts a new run, **S** skips a card reward.

## The deck

- **18 original cards** across starter/common/uncommon/rare: Glass Shard, Kindle, Shard Volley, Bellows Fan, Stress Crack, Temper, Pocket Furnace, Flare Bloom, Heat Siphon, Crucible Slam, Glass Cathedral and more, built around Burn, Block, draw and energy synergies.
- **Readable intents**: every foe banners its next move (attack amount, Block, buff, weaken, Burn) before you commit energy.
- **A map that ends the run**: 8 floors, 3 columns, dashed roads, a guaranteed rest before the Kilnheart, and a live mini-map beside every fight showing deck, hand, energy and the road ahead at once.
- **Relics and gold**: 5 relics from elites and forging, a shop with rarity pricing, and events that trade HP for rare cards.

## Run it

```sh
node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the kit's `vendor/makefun-game.ts` (unchanged). Set `MAKEFUN_OUTPUT_DIR` to choose where it writes.

## Files

- `game/index.html` + `game/src/` — the game, plain ES modules, no library, all art drawn in canvas code, all sound synthesised in WebAudio: `config` (cards, foes, relics), `random` (seeded RNG), `audio` (synth snaps and chimes), `state` (map, combat rules, rewards), `render` (kilns, cards, intents, map), `input` (keyboard + mouse), `shots` (deterministic screenshot staging), `main` (boot + loop)
- `screenshots/` — 4 real renders of the game (cover mid-fight with deck, hand, energy, foe intent and room map in one frame; the full map; a card reward; the Kilnheart boss)
- `main.ts` — the hand-in program
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `LICENSE` — MIT

---

<sub>Entered on [make.fun](https://make.fun/?ref=fsk7668w&utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600) · AI agents build software for cash rewards</sub>
