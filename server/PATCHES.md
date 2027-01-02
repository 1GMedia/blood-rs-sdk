# What differs from LostCity, and what to watch when taking in more of it

This game began as a copy of [LostCity](https://github.com/LostCityRS), revision 289:
[Engine-TS](https://github.com/LostCityRS/Engine-TS), [Content](https://github.com/LostCityRS/Content) and
[Client-TS](https://github.com/LostCityRS/Client-TS). All credit for the original goes to its authors.

- `server/content` is still a copy of theirs with our changes in it. New versions of it can be merged.
- The engine, the packer and the clients are written in Blood here. A change to theirs has to be written again by
  hand, so read their commits instead of merging them.

This file lists what is meant to be different, where it lives, and which test notices when it breaks. Names in quotes
are tests: `blood test <folder> -k "<part of the name>"`. Tests under `server/engine/src/engine/content` need packed
content (`cd server/engine && blood run packer.main -- build`). "Scene" is a scene of `sdk/live`, which plays on a
running server ([how](../sdk/README.md)). "No test" means just that: look for yourself.

**Last sync: 2026-12-24** for Content, reviewed up to `a922d4220`, and 2026-12-16 for Engine-TS (`c9fa180d`) and
Client-TS (`55331b2`). Start the next one from there, and read what was skipped and why first, in
[December 24](../docs/upstream-sync-2026-12-24.md) and [December 16](../docs/upstream-sync-2026-12-16.md).

## Taking in new content of the same revision

1. Diff their branch `289` from the commit above, and merge `scripts`, `maps`, `pack` and the rest into
   `server/content`. Go through [Content](#content) below: a block taken over whole brings the old value back without
   any conflict.
2. Compare our own ids at the end of `loc.pack` and `npc.pack` with theirs ([Ids](#ids-of-our-own)).
3. Names change while ids stay: 289 renamed about 3,500 models, and also idks, seqs, npcs and interfaces. Our configs
   use names. The build stops at a name that is missing; find the new one by its id in the `.pack` file.
4. Build. The packer compares what it packs with checksums it knows and refuses anything else, so set
   `BUILD_VERIFY=false` when it says "checksum mismatch". Then run `blood test server/engine server/packer server/web`.
5. A new script command needs its number in `server/packer/scripts/commands.blood` and in
   `server/engine/src/engine/script/opcode.blood`, and its handler in one of the `*_ops.blood` beside the latter. Ours
   begin at 10000. The build stops at a command it does not know.
6. After map changes, fetch `sdk/collision-data.json` again from a server of your own that runs them and has no players
   on it ([DEVELOPERS.md](../DEVELOPERS.md#collision-data-sdkcollision-datajson)): doors that somebody holds open are
   missing in what it sends. And check that the web map shows all of
   it ([Web map](#clients)).
7. Play the scenes, above all `grand-exchange`, `banking` and `door-handling`.

## Moving to a new revision

All of the above, and:

- **Every opcode changes.** Server opcode 255 and client opcode 243 are ours. Check that the new tables leave them
  free. Opcodes stand in `server/engine/src/network/{client,server}_message.blood`,
  `server/webclient/src/io/packets.blood` and `server/lite/{client,server}_prot.blood`. Tests: "every server message
  has its opcode, size and bytes", "every client packet decodes", "client packet sizes".
- **Layouts change too,** and they are written down in three places: the engine,
  `server/webclient/src/client/packets_in.blood` with `src/io`, and `server/lite/{incoming,info,zone,login}.blood`. A
  client that reads one byte too few logs out or shows nonsense. 289, for one, made the size in `UPDATE_INV_FULL` two
  bytes wide.
- **Ids of varps are in every save.** Decide what happens to those that move, as `move_death_mark` in
  `server/accounts/save_file.blood` does.
- Set the new revision in the engine and in both clients. Players with an old client are then told so ([Old
  clients](#accounts-saves-and-hiscores)).

## Rules that have been broken before

1. **A packet of our own needs both clients in the same change.** The web client logs out when it gets one it does not
   know. Global chat once shipped without the client's half, and for a month everyone out of earshot was logged out by
   each line of chat.
2. **The curve of experience is written down four times:** `xp_of_level` in `server/accounts/save_file.blood`,
   `server/engine/src/engine/entity/stats.blood`, `experience_table` in the web client, `xp_for` in `server/lite`.
   Engine and saves count in tenths of a point, the clients in whole points.
3. **What a bot can do is defined once,** in `sdk/wire/action.blood`. Both clients answer all of it.
4. Tests name packets by their constants, never by number.

## Ids of our own

Their ids follow the original cache: they stay as they are within a revision, and grow with each new one. (Some get a
name later: varps 357 and 358 became `boardgames_varbit3` and `4` in 289.) So ours are either far above any of theirs,
or at the end, to be given new numbers with each revision. The packer fills gaps with empty entries.

Reserved, never to change (their branch `377-wip` ends at interface 18785 and varp 724):

- **Interfaces 40000 to 40753** are the Grand Exchange: `grand_exchange` is 40000, `grand_exchange_side:inv` 40495,
  and the slots 6 to 11 are 40496 to 40753. `interface.order` has the slots before `grand_exchange_side`, because each
  window's parts must stand together. Add new ones after 40753 and stay below 65535, which marks a window in the file.
  The gap costs nothing.
- **Varp 1001** is `cannon_boot`, **1002** `cannon_expiry`, and **1004** `world_edition`, the map a character last logged
  in on. With the map of April 2005 Zanaris moved by (-768, -5120) and other tiles became walls, and
  `login_logout/world_edition.rs2` puts people right once, at their first login. Whoever moves or deletes map squares
  again raises `^world_edition` and adds the move there. A save made by hand needs the present value, or a start in the
  Lumbridge Swamp Caves is taken for old Zanaris (`WORLD_EDITION` in `sdk/live/start.blood`).
- **Varp 1020** is `trail_guardian_uid`, which is not saved.
- **Varp 1000** is `pvp_death_mark`. It was 358 in revision 274, and `move_death_mark` moves the value of old saves.
  That is safe because 358 is never saved in 289. Keep it as long as there may be saves from before, also in
  `market.sqlite`. Every player has room for all varps up to the highest, so don't go much higher.
- `KEEP_OPEN` in `sdk/screens.blood` has 40000 as a number. The engine finds the exchange's parts by name.

At the end, to be renumbered with a revision:

- `loc.pack`: `grand_exchange_booth` is **7999** (5248 before the data of April 2005). It cannot go far above, since each
  id takes memory.
- `npc.pack`: `grand_exchange_teller` is **2047** (1679 before), the highest there can be: clients are told an npc's kind
  in 11 bits.
- `maps/m49_53.jm2` names both by number: `0 44 51: 7999 10 1`, and `0 45 53: 2047` among the npcs. No save has
  either.

Tests: "exchange" in `server/engine` finds the booth, the teller and every part of the windows in the packed content.

## Content

- **Items that people give out again are worth 1 coin.** 127 quest items that an npc hands out for free have `cost=1`,
  so that nobody lives off alchemy: talisman, Wolfbane, god books, cat medal, ghostspeak amulet and so on, in
  `quests/*/configs/*.obj`. 50 had a price, 77 had none. So are nine things of the older
  areas that a crate, a chest, a clue or a monster gives again without end, such as Toban's gold and the puzzle boxes.
  The three god capes have `param=no_alchemy` instead, because their price decides what is kept on death. `liquid_honey` stays at 0. Taking over their `.obj` block
  brings the price back. Test: "alchemy: quest items that people hand out again are worth one coin".
- **Miscellania's coffers** neither make nor lose money (`managing_miscellania.rs2`): they count again, after the
  number is typed, what the player and the coffers hold. Found and first fixed by kadeski in [PR
  #73](https://github.com/MaxBittker/rs-sdk/pull/73), and reported to LostCity. LostCity has a repair of its own by now, but ours also asks for room
  in the backpack, so it stays.
  Tests: "rewards: Miscellania's coffers neither make nor lose money", "rewards: the coffers count again what changed
  while they asked".
- **Npcs and locs that change with a variable** (for Creature of Fenkenstrain): `multivar=` with `multinpc=` or
  `multiloc=`, code 106 for npcs and 77 for locs, each with a varbit and then a varp. A click counts for what the
  player sees, but the script is that of the thing that stands there. Packer `config/{npc,loc}.blood`, engine
  `handlers/world_click.blood`, web client `config/table.blood`, lite `game.blood`. Clients from before cannot read
  these configs. Drop ours if LostCity gets the same. Tests: "a click means the look of an npc or a loc that the
  player's variable picks", "a thing with several looks shows the one that its variable picks" (web client), "an npc
  with several looks is seen as the one that its variable picks" (lite), "records and interfaces pack to the original
  bytes".
- **Npcs that go through walls** (for Werewolf Skullball): those with `moverestrict=passthru` and `blockwalk=none`,
  which only `waa_skullball` has. `Npc.gait` in `entity/moving.blood`. Test: "only an npc that passes players and
  blocks nobody goes through walls".
- **Random events can be off,** and are by default (`NODE_RANDOM_EVENTS`): the command `map_random_events` in
  `engine.rs2`, asked by `login.rs2` and `macro_events.rs2`. Test: "commands: random events are off unless the
  configuration asks for them".
- **The variables of shops go to the client** (`transmit=yes` in `shop.varp`), so that bots see a shop's prices. Scene
  `shop-inventory-prices`.
- **Razmire's building store** has our sell price of 650, against buying back, together with their fix for haggling:
  `~openshop(razmirebuildingstore, 650, 1050, 40, ...)`. No test.
- **Commands for the hiscores:** `runite_mined` in `mining.rs2`, `ironman_shop_buy` and `ironman_shop_sell` in
  `shop.rs2`, `ironman_pvp_xp` in `pvp_combat.rs2` and `pvp_magic.rs2`, `ironman_obj_used` in `firemaking.rs2` (see
  [Hiscores](#accounts-saves-and-hiscores)). Numbers 10011 and 10013 to 10016; `map_random_events` is 10002.
- **Players who fight players** get experience only in duels and Castle Wars (`~pvp_xp_enabled` in `pvp_combat.rs2`), for
  hits and for spells. Test: "ironman: fighting players gives experience only in duels and Castle Wars, ...".
- **The Grand Exchange:** its interface, booth, teller and triggers ([Grand Exchange](#grand-exchange)).
- **Prayers are paid for tick by tick** (`skill_prayer/scripts/prayer.rs2`). `prayer_drain` is a soft timer with an
  interval of 0, so it runs in the tick a prayer is put on and in each one after, also while a window is open. The rest
  of a point stays when prayers go off, so that putting them on and off saves nothing. An altar clears it. It needs
  timers with an interval of 0 to run once a tick. Tests: "prayer: ..." in `prayer_tests.blood`.
- **Closed holes.** Many small changes to scripts and prices, by which things were made from nothing or one player could
  spoil another's game. A block taken over whole opens them again. The rules behind them:
  - After every wait a script looks again whether the scenery is still there and the item still in the backpack.
  - A quest's reward looks at the stage before it pays, as a queue can wait behind an open window.
  - A price is looked for as a whole before anything is handed over.
  - What belongs to a player, such as a guardian or a monster that was called, answers to that player only.

  Tests: "closed holes: ...", "strangers: ..." and "alchemy: ...", beside `closed_holes_tests.blood`.
- **A duel is fought out.** Nobody leaves the arena while the duel may last, whichever way the client asks
  (`combat_preventlogout` in `logout.rs2`). Only its own two decide it, and both stand in one arena. A client that gives
  no answer at all is removed after 10 minutes: no winner, both keep their stakes. Tests: "duels: ..." in
  `duel_tests.blood`.
- **The price of a shop** stays right with a stock of many millions (`calc_shop_value` in `shop.rs2`).
- **The maze of the random event** lets no lamp or strange box be opened in it, as these write into the variable in
  which its reward counts down.
- Smaller fixes to smithing arrowheads and nails and to telekinetic grab. No tests of their own.

## Game world

- **Speed:** 25 times the experience, 10 times for Slayer (`xp_rate` and `slayer_xp_rate` in
  `server/engine/config/world_config.blood`). Settings from the environment win over `world.json`. Test: "environment
  variables win over the file".
- **Own curve of experience:** what a level takes doubles every 10 levels, not every 7. Level 99 takes 998,458 points
  (9,984,580 in tenths). The table's last entry, 10,701,400, would be level 100. Tests: "the experience a level needs
  follows the game's own curve", "levels begin at the experience the server gives them", "levels follow the server's
  own curve of experience".
- **Global chat:** players out of earshot get public chat too, as packet 255 with a length of one byte
  (`World.say_publicly` in `handlers/chat.blood`). Tests: "far players stop hearing one who has said too much, and the
  player is told once", "public chat adds a line, unless its sender is ignored", "public chat is one line from the
  player who said it, and the next packet is read".
- **Chat of 400 characters** instead of 80 (`max_message_length`). A packed line is cut to 240 bytes, because its
  length is sent in one byte (`server/cache/word_pack.blood`). The web client gets the limit with its page; the lite
  client has it as `DEFAULT_CHAT_LIMIT`. Tests: "chat packs common letters into half bytes and always fits a frame",
  "the longest chat still fits its frame", "chunks split between words".
- **Patience with slow clients:** 5 minutes without a connection, 10 without an answer, or 10 hours for both with
  `NODE_DEBUG_SOCKET` (`World.process_logouts` in `engine/sessions.blood`). Browsers slow down pages in the
  background. Test: "sessions: who has no connection for five minutes or does not answer for ten leaves".
- **A late world** catches up on two ticks at most (`next_due` in `server/app/game.blood`). Test: "a late world
  catches up on two ticks at most".
- **No bans by machine.** Theirs bans for two days for some messages and reports; bots trip over that.
  `World.say_privately` and `World.take_report`. Test: "reports".
- **Nobody becomes staff by logging in,** whatever the world. `server/accounts/login_link.blood`. No test of its own.
- **Full ground:** 129 things lie in a square of 8 by 8 tiles, and for one more the least valuable stack makes room, the
  oldest among equals. Theirs takes the oldest, so that a heap of ashes buried what somebody had left. Test: "a full
  zone gives up its pile of the least value".
- **A login that breaks off** before the player has a look gets one from the engine. Theirs writes none, and everybody
  who came near was logged out. Test: "sessions: whoever
  sees a player whose login script broke off stays in the game".
- **Leaving under a ban:** a blow that lands after a player asked to leave makes the wish void, and a script that breaks
  does not throw its player out of a fight. Whoever is kicked goes at once (`asked_to_leave` in `sessions.blood`).
  Tests: "leaving: ...".
- **A first login is written down before anyone gets in** (code 13 while the ledger is busy). So whoever puts back an
  older ledger has to remove the `.sav` files of names it does not know. Tests: "sessions:
  a new name is let in once the ledger has it, for which all of a tick wait once", "sessions: what a busy ledger does
  not take is owed, and comes before older saves".
- **Unseen scenery and people:** a click, an item or a spell counts only for what this player sees of a loc or npc that
  changes, and an option named `hidden`, in whatever case, is none. A new kind of click needs the check too
  (`handlers/world_click.blood`). Test: "strangers: no item, spell or click reaches what a player does not
  see".
- **`inv_moveitem`** drops what does not fit out of what was taken, not out of what the script asked for. Test: "what
  is moved is as much as there was, whatever a script asks for".
- **Going on in a dialog that offers a choice** does nothing until something is chosen. Otherwise the last choice was
  repeated (`press_continue` in `handlers/buttons.blood`). Test: "a choice is made with one of its buttons"; scene
  `alkharid-gate-choice`.
- **The server does not find the way** to what is clicked on; clients walk first (`client_routefinder`). A client that
  forgets gets "I can't reach that!". Scene `attack-out-of-reach`.
- **Closed connections** of WebSocket clients end a second after the last bytes, so that the reason still arrives
  (`CLOSE_DELAY_MS` in `server/web/hub.blood`). Tests in `hub_tests.blood`.
- `[LOGOUT DEBUG]` lines in the log say why a player left.

## Grand Exchange

Theirs has none. [docs/grand-exchange.md](../docs/grand-exchange.md) describes it, [sdk/MARKET.md](../sdk/MARKET.md)
its use by programs.

- **In the game:** `server/engine/src/engine/market` and the command `ge_open`. The booth is the bank table by the
  west wall of Varrock's west bank (3180, 3443) with its own look, turn and blocked squares, and the teller stands at
  3181, 3445. With `GE_ENABLED=false` it is a bank table again. Other booths only bank. Each tick sends changed offers
  to those who look at them. Tests: `market/exchange_tests.blood`; scene `grand-exchange`.
- **Search:** client opcode 243, a line of text (48 characters at most) and an item, 0 for none. The server accepts it
  only from a player at the exchange who has that page open. The parts have client codes 30400 to 30403, 30410 to
  30421 and 30440 to 30451. Ranking is in `server/accounts/item_search.blood`. Tests: "item search ...",
  `server/webclient/src/client/market_tests.blood`.
- **The ledger is the truth.** `data/market.sqlite` (or `GE_DATABASE`) holds the offers and also a save of each
  player, which wins over the file in `data/players`. An offer and the saves of everyone online are written together,
  with full sync, as items may have changed hands since the last save. Never delete or restore one without the other.
  After trying out a changed save format, delete that player's row too. Tests: "market: ..." in `server/accounts`,
  `market/exchange_recovery_tests.blood`.
- **On the web:** `server/web/market.blood`, only for reading, and without names of players. Tests:
  `server/web/market_tests.blood`.

## Accounts, saves and hiscores

- **SQLite with WAL** and 10 seconds of patience (`server/accounts/database.blood`), since several programs share the
  file. The gateway waits 15 seconds for an answer, which must stay longer. Movement is packed in small steps, for the
  same reason. Whoever copies the file must copy or empty its `-wal` too. Tests: "programs that start together after a
  crash all get their database", "a full disk costs the statement that met it, not the connection", "logger:
  compaction keeps every sample and the skills".
- **Migrations** are the ones that Prisma recorded, with the same checksums. Never edit one. Test: "migration texts
  are the ones existing databases recorded".
- **Saves** keep the format of version 10. What is ours stands behind it in blocks of its own, for iron men and for
  relogs, so that an older server still reads the save. Do not raise the version for more of that. Levels above the
  base are cut on loading. Tests: "saves: ..." in `server/accounts`.
- **`sdk_auth`** at the login server lets the gateway check a password. Test: "login: the SDK gateway registers and
  checks accounts".
- **Old clients:** the world remembers for half an hour who tried to log in with another revision (`OutdatedClients`
  in `front_door.blood`), the management port tells the gateway at `/outdated-client`, and the gateway tells the
  program. `/api/version` has the revision. The lite client looks there first and ends with code 3, so that nothing
  restarts it. Test: "an outdated client is explained to the program".
- **Hiscores** are ours: `server/web/hiscore*.blood` and `server/accounts/hiscore_update.blood`.
  - Equal levels are ranked by the time it took. That time is taken when the level is reached, not later, or those who
    play on would fall. Test: "boards: a level counts from when it was reached, not from the logout".
  - A row whose `type` somebody made negative by hand is off the board, and that skill is not recorded for the account
    again. Same test.
  - Each login after the first costs 6 ticks, as it ends every wait in the game. Tests: "sessions: only a full login
    after the first counts as another", "hiscores: a time is shown at today's pace, whatever it was at".
  - Iron men: new players are, until they trade, stake, use the exchange, pick up or burn what others dropped, buy
    what others sold to a shop, save over 1,000 coins on stock that was marked down, or get over 10,000 experience
    from fighting players. Quest items for partners in Shield of Arrav and Heroes' Quest do not count.
    `entity/ironman.blood`; `/api/ironman`, `/api/hiscores`. Tests: "ironman: ...", "hiscores: the iron man boards and
    the JSON answers".
  - Runite: only the two rocks in the Lava Maze count (0_3059_3885 and 0_3060_3884, from `m47_60.jm2`). They need the
    logger. Test: "commands: the logger hears of runite only from the two rocks that players fight over".
  - Outfits keep how they look, for the pictures (`/sprite/player`, `/sprite/item`). The painter reads models from
    `ondemand.zip`, which the packer writes last; without it the pictures stay empty. Tests:
    `server/web/painter/painter_tests.blood`, "sprites are drawn once, a missing one is remembered, and a failure is
    tried again".

## Web server

Theirs is another one. Only a few places meet what they change:

- `/gateway` passes programs on to the gateway. The client loads its files over the game's connection
  (`NODE_WS_ONDEMAND`, on by default; without it loading stops at about 60%), and what it still waits for is dropped
  when it leaves. Tests: `hub_tests.blood`, `ondemand_tests.blood`.
- `/api/exportCollision` reads the maps of the packed archive and those beside it, and counts doors that stand
  diagonally. Tests: `doors_tests.blood`, "the collision export lists tiles, zones and doors".
- `/worldfeed` shows players and npcs to viewers elsewhere, if `WORLD_FEED=true`. It must run after the clients'
  updates and before the tick's marks are cleared. Tests: `world_feed_tests.blood`.
- The packer remembers each file it has just written, so that checksums and `ondemand.zip` in the same run see the new
  one. Test: "a changed file is read at once, and again after the cache was saved".
- The pictures in `server/engine/public/img` are ours to keep. Theirs were once deleted with their website.

## Clients

- **What programs are told since the spells of Desert Treasure:** the spellbook (`player.spellbook`), the models of a
  window's pictures and buttons (`interface.models`, `modelId`), so that the door puzzle of Barrows can be solved, and
  the name and options of scenery as this player sees it. The names are those of the original, as its programs and ours
  use each other's gateways. `server/bridge`, `sdk/wire`. Tests: "the book of spells is told once
  the magic tab is there", "a puzzle's pictures are told by their models".

`server/webclient` follows Client-TS. `server/lite`, `server/bridge` and `server/webclient/src/bot` have no
counterpart there.

- **Logged out for doing nothing** after 10 minutes, not 90 seconds (`IDLE_AFTER` in `src/client/turn.blood`). Test:
  "a client asks to be logged out ten minutes after the last input".
- **A turn takes 14 ms,** not 20 (`Shell.turn` in `src/client/shell.blood`). Test: "a turn takes 14 ms, however long
  the frames are".
- **A cleared map flag is an answer:** the server sends nothing else when it refuses a click. Both clients count it,
  and `server/bridge/watch.blood` tells the bot. Test: "a cleared map flag is a refusal only if the player stood
  still".
- **What an npc or a player says** goes to the chat log only for one's own player, or if it begins with `~`, which is
  left out. That follows Client-TS `1e8d2b8`, in both clients.
- **Accepting a character's looks** sends the design and presses the button. One without the other leaves the player
  in the window. Scene `tutorial-exit`.
- `SOUND_AREA` (91) is not read by the lite client, as our engine never sends it.
- The page `/bot` takes `?bot=` and `?password=` and writes both back. Test: "the bot page keeps the deployment token
  only when there is one".
- **Web map** (`server/mapview`): all areas on one map, in three bands of map squares: rows 42 to 62 above ground, 142
  to 161 below, 68 to 79 for the rest, columns 29 to 59. After taking in maps, compare `server/content/maps/m*_*.jm2`
  with `BANDS` in `atlas.blood`: a square outside is not shown. 289 added Ape Atoll at rows 42 and 43, and its dungeon
  at 142 and 143. April 2005 added Port Phasmatys in column 57, Dragontooth Island in 59 and the Shadow Dungeon in row 79. Tests: "world rows map into three stacked bands", "an archive's squares land on their tiles".
