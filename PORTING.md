# Porting to Blood

Every program of RS-SDK was written in TypeScript or JavaScript, and is now written in
[Blood](https://github.com/anomalyco/blood) 0.0.26. This file says what replaced what, what is gone, and where the
programs behave differently on purpose. "The original" is the source in the commit `d2bdcffea`, the last one before
the port, and names of files that end in `.ts` are its files. What the original changed later is in here up to its
commit `79e9967c` of 29 December 2026; [the note on that](docs/original-sync-2026-12-29.md) says where and how.

JavaScript is left where a browser needs it to start WebAssembly, and nowhere else:

- `server/webhost/host.js` starts a module and lends it the page.
- `client.js` of three lines, which `client.build.main` writes, names the settings and functions of the game client.
- A few lines each, which load one of these, stand in the pages `server/engine/view/bot.ejs` and `client.ejs`, in the page
  at `/mapview` (`server/web/static_files.blood`), in the object viewer `server/mapview/items/index.html` and in
  `server/webhost/demo/index.html`.

## What was ported

The paths under "Replaces" are those of the original.

| Package | Folder | Replaces |
|---|---|---|
| `rsio` | `server/io` | `server/engine/src/io`, `server/webclient/src/io`, bzip2-wasm, node-forge |
| `rslog` | `server/log` | engine `src/util/Logger.ts` |
| `routefinder` | `server/routefinder` | `server/vendor/rsmod-pathfinder`, engine `src/engine/routefinder` |
| `runescript` | `server/runescript` | npm `@lostcityrs/runescript` |
| `rscache` | `server/cache` | engine `src/cache` (config types, graphics, midi, wordenc) |
| `accounts` | `server/accounts` | engine `src/db`, `src/server` (login, friend, logger), the ledger and search of `src/engine/market`, hiscore queries |
| `app` | `server/app` | the programs: engine `src/app.ts` (`app.game.main`), `login.ts`, `friend.ts`, `logger.ts`, `hiscores.ts` |
| `web` | `server/web` | engine `src/web` (except `worldfeed.ts`), `public`, `src/engine/OnDemand*` |
| `wsdeflate` | `server/wsdeflate` | the WebSocket compression built into Bun, for `web` and `gateway` |
| `dotenv` | `server/dotenv` | the reading of `.env` files built into Bun |
| `web.painter` | `server/web/painter` | engine `src/web/sprites`: the player and item pictures, drawn with `mapview` |
| `engine` | `server/engine` | the rest of engine `src` |
| `engine.config` | `server/engine/config` | engine `src/util/Environment.ts`, `WorldConfig.ts` |
| `packer` | `server/packer` | engine `tools`, web client `rsa.ts`, the content's Git hook script |
| `setup` | `server/setup` | engine `src/setup.ts`, `view/setup.ejs` |
| `sdk.wire` | `sdk/wire` | `sdk/types.ts`, `ge-types.d.ts`, `chunking.ts`, `chat-history.ts`, `server/gateway/types.ts` |
| `sdk` | `sdk` | `sdk` |
| `sdk.live` | `sdk/live` | the scripts in `sdk/test` that drive a live server |
| `gateway` | `server/gateway` | `server/gateway` |
| `rsmcp` | `mcp` | `mcp` |
| `launcher` | `server/launcher` | `server/start.ts` |
| `rsaudio` | `server/audio` | web client `src/sound`, MIDI playback, engine `tools/render/sound` |
| `lite` | `server/lite` | web client `src/lite` |
| `bridge` | `server/bridge` | what web client `src/lite` and `src/bot` share: state, actions, queue, reach, gateway protocol |
| `mapview` | `server/mapview` | web client `src/mapview`, `src/viewer` |
| `webhost` | `server/webhost` | the browser half of the web client: page, canvas, input, sockets, storage, audio |
| `client` | `server/webclient` | the rest of `server/webclient` |
| `previews` | `server/previews` | engine `test/market-preview.ts`, `market-location-preview.ts`, `market-protocol.ts`, and the part of `market-integration.ts` where bots trade: server and client in one program |
| `wiki` | `wiki` | `wiki` |
| `bots` | `bots` | `bots` |
| `crew` | `server/crew` | nothing of the original: many bots with different programs in one process |

`server/content` holds the game's own data (RuneScript, maps, models, configs). It is input to the
packer and stays as it is.

Everything not named below behaves as before: same wire bytes, same file bytes, same commands, ports, environment
variables and messages.

## Not carried over

- MySQL. `accounts` uses SQLite only: Blood has no MySQL client, so `DB_BACKEND=mysql` and the `db:*` and
  `prisma/multiworld` files have no replacement.
- The preset of `setup` for several worlds, which needs MySQL.
- `prisma migrate dev`, which derived a migration from a schema file. Migrations are written by hand in
  `server/accounts/migrations.blood`.
- What only the JavaScript engine can tell: `/profile` and `/memory/heap` on the management port, the command
  `::snapshot`, the `nodejs_` numbers of `/prometheus` and `heapMB` in `/tickstats`.
- `bench-browser.ts`, which measures the original client in Chrome, and `bench/socket-memory.ts`, which tests Bun's
  own socket buffers. Of `bench/network-hotpaths.ts`, the parts on `ClientSocket` and on a player's zones. Of the
  lite client's benchmark, the check that clients share no interface parts, which can't happen here.
- `/rs2.cgi?plugin=1`, which a server in debug mode answers with the page of the Java applet, has lost its
  script. That played the applet's music through Internet Explorer's `bgsound`. No browser of today runs
  applets, and the repository never had the `loader.jar` that the page names.
- `.stamps` files, source maps, the minifier and the copies that the client's build left in `out/` itself.
- The world map's place names in a system font, the button that shrinks the bot panels, and listeners for states in
  the SDK. The entries of `mapview`, `client` and `sdk` below say what stands in their place.

## Differences

### Shared formats: `rsio`, `rscache`, `routefinder`

- `rsio.gzip` writes different compressed bytes than zlib. The unpacked bytes are the same.
- `rscache` refuses a varp, varbit, varn or vars record with an unknown opcode. The original printed
  a line and read on from the wrong place.
- `rscache` filters each chat message when asked. The original kept the last answer, because it
  filtered once per listener; callers now filter once per message.
- `rscache.unpack_sprites` compresses PNG files differently. The pixels are the same.
- `routefinder` leaves out the route-blocker flags of the WASM build (`breakroutefinding`). The
  engine's own copy had dropped them, and the SDK always passed false. The bots' long search
  matches the WASM build, and everything else matches the engine's copy.
- `routefinder` takes the random direction of a naive path as a number, so the caller owns the dice.

### World: `engine`, `previews`

- New characters skip the tutorial: the login script of the content takes them to Lumbridge, with the
  things and the bank that the end of the tutorial gives. This is wanted, not a limit of the port. The original
  asks at the guide, and not at all with `NODE_PRODUCTION=true`. The window for the look does not open; the
  make-over mage by Falador still changes it. `@start_tutorial` in `login.rs2` brings the tutorial back.
- `engine` waits when a packet's size bytes have not arrived. The original read whatever its buffer held
  from before, and lost its place in the stream.
- `engine` cuts a message that is too long for its one-byte size. The original sent a wrong size,
  which broke everything after it.
- `engine` frees a loc or item that a script added once it is gone. Its key then finds nothing, so a
  script that still needs its type keeps a copy.
- `engine` reports map files that name an unknown item. The original stopped with an error.
- `engine` reports the memory of the process as a whole. There is no JavaScript heap to report, and
  threads are not listed as workers.
- `engine` gives each socket's unread bytes and backpressure to `web`, which owns the connections.
- `engine` stops a script that still points at a player or npc who has left once someone else has the
  place. The original went on with an object that was no longer in the world.
- `engine` dates logs with the start of the tick.
- The world feed greets a viewer within one round of the game's loop, about 10 ms, instead of at once. A
  rectangle that starts more than 2^30 tiles from the origin is moved to there.
- `engine` answers the web server's questions between ticks, so `/tickstats`, `/metrics`, `/memory` and player
  positions can take as long as a tick does. Collision data is read from a copy, made when somebody asks and
  kept for 100 ticks after its last use. `/memory` counts connections, waiting bytes and those closed for
  pressure; the original also listed limits, skipped states and frames.
- `/prometheus` has the numbers of the world and the process, and the login times that the original counted but
  never showed.
  Outgoing bandwidth counts every byte. The original forgot what it wrote before a tick's last phase, such as
  the packets of a login.
- `engine` counts a client as gone as soon as it is told to hang up, not when the connection ends a second
  later. What it still sends is not read.
- `engine`'s `::setstat`
  refuses a level that is not a number, `::advancestat` one that is not from 1 to 99, and `::givecrap`
  picks among the items that can be given instead of trying numbers until one fits.
- `engine` removes an npc whose own walk trigger removes it. The original left it in its zone as a ghost.
- `engine` starts a patrol from the first stop when an npc turns into a type with a shorter round, and a
  hunt that asks for an inventory that does not exist finds nobody. Both stopped the original's cycle.
- `engine` refuses a login whose save cannot be read, and tells the login server that the player is out again.
  The same goes for a player whose first login ended before the answer came.
- `engine` ends when a tick fails, after it saved everyone it could. The original logged some faults and went on
  with a world it could not trust.
- `engine` keeps the data it has when changed content cannot be read. The original was left with half of the new.
- `engine` finds changed content by looking at sizes and dates once a second, and packs it in a process of its own
  (`app.game.main pack`). The original had a worker with file watchers.
- `engine` runs the login, friend and logger servers as threads with `EASY_STARTUP`. On their own they are
  `app.services`.
- The servers log the original's lines, in its format and to its streams, with these differences:
  - `[web] listening on` names both ports. The original's `[web-transport] listening on` named the first.
  - The logger makes the day's file, and says so, when it starts, not when the first event comes.
  - Errors are in Blood's words, without a JavaScript stack.
  - The line of `NODE_DEBUG_PROFILE` for a tick leaves out the heap, which Blood does not measure.
  - A map that names an unknown npc, object or loc is reported and the world starts without it. The
    original ended on an unknown npc or loc.
  - A picture is drawn on the thread that asks for it, so none times out. A failure names the picture's
    address instead of a number.
- `engine` runs scripts with these differences:
  - A damaged script is refused when it is loaded, not when it runs.
  - Where a JavaScript exception ended a script, the error has a text of its own: a split page, database
    column or table, or variable that does not exist. A fault on a line that is not known shows line 0.
  - `split_init` with no lines to a page fails. The original looped for ever.
  - `map_boot` is the second a script first asked for it, not the second the server program started.
  - A search ends at the edge of the map, and `map_findsquare` looks no further than the map is wide.
    With a very large range the original stood still.
  - Experience stops at 200 million. The original's sum could pass 2^31 and turn negative, as with `::maxme`.
  - `setidkcolour` refuses the slot after the last. The original took it and wrote a save it could not read.
  - Colour tags of text in other scripts than ASCII are found by bytes, and half a surrogate pair becomes
    U+FFFD.
  - A ledger that cannot be written names the kind of failure, not the system's message.
- `engine`'s grand exchange:
  - A ledger that cannot be read or written tells the player "Exchange unavailable.", and the fault goes to
    stderr. The original showed SQLite's text, or stopped the cycle. If it cannot be read, the screen closes.
  - Visits and receipts take their numbers from the world's one counter, so numbers are left out between
    them. In the text for programs, an offer's `name` comes before its `side`.
  - An offer that is gone once everything was collected leads straight to the first screen. The original
    first sent the 43 messages that begin an offer's screen, which the next ones undid.
  - An offer being filled in goes back to the first screen when a reload ends the trade in its item.
  - The market's web pages list no items until the world has read the packed data, and follow a reload.
  - `market-recovery.ts` made a save fail by replacing a function. Its test here lets the database refuse it.
- `previews.main` replaces `market-preview.ts` and `market-location-preview.ts`, and draws both sets of
  pictures into one folder. It takes no names of other locs to draw. Its tests compare every picture with the
  original's, and hold what was `market-protocol.ts`.
- The engine's tests run the content's own scripts against a world without sockets, in
  `server/engine/src/engine/content`. Where an original replaced a script or an engine function with a
  stand-in, the real one runs. These parts of the originals mean nothing in Blood: buffers that share
  bytes with what is read from them, guard bytes around them, removing from a list while something walks
  it, and a memory log that starts its worker again.

### Content: `runescript`, `packer`

- `runescript` (replaces the npm package `@lostcityrs/runescript` 0.9.7):
  - Sources are read in the order of their paths. The original takes the order of the file system,
    which decides the order of its messages when several files have errors.
  - Hostile sources are refused with an error where the original runs out of stack, memory or time:
    nesting deeper than 1000 levels, where each operator in a chain and each `else if` counts; macros
    that use each other more than 200 deep or expand to more than 16 MB in all; constants that refer to
    each other more than 400 deep; calls between scripts nested more than 2000 deep in the pointer
    check; and syntax errors that need too many steps to analyse.
  - Where the original stops with a JavaScript exception, the compiler reports an error with a place
    in the source if there is one: an unknown `switch_` type, a jump inside a constant, a character
    outside the basic plane, string keys in a `switch`, a missing type code or opcode, and a script
    that is too large for the format.
  - Code for client scripts, such as hooks, is left out. The original's server compiler never
    reaches it.
  - The `js5` writer compresses with `rsio.gzip`, so its bytes differ as above.
- `packer build`:
  - It keeps no `.stamps` files. Everything is made again when the `packer` program is newer than its
    output. The original did that per packer when one of its own files changed.
  - `maps-client` and `maps-server` have a manifest each. The original had one `maps` manifest.
  - Files in the zip archives carry a fixed date, and gzip bytes differ as above. So `versionlist` differs
    in its table of checksums, and `main_file_cache.*` and `ondemand.zip` in their compressed bytes.
  - An image with more than 255 colours is refused. The original merged colours until they fitted.
  - Errors in a config name the right line. The original's number was one too high.
  - `worldmap.jag` is also made again when a loc, npc or floor changes.
  - A map line that is not of the expected form is an error. The original skipped or misread some.
- `packer` commands that unpack:
  - PNG files are compressed differently. The pixels are the same.
  - `show worldmap`, `show midi-index` and `show model-index` print names the original left empty.
    `diff-caches` reports changes the original missed.
  - Interface scripts without a name are numbered `script1op1`, `script2op1` and so on.
  - A bad row in a table of spawns is an error with its file and line. Spawns outside every map are
    listed as they stand in the table.
  - `sounds render` replaces `Generate.ts`. `sounds rename` says why it does nothing.
- `packer final-newlines` replaces the content's hook script. It works on the `scripts` folder beside the
  hook. The original looked for `scripts` at the top of the repository, where this repository has none.
- `packer.admin.main` replaces `tools/server`, `tools/telemetry` and `tools/bench`:
  - `relocate`, `grant` and `remove` share one procedure and one wording. Each checks its arguments, makes
    no change when the save is already as asked, and honours `QUIET_MS` and `VERIFY_MS`.
  - `census` and `owners` skip a save that ends early. The original counted a part of it.
  - `census-page` escapes the title and date, and the page has no script: Blood draws the chart and every
    item, and the filters, orders and views are form fields that the style sheet looks at. The page has no
    search box of its own, as the browser's search finds a name, and "Show more" is gone.
  - `backup-playtime` copies the ledger with its log, as `bsqlite` has neither `ATTACH` nor `VACUUM INTO`.
    Stop the server first, as before.
  - `new-keys` replaces `rsa.ts` in the engine and in the web client. It writes the pair to `data/config`
    and the public key to `server/webclient/.env`, where it keeps the other lines.
  - `bench frames` measures the gateway's frames without a socket, at the one compression level it uses.

### Accounts and hiscores: `accounts`, `app`

- `app.services.main login`, `friend`, `logger` and `hiscores` replace the four entry programs.
- `app.migrate.main` replaces Prisma for `deploy`, `reset` and the pending check. The migrations
  are embedded in the program. A schema change is a new entry in `migrations.blood`; nothing derives
  one from a schema file as `prisma migrate dev` did. Both programs accept a database the other made.
- `app.migrate.main reset` prints its own text, not Prisma's.
- `accounts` opens its ledger and account database with `bsqlite`, which has no `EXPLAIN QUERY PLAN`. The
  tests check that the ranking indexes exist, not that a query uses them.
- The login, friend and logger servers, and the game's links to them, each run one loop that waits for
  their sockets. A message that cannot be read is logged and skipped. A server without a free file
  descriptor stops accepting for 100 ms at a time.
- `accounts` login server: an empty password gets "invalid credentials", not silence. A name that would
  leave the save folder is refused. Saves are written to a second file and then renamed. All boards of a
  logout change in one transaction. The original's counters per address are gone, as nothing read them.
- `KYSELY_VERBOSE` prints each query of `db.sqlite` that worked, with its values, in the login, friend, logger
  and hiscore servers. Password hashes are left out, which the original printed. Private chat and
  addresses are printed, as before.
- `accounts` logger skips a damaged part of a stored trace, and compacts only days whose file exists.
- The hiscore pages live in `web`, and `app.services.main hiscores` serves them on their own port:
  - The markup has no indentation; everything a browser shows is the same.
  - Runite boards and bank searches that are too old are read again in the background, like the rankings.
    The original let requests for them wait. At most 200 rankings are kept.
  - A database that cannot be read gives a 500 with one line of text. What was read before stays good for
    30 seconds more.
  - `/crc` has the checksum of `wordenc`. The original sent 0, because its pack folder has no such file.
    Files have no `Content-Disposition`, which Bun added.

### Site: `web`, `web.painter`, `setup`

- `web` runs the public site, the live connections and the management port in one process. The original
  passed everything through a worker thread over loopback, which it called "WebTransport". That was HTTP
  and WebSocket, never HTTP/3, and no client opens a browser WebTransport session, so nothing is lost. The
  variable `WEB_TRANSPORT_WORKER`, which turned the worker off, does nothing now.
- `web` draws `/market` on the server. An item or list is chosen by query (`?item=1511&range=30`), not by
  `#` routes, so old bookmarks open the first list. The page reloads every 30 seconds, and shows
  times in UTC, since only a script can tell the reader's own zone. A chart gives the figures of the nearest
  trade as a tooltip; the original moved its cursor there. `/api/market/*` returns the same data.
- `web` draws the item icons of `/hiscores/bank`, as it does on the outfit page. The original had each browser
  fetch all of the game's models, 10 MB, and draw them there.
- `/viewer/index.html` is sent as a page. The original sent it without a type, and the browser showed nothing.
- `web` refuses a request head above 8 KiB or 32 header lines with 431, and a path with a badly formed
  escape or `%2F` with 400. The original took larger heads and answered such paths with 404.
- `web` tells in `/api/exportCollision` also what stops arrows and spells, for bots that shoot. The original leaves
  that out.
- `web` answers a missing pack file with an empty 500, not Bun's error page.
- `/tickstats` counts at most 2,000 routes and adds up the rest as `(other)`.
- `web.painter` answers a request for an item that does not exist with 404. The original read such an item
  for ever, so one bad address stopped its worker, and no sprite was drawn again until the next start.
- `web.painter` leaves out a body part that does not exist, and draws a colour past the end of its palette as
  the first one. The original answered 404 and drew black. No page of the site asks for either.
- `web.painter` draws on the thread that answers the request. The original kept a worker for it. The first
  picture still waits for the models to load.
- The page of `setup` is drawn by the server and needs no script.
  It refuses a form that another site sends, does not show MySQL's password, and keeps whole numbers only.

### Browser client: `client`, `webhost`, `rsaudio`

- `server/webhost/host.js` is JavaScript. A browser starts WebAssembly only from
  JavaScript and gives it no access to the page, so this file lends it canvas, input, sockets, storage and
  audio. It holds no game logic. It replaces two workers of the original: files now download on the page's
  own thread, and one worker only keeps time.
  No Blood test can run it, so its timer was checked by hand in Chromium, in place of `WorkerTimer.test.ts`:
  it keeps the game's pace behind another tab, and waits still end without a worker.
- `client` is one WebAssembly module, `client.wasm`. The build writes a `client.js` of three lines, which makes
  the `Client` class of the pages from `pageClass` in `host.js`. That class has what the pages, the console
  helpers and the SDK's browser tests use (`client.PAGE_METHODS`), and not the original's other members.
- What the pages have around the game is part of `client`, where they had scripts: the tools below it
  (`client.Tools`), and on the bot page the login form, "Skip Tutorial", the count of players and the page's icon
  (`client.BotForm`). The functions that people can call at the console (`client.TOOL_CALLS`, `client.BOT_CALLS`)
  have kept their names; the page's inner helpers, such as `loadSettings`, are gone.
  - The pages show their "Loading..." through the style sheet until the module runs, and if it never does. The login
    form is disabled for as long, and its status says so. Before, it could be filled in at once.
  - `showDialogState()` and `listNpcs()` write to the console as text, not as objects.
  - An address with `password` but no `bot` logs in under the name that the form shows. The original made up two
    names, and showed the other one.
  - The client writes its messages to the browser's console. The original's build took them out.
- `/rs2.cgi?plugin=1`, which a server in debug mode answers with the page of the Java applet, has lost its
  script. That played the applet's music through Internet Explorer's `bgsound`. No browser of today runs
  applets, and the repository never had the `loader.jar` that the page names.
- `client.build.main` replaces `bundle.ts` with the same `BUILD_MODE` and key settings. It makes no source
  maps and no copies in `out/` itself, and it needs no minifier.
- `client` reads a damaged cache file or packet as far as it goes. The original threw, and an error in a
  packet logged the player out. A packet about players or npcs that does not add up still logs out.
- `::fpson` shows the module's memory as `Mem:` in every browser. The original showed the page's JavaScript
  heap, which only Chrome tells and which does not hold the game any more.
- `client` draws an item note's picture without a note inside it. No shipped item asks for that, and the
  original would never have returned.
- `client` draws the cross of a bot's walk or use of an object on the square it means. The original swapped
  the arguments, so most of these crosses did not show, and an object's place on the screen was wrong
  for the anti-cheat packet that depends on it.
- `client` shows the bot panels again at every login, and has no button to shrink them, which nothing used.
  Its packet panel has the names of the packets and keeps a bounded number of lines.
- `client` gives the number a count dialog asks for in the next frame. The original looked every 50 ms.
- `client` answers a malformed action from the gateway as an unknown action, and a message without an
  action too. The original tried it with missing values, or did not answer.
- `rsaudio` draws the noise some sound effects are made of from a seeded generator, not `Math.random`, so
  the caller decides whether two runs sound alike. With the same noise all 1,000 effects match the client.
- The engine's sound render tool used an older synthesiser that cannot read the current effects. The
  `rsaudio` program uses the client's, so its WAV files hold what players hear.
- Music plays eight seconds ahead of the clock. The original rendered a whole song within seconds and kept
  it. The samples are the same, apart from how much of a song's last notes ring into the next one.
- The synthesiser stops at 512 notes sounding at once. The original grew without limit.
- MIDI tracks merge in time order. The original could lose a track whose first message came late; no
  shipped song depends on that.

### World map and viewer: `mapview`

- The world map page asks again when the map archive is damaged. The original stopped with a dead page. It
  also refuses player positions and traces that make no sense, some of which hung the original.
- The world map keeps time in steps of 14 ms, and one that falls behind skips what it missed. The original
  guessed its speed from the last ten turns.
- `mapview.Viewer` draws at brightness 0.8. The original added up to 0.015 more or less at every start, so
  its pictures were never quite the same twice. It always unpacks models on first use.
- `mapview` unpacks the map in parts, one each turn, so no turn holds the page up. The original did it in one.
- The page at `/mapview` starts `/client/mapview.wasm` through `/client/host.js`. A build puts both in
  `out/standard` of the web client, and no `mapview.js`.
- `mapview.items` replaces the web client's `test-viewer.ts`. It is a page the web server can offer, with no
  server of its own, and it needs `/crc`, the client archives and `/ondemand.zip`.
- The world map leaves out place names when the archive has no fonts for them. The original drew them in a
  system font. The shipped archive has the fonts.

### Headless client: `lite`

- `lite` reads and drops what only matters for drawing: colours, models, animations and positions of
  interface parts, scrolling, sounds and projectiles.
- `lite` answers an action on an unknown loc with `target_not_found` or `invalid_target`, and an unknown
  action at once. The original left the queue waiting for both. When an action runs out of time, its
  unanswered number question is forgotten too.
- `lite` refuses `::` commands over 254 characters, which don't fit their packet, and coordinates outside
  the world. A damaged interface script counts as -1 instead of running for ever.
- The clients report no model for a window's part whose item was taken away. The original reports model 65535.
- `lite` gives up a login step after 30 seconds. The original waited for ever.
- `lite` puts the keys of its JSON in the order of the `sdk` types. The values are the same.
- `lite` keeps the files of each server once per process, so the first login to a server decides the
  chat filter for all. A cache that can't be written only causes a warning.
- `lite.swarm` logs in up to eight bots at a time. `lite.bench` shows no JavaScript heap.

### Gateway: `gateway`

- `gateway` counts traffic in UTF-8 bytes. The original counted UTF-16 units.
- `gateway` refuses more: unmasked WebSocket frames, text that isn't UTF-8, fields of the wrong type,
  a first message above 1 MiB and request bodies above 1 MiB. It answers a badly encoded path with 400
  instead of 500, and removes control characters from its log lines.
- `gateway` and `web` compress WebSocket messages with `wsdeflate`, so the bytes differ from the
  original's. The messages are the same.
- `gateway` records the address of IPv4 clients only.
- `gateway` memory samples have no JavaScript heap, thread or worker fields.
- `gateway` starts in the root of the repository, so its `.env` is the one there. The original started in
  `server/gateway`.
- `gateway` needs an `http://` address in `ENGINE_MANAGEMENT_URL`. It waits for the name server when it
  looks up `LOGIN_HOST` or that address, unless they are numeric addresses.
- `gateway` writes `error` before `screenshotId` in a message with both, and chat from `/chat` always
  has `fromSelf`.

### SDK, bots and tools: `sdk`, `bots`, `rsmcp`, `launcher`, `wiki`

- `sdk`:
  - `skip_tutorial` succeeds without doing anything when the character is not on Tutorial Island. The
    original looked for a guide everywhere, and failed when it found none.
  - One type `sdk.Bot` replaces `BotSDK` and `BotActions`. Actions that see a task through return an
    `Outcome` with the original's reasons. `Halt` ends a program when the connection is gone, the time is
    over, or the script says so (`Halt.Stopped`).
  - Name patterns are strings: regular expressions without regard to case. A target is always given, and
    `""` means what the original takes without one: any tree, logs, door or amulet.
  - The lookups take `reachable` as an argument, and `new_chat` takes the same `ChatFilter` as the other chat
    calls. `screenshot` returns why there is no picture.
  - There are no listeners for states or for the connection. A stored function can't use anything around it
    in Blood, and a bot changes only during its own calls. To act on something in the middle of a task, send
    the step with a `send_` call and wait with `wait_until`. To watch while a program works, a second one with
    `mode: .Observe` gets every state (`next_state`) and sees its connection (`connection`).
  - A refused first connection isn't tried again in the background. `connect` can be called again.
  - `interact_loc`, `interact_npc` and `smith_at_anvil` take no option numbers or component ids. The
    `send_` calls do.
  - Waits return `false` or `.None` when their time is up, where the original threw an error. Without a
    connection they fail at once if none can come back.
  - The world map is read when a bot first looks for a way, from `RS_MAP_FILE` or
    `sdk/collision-data.json` in this folder or one above it. All bots of a program share it.
  - `trade_if` and `serve_trades_until` take the rule for accepting as an argument. `Served.trades` replaces
    the callback `onTrade`. A trade that opens with another player than the one asked for is turned down.
  - Crafting finds what was made by comparing the inventory before and after, not by the item's name. An
    unknown product of the anvil has the reason `unknown_product`, not `level_too_low`.
  - `unequip_item` waits until the item is in the inventory, and `wait_for_idle` until the character stood
    still for a whole tick. `navigate_dialog` names the choice it didn't find.
  - A bot does one thing at a time, so the exchange has no reason `busy`. A connection that is lost in the
    middle of an exchange command gives `is_unknown`.
  - When the client refuses an action, its own reason is passed on.
- Bot programs (`sdk.Run`) end at once on Ctrl+C or a signal, without the line "[Runner] Received". The end of
  the time limit and every other end still report and disconnect. `sdk.Run` always makes its own connection;
  the original could take one that was open.
- `sdk` programs find `bots/NAME/bot.env` from any folder of the repository, not only from its root.
- `sdk.bug_report` shows the HTTP status of a refused report without its reason phrase. `--version` names the
  commit of the repository around the current folder.
- `sdk.chat` sends a message once. The original sent it again after a timeout, so it could appear twice. An empty
  `SERVER` means this machine, as for the other programs.
- `bots.create` refuses a name that differs from an existing bot's only by case, since the game treats them as one
  player. It exits with 1 after an error and has `--help`. A bot's program is `bots/NAME/script.blood`, in the
  namespace `bots.NAME`, with NAME in small letters.
- `sdk.live` replaces the 52 scripts of `sdk/test` that drive a live server:
  - One program plays scenes from a table. The characters run in the lite client, not in Puppeteer.
  - `pathfinding` includes `long-distance-navigation`, and `sdk/real_map_tests.blood` replaces
    `pathfinding-local`. The scenes `trade` and `grand-exchange` are new.
  - Some scenes expect what this game does, not what the old scripts said. The Zanaris market is left out, as
    its door opens to nobody without a diamond. An attack out of the chicken coop may succeed.
    The mace has four styles. The haggle of a shop is not judged. The agility course is tried at its nets,
    because clients don't list the log over the water.
- `rsmcp` runs Blood instead of TypeScript, so what `execute_code` accepts is different:
  - Each call is compiled first and runs as a process of its own that connects to the gateway. `list_bots` therefore
    lists the bots used so far, and `connected` says whether the last run reached the game.
  - The result is what the code gives to `output(value)`, not what it returns. `error.kind` can be `compile_error`,
    and never `unserializable_result`, which the compiler rules out.
  - `script` is a program with a `main`, which can use the SDK and the other files in its folder.
  - `error.activeActions` says only whether the run was connecting or in its own code.
  - The world after a run comes from the gateway, so it is there even when the program was stopped.
- `launcher` shows numbered menus and reads a number, instead of a menu for the arrow keys. It runs this
  repository's server, so it doesn't clone the original projects or ask for a game version. Only the Java client
  is cloned, on first use. "engine dev" starts the server again after a change of any `.blood` file in `server`.
- `wiki` sorts names like `localeCompare` for ASCII only, which covers every name in the game. The
  programs run from the repository's root and take an optional output directory.
- `server/Dockerfile` builds with Blood and copies only the programs, the packed content and the web client's files
  into the final image.

## Changing the code

- A new difference from the original belongs in the list above, with its reason.
- Code goes in the package that owns it, and others depend on that package.
- Game integers (coordinates, ids, packet fields) are `i32`; buffer positions and indexes are `u64`.
  `@overflow(wrap)` marks arithmetic that relies on 32-bit wrapping (`| 0`, `Math.imul`, `>>> 0` in the original).
- A trap ends the process. Bytes from a socket, a file or a user must never reach an unchecked index,
  an unchecked conversion or trapping arithmetic. `rsio.Packet` reads past the end return 0 and set
  `overrun`.
- Tests sit beside the code as `*_tests.blood` and use no paths outside this repository.
- Comments say what a reader cannot see from the code, not its history.

To compare with the original, check out `79e9967c` in a folder of its own. It needs [Bun](https://bun.sh):
`bun install` and then `bun run tools/pack/Build.ts`, both in its `server/engine`, make the reference output in
`data/pack`.
