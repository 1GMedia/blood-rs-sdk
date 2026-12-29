This repo contain:
A game server (hosted by default at https://rs-sdk.maxbittker.com/)
A browser-based game client (hosted by default at https://rs-sdk.maxbittker.com/)
A gateway service for connecting bot clients to SDK agents
An SDK for writing automation scripts in [Blood](https://github.com/anomalyco/blood)

By default you can build bots by only writing scripts that use the package `sdk`, without modifying the server or client code, 
but if you want to develop deeper changes to the stack or host your own server, all the source code is included in this repo to do so.

You need Blood 0.0.26, the version `workspace.blood` names, and nothing else. The Java client is the exception: it is
cloned and built with Gradle, which needs a JDK. After cloning, run `blood pkg fetch` once in the repository. It
downloads the Blood packages that `package.lock` names, and nothing builds without them.

## Directory Structure

| Directory | Description |
|-----------|-------------|
| `sdk/` | The SDK for writing automation scripts, and its command line programs in `sdk/programs/` |
| `sdk/live/` | Scenes that test the SDK on a local game server |
| `bots/` | One folder per bot, and the program that makes them |
| `mcp/` | The MCP server that lets agents run code on a bot |
| `wiki/` | Pages about items, NPCs, shops and quests, and the programs that write them |
| `server/engine/` | The world - players, NPCs, scripts, game logic - and its data |
| `server/app/` | The programs that run the game server and the servers beside it |
| `server/content/` | Game assets - maps, models, scripts, sprites, music |
| `server/webclient/` | The web client, compiled to WebAssembly |
| `server/lite/` | The headless client |
| `server/crew/` | Many bots with different programs in one process |
| `server/gateway/` | WebSocket relay for bot clients to connect to SDK agents |
| `server/launcher/` | The menu that starts and builds everything |

The server is made of more packages. Each folder with a `package.blood` is one, and the comment at its top says what it holds:

| Directory | Description |
|-----------|-------------|
| `server/accounts/` | Account database, login, friend and logger servers, the Grand Exchange ledger, hiscore queries |
| `server/web/` | Everything the server answers over HTTP and WebSocket, such as pages and cache files |
| `server/packer/` | Packs `server/content` into the files that server and clients load, and unpacks them |
| `server/runescript/` | The compiler for the content's RuneScript |
| `server/cache/`, `server/io/`, `server/routefinder/`, `server/audio/` | Cache formats, packets and compression, pathfinding, sound |
| `server/wsdeflate/`, `server/dotenv/`, `server/log/` | WebSocket compression, `.env` files, log lines |
| `server/bridge/` | What the web client and the lite client share to be played by the SDK |
| `server/mapview/` | The world map page, and the viewer that draws single objects |
| `server/webhost/` | The browser side of the web client: canvas, input, sockets, storage, sound |
| `server/setup/` | The page that edits `world.json` |
| `server/previews/` | Server and client in one program: tests of the Grand Exchange's screens, and pictures of them |

A browser starts WebAssembly only from JavaScript, so `server/webhost/host.js` is JavaScript. The build
writes `client.js`, which starts the client through it, and the pages hold no more than the lines that load these. What a
page does belongs in Blood, in `client.Tools` and `client.BotForm`. Do not add logic to the JavaScript.

> The game began as a copy of [LostCity](https://github.com/LostCityRS), and `server/content` still is one, with changes of
> ours. **[server/PATCHES.md](server/PATCHES.md)** lists what is meant to differ, why, and which test guards it. Read it
> before you take in a newer version of theirs.

### Engine (`server/engine/`)

The game server handling world simulation, player logic, and network protocol. `server/app` runs it.

```
engine/
├── src/
│   ├── engine/    # The world: entities, zones, scripts, Grand Exchange
│   ├── network/   # Packets from and to the clients
│   ├── web/       # What the web server learns of the world
│   └── util/
├── config/        # The settings of a world
├── public/        # Static assets (images, soundfont). Built clients are served
│                  # directly from server/webclient/out — do NOT copy client.js here,
│                  # it would shadow fresh builds
├── view/          # Page templates (bot.ejs for bot interface)
└── data/          # Runtime game data and settings
```

The programs of the server work in this folder, so start them in `server/engine`.

### WebClient (`server/webclient/`)

Browser-based game client.

```
webclient/
├── src/
│   ├── client/    # Login, scenes, interfaces, packets
│   ├── dash3d/    # The 3D world
│   ├── graphics/  # Fonts, sprites, canvas
│   ├── config/    # Types of the cache
│   ├── io/        # Files on demand
│   └── bot/       # Bot-specific modules: panels, packet log
├── web/           # The WebAssembly module
├── build/         # The program that builds the bundles
└── out/           # Built client bundles
    ├── standard/  # Standard client output
    ├── bot/       # Bot client output
    └── viewer/    # Every object in the game on one page
```

### Gateway (`server/gateway/`)

WebSocket relay service connecting game clients to SDK automation scripts. The types of its messages are in
`sdk/wire`, because the SDK and both clients speak them too.

---

### Root Level

| Command | Description |
|---------|-------------|
| `blood run launcher.main` | Interactive menu |
| `blood run gateway.main` | Start the gateway |
| `blood check [package]` | Check types |
| `blood lint [package]` | Check style |
| `blood test [package]` | Run the tests |

A package is given by its folder, such as `blood test sdk`. Without one, the command takes all of them, which needs
several GB of memory.

The interactive menu provides options to:
- Start the game server
- Update the source
- Run web or Java client
- Build clients

### Engine (`cd server/engine`)

| Command | Description |
|---------|-------------|
| `blood run app.game.main` | Start the server |
| `blood run app.game.main -- pack` | Pack the content that changed |
| `blood run app.services.main -- login` | Start one server of its own: `login`, `friend`, `logger` or `hiscores` |
| `blood run packer.main -- build` | Pack game content |
| `blood run packer.main -- clean` | Delete the packed game, and the files in `data/symbols` that editors use. `git checkout data/symbols` brings those back |
| `blood run setup.main` | Configure server environment |
| `blood run packer.admin.main` | List what an operator can do to players, databases and keys |

**Database commands:**
| Command | Description |
|---------|-------------|
| `blood run app.migrate.main -- deploy` | Apply SQLite migrations |
| `blood run app.migrate.main -- pending` | Exit with 0 if there is nothing to apply |
| `blood run app.migrate.main -- reset --force` | Reset SQLite database. Deletes every account |

Accounts are kept in SQLite only. Migrations are in `server/accounts/migrations.blood`.

### WebClient (`cd server/webclient`)

| Command | Description |
|---------|-------------|
| `blood run client.build.main` | Build client bundles (standard + bot) |
| `blood run client.build.main -- dev` | Build in development mode |

No copy step is needed after building — the engine serves the built bundles
directly from `server/webclient/out`.

### Collision data (`sdk/collision-data.json`)

The map that `walk_to` finds its way with. A bot reads it when it first looks for a way. It's ~28MB but compresses
to ~4MB in git, so it's tracked — a clone works without any fetch step.

Regenerate it after map changes, or pull from a different server:
```sh
blood run sdk.fetch_map.main -- --force
blood run sdk.fetch_map.main -- --force --server=http://localhost:8888
```
The server can also be set with `COLLISION_SERVER`. **Commit the result**, or bots find
their way on an old map.

---

## Workflow

**Use the launcher provided** - it handles a lot of common use cases. We're trying to reduce the barrier to entry by providing an all-inclusive program.

### Content Development
```sh
cd server/engine && blood run app.game.main
# Server watches for script/config changes and auto-repacks
```

### Engine Development
```sh
blood run launcher.main
# "Advanced Options", then "Start Server (engine dev)": restarts on .blood file changes
```
