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
| `engine` | `server/engine` | engine `src` |
| `packer` | `server/packer` | engine `tools` |
| `sdk` | `sdk` | `sdk` |
| `gateway` | `server/gateway` | `server/gateway` |
| `rsmcp` | `mcp` | `mcp` |
| `client` | `server/webclient` | `server/webclient` |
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
