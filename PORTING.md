# Porting to Blood

This fork replaces every TypeScript/JavaScript program in RS-SDK with [Blood](https://github.com/anomalyco/blood)
0.0.23. The original source stays in place until its replacement passes, and is then deleted in the
same commit that finishes the replacement.

## Packages

| Package | Folder | Replaces |
|---|---|---|
| `rsio` | `server/io` | `server/engine/src/io`, `server/webclient/src/io`, bzip2-wasm, node-forge |
| `routefinder` | `server/routefinder` | `server/vendor/rsmod-pathfinder`, engine `src/engine/routefinder` |
| `runescript` | `server/runescript` | npm `@lostcityrs/runescript` |
| `rscache` | `server/cache` | engine `src/cache` (config types, graphics, midi, wordenc) |
| `accounts` | `server/accounts` | engine `src/db`, `src/server` (login, friend, logger), `src/engine/market`, hiscores |
| `web` | `server/web` | engine `src/web` (except hiscores and `worldfeed.ts`), `public`, `src/engine/OnDemand*` |
| `engine` | `server/engine` | the rest of engine `src` |
| `packer` | `server/packer` | engine `tools` |
| `sdk.wire` | `sdk/wire` | `sdk/types.ts`, `ge-types.d.ts`, `chunking.ts`, `chat-history.ts`, `server/gateway/types.ts` |
| `sdk` | `sdk` | `sdk` |
| `gateway` | `server/gateway` | `server/gateway` |
| `rsmcp` | `mcp` | `mcp` |
| `rsaudio` | `server/audio` | web client `src/sound`, MIDI playback, engine `tools/render/sound` |
| `lite` | `server/lite` | web client `src/lite` |
| `mapview` | `server/mapview` | web client `src/mapview`, `src/viewer` |
| `webhost` | `server/webhost` | the browser half of the web client: page, canvas, input, sockets, storage, audio |
| `client` | `server/webclient` | the rest of `server/webclient` |
| `wiki` | `wiki` | `wiki` |
| `bots` | `bots` | `bots` |

`server/content` holds the game's own data (RuneScript, maps, models, configs). It is input to the
packer and stays as it is.

## Rules

- Behaviour matches the original: same wire bytes, same file bytes, same commands, ports, environment
  variables and messages. A deliberate difference is listed under "Differences" below.
- Port the logic, not the TypeScript shape. No stubs, no `TODO` bodies, no silent omissions. Something
  that cannot be ported is listed under "Differences" with its reason.
- Put code in the package that owns it and depend on that package. Do not copy helpers.
- Game integers (coordinates, ids, packet fields) are `i32`; buffer positions and indexes are `u64`.
  Use `@overflow(wrap)` where the original relied on 32-bit wrapping (`| 0`, `Math.imul`, `>>> 0`).
- A trap ends the process. Bytes from a socket, a file or a user must never reach an unchecked index,
  an unchecked conversion or trapping arithmetic. `rsio.Packet` reads past the end return 0 and set
  `overrun`.
- Tests sit beside the code as `*_tests.blood` and must not depend on paths outside this repository.
  Port the original tests of whatever you replace.
- Comments say what a reader cannot see from the code. No history, no "ported from".

## Checking against the original

Build the original once with `bun run tools/pack/Build.ts` in `server/engine`; its `data/pack` is the
reference output. Print reference values from the original code and put them in Blood tests.

## Differences

- `rsio.gzip` writes different compressed bytes than zlib. The unpacked bytes are the same.
- `server/webhost/host.js` (about 300 lines, 14 KB) is JavaScript. A browser starts WebAssembly only from
  JavaScript and gives it no access to the page, so this file lends it canvas, input, sockets, storage and
  audio. It holds no game logic. It replaces two workers of the original: files now download on the page's
  own thread, and one worker only keeps time.
- `rscache` refuses a varp, varbit, varn or vars record with an unknown opcode. The original printed
  a line and read on from the wrong place.
- `rscache` filters each chat message when asked. The original kept the last answer, because it
  filtered once per listener; callers now filter once per message.
- `rscache.unpack_sprites` compresses PNG files differently. The pixels are the same.
- `wiki` sorts names like `localeCompare` for ASCII only, which covers every name in the game. The
  programs run from the repository's root and take an optional output directory.
- `gateway` counts traffic in UTF-8 bytes. The original counted UTF-16 units.
- `gateway` refuses more: unmasked WebSocket frames, text that isn't UTF-8, fields of the wrong type,
  a first message above 1 MiB and request bodies above 1 MiB. It answers a badly encoded path with 400
  instead of 500, and removes control characters from its log lines.
- `gateway` keeps no compression window between messages on the public port, so an idle connection costs
  no memory. Messages compress a little less.
- `gateway` records the address of IPv4 clients only.
- `gateway` memory samples have no JavaScript heap, thread or worker fields.
- `gateway` needs an `http://` address in `ENGINE_MANAGEMENT_URL`. It waits for the name server when it
  looks up `LOGIN_HOST` or that address, unless they are numeric addresses.
- `gateway` writes `error` before `screenshotId` in a message with both, and chat from `/chat` always
  has `fromSelf`.
