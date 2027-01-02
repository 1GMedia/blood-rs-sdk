# Changes of the original, taken over up to 2026-12-29

The original went on in TypeScript after this port began: Desert Treasure, Barrows, Ancient Magicks, some 40 closed
holes and prayers that are paid for tick by tick. This covers its commits from `d2bdcffea` to `79e9967c`, 50 with
merges. Since then came three more, on 30 December `48ce6555` and `9cd6bca3`, and on 2 January
`fba5b5ce`, at the end of the table. **Next time:** go on from `fba5b5ce`.

`server/content` and the pages of `wiki` are the original's. Two things in the content are ours: the
login script, because new characters start in Lumbridge ([PORTING.md](../PORTING.md)), and the Git hook.
`sdk/collision-data.json` was made by this server from that content. It has the original's tiles, zones and doors, and
also what stops arrows and spells.

## Written again in Blood

| Original | What | Here |
| --- | --- | --- |
| `1567ee55` | Quests of spring 2005: names of npcs that change, lines that break after a hyphen, ids of the exchange, bands of the web map | `server/engine`, `server/cache`, `server/mapview` |
| `23869258`, `aecc0fa3` | First login goes into the ledger before anyone enters; a login that breaks off harms nobody | `engine/sessions.blood`, `front_door.blood` |
| `b649a78e`, `27af83da` | Leaving under a ban, a kick from a duel | `engine/sessions.blood` |
| `db55c387` | Clicks, items and spells only on what the player sees | `handlers/world_click.blood` |
| `111efd8c`, `d4d86815` | Full ground, `inv_moveitem` | `server/engine` |
| `f40b8215` | Progress on three agility courses in old saves | `server/accounts` |
| `3531b00f`, `322e5a44` | Spellbook, models of pictures and buttons, forms of scenery and npcs in the state; outcomes of spells | `server/bridge`, `server/lite`, `server/webclient`, `sdk` |
| `2797e05f`, `081d8d8f` | No picture of a person who wears an unknown item | `server/mapview` |
| the rest | Scripts and prices alone | `server/content` |
| `48ce6555` | Players have their turns in an order by chance, new every 100 to 150 ticks, and no longer by address. Tests that count ticks keep the order of the logins | `engine/turns.blood` |
| `9cd6bca3` | The dead and the leaving do nothing more, though their packets are still read. Its scripts: queues that waited behind a window check where the player is, spells on Ungadulu want a level and runes, no fire from logs that are gone | `handlers/handle.blood`, `engine/entity/player_scripts.blood`, `server/content` |
| `fba5b5ce` | Experience from fighting players only in duels and Castle Wars. Rows that were taken off the hiscores by hand stay off | `server/content`, `server/accounts/hiscore_update.blood` |

Nothing had to be done for two changes. The sounds of 2005 have numbers above 1,000, for which the original needed
a longer table; ours has no such limit. And an unknown item could hang its picture worker, which cannot happen here.

## Tests

- `prayer_tests`, `closed_holes_tests`, `strangers_tests`, `duel_tests` and more in
  `server/engine/src/engine/content` check the rules one by one.
- `stories_tests.blood` plays whole quests and fights that were recorded in the original: what each player's client
  sent, tick by tick, and what the test changed from outside. The two worlds have the same dice, so the same must come out.
  Every 50 ticks the test compares where all npcs and players were, how far the dice are, and every byte that clients
  got.
  22 stories are in: Barrows, the sixteen ancient spells, Desert Treasure, Between a Rock, The Golem, Mountain Daughter,
  One Small Favour, The Feud, Ghosts Ahoy, Roving Elves, Horror from the Deep, and what shops, chests, trails and talks
  hand out.

The recordings hold for the content of 29 December, packed as in a new checkout: `server/content/pack` keeps lists of ids
that are not in Git, and with older ones two stories fail. Delete the ignored files there and pack again. A change to scripts, maps or ids can move the dice, and then a story
fails although nothing is wrong. Look at what changed, and take the story out if it was meant: the recorder is a changed
copy of the original's `test/sim/Sim.ts` and is not kept here. The rules above have tests that do not depend on dice.

Of the original's `test/sim`, `clue-guardian`, `duel-*`, `ground-full`, `held-back`, `leaving`, `broken-login`, `market-stalls`,
`moving-things`, `quests-pay-once` and `same-tick` became tests of the first kind.

## Left out

- `barrows-accuracy.sim.ts`, which counts hits in many thousands of blows. The scripts that decide a hit are the
  original's own, and the story of Barrows throws the same dice with the same result.
- The part of `looked-at-again.sim.ts` that presses every button of every side tab while a menu waits. It shows a player
  more tabs than there are, which this engine cannot.
- `selftest.sim.ts` and `map-page.sim.ts`, which test the simulator, and that no map square is missing on the web map.
  `server/mapview` has tests of its own for the second.
- Prices of tickets in the wiki are read by its programs from the scripts, as before, but the pages list variants in the
  order in which the original's computer read them. A new run changes the order of some lines.
