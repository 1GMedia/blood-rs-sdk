# Blood RS SDK

[RS-SDK](https://github.com/MaxBittker/rs-sdk) by Max Bittker, rewritten in [Blood](https://github.com/anomalyco/blood): the game engine, the servers, the browser client, the SDK and all the tools. Works out of the box - tell it what to automate!

**[See it at bots.whop.site/blood](https://bots.whop.site/blood)**

<div align="center">
    <a href="https://cdn.jsdelivr.net/gh/1GMedia/blood-rs-sdk@6435f2fa4cea97a61ccd6cdf785f9342718e762f/docs/media/blood-rs-sdk.mp4"><img src="docs/media/blood-rs-sdk.webp" alt="The Blood RS SDK video, playing without sound" width="800"></a>
    <br>
    <a href="https://cdn.jsdelivr.net/gh/1GMedia/blood-rs-sdk@6435f2fa4cea97a61ccd6cdf785f9342718e762f/docs/media/blood-rs-sdk.mp4">Watch it with sound (90 seconds)</a>
</div>

<div align="center">
    <img src="docs/media/promo.gif" alt="RS-SDK Demo" width="800">
</div>

[![Discord](docs/media/discord.svg)](https://discord.gg/3DcuU5cMJN)
[![Hiscores](docs/media/hiscores.svg)](https://rs-sdk.maxbittker.com/hiscores)
[![Listed on blood.so](https://blood.so/badges/1gmedia--blood-rs-sdk.svg)](https://blood.so/project/1gmedia--blood-rs-sdk/?utm_source=github&utm_medium=badge)

## What is RS-SDK?

RS-SDK is a research-oriented starter kit for runescape-style bots, including an SDK, agent documentation and bindings, and a server emulator.

Build and operate bots within a complex economic role-playing MMO. You can automate the game, level an account to all 99s, and experiment with agentic development techniques within a safe, bot-only setting.

The goals of this project are to provide a rich testing environment for goal-directed program synthesis techniques (Ralph loops, etc), and to facilitate research into collaboration and competition between agents.

![Task Length Distribution](docs/media/task_length.svg)

There is currently a [leaderboard](https://rs-sdk.maxbittker.com/hiscores) for bots running on the demo server, with rankings based on highest total level per lowest account playtime.

See the [benchmark comparing models](https://github.com/MaxBittker/rs-bench) for evaluation results across different LLMs.

> [!NOTE]
> RS-SDK is a fork of the LostCity engine/client, an amazing project without which rs-sdk would not be possible. 
> Find their [code here](https://github.com/LostCityRS/Server) or read their [history and ethos](https://lostcity.rs/t/faq-what-is-lost-city/16)

## What is Blood RS SDK?

It is the same kit, with the same game and the same way of working. What changed is the language: every program that was TypeScript is now Blood, about 121,000 lines of it. You need neither Node nor Bun.

- **Engine and servers** - the game world, login, friends, logging and the website
- **Clients** - the browser client, as WebAssembly, and the headless lite client
- **Gateway, SDK and MCP server** - what your scripts and your AI agent talk to
- **Tools** - the packer for the game data, and the compiler for RuneScript, the language of the game's own content

A bot script reads much as before. In TypeScript it was `await bot.chopTree()`, and in Blood it is `bot.chop_tree("")?`.

Bots written in Blood can play on the demo server too, which runs the original.

### What it gains

| | RS-SDK in TypeScript | Blood RS SDK |
|---|---|---|
| Server's work for one game tick, 200 bots | 32.5 ms | **10.4 ms** |
| Server's memory, 200 bots | 668 MB | **231 MB** |
| Server's processor use, 200 bots | 17.4% of a core | **6.6%** |
| Server's start | 1.30 s | **0.37 s** |
| Server program on disk | 186 MB, Bun and the packages it needs | **13 MB** |
| Packing all the game data | 15.6 s | **3.7 s** |
| Checking the code again after changing one line | 39.6 s | **2.2 s** |
| Browser client, login to first picture | 1.20 s | **0.69 s** |
| Browser client's memory in the game | 517 MB | **358 MB** |

Each figure is the middle of three runs on one machine, with 4 cores of a 2.1 GHz Intel Xeon and 16 GB of memory. Other programs were running while the browser client was measured. Blood remembers what it checked before, and the original's checks start over each time.

It does not win everywhere. The game runs at the same speed for players, the browser client draws as many pictures per second as before, and its download is larger: 2.2 MB instead of 1.2 MB.

It is early, and rough around the edges. [PORTING.md](PORTING.md) says what replaced what, what was left out, and what behaves differently on purpose.

## How it works

It works like RS-SDK, and has the same parts:

```text
your script or AI agent  ->  SDK  ->  gateway  ->  game client  ->  game server
```

rs-sdk runs against an enhanced web-based client (`botclient`, compiled to WebAssembly) which connects to the LostCity 2004scape server emulator.

There is a gateway server which accepts connections from botclient and SDK instances, and forwards messages between them based on username.
Once connected to the gateway, the botclient relays game state to the SDK and
dispatches low-level actions such as `bot.send_walk(x, z)` from the SDK. Dispatch
success is not confirmation that the game server applied the intended effect.

This means that the SDK can't talk directly to the game server, but must go through a client: the browser botclient or the headless lite client (`server/lite`).

You choose where a bot plays when you create it:

| Server | Command |
|---|---|
| The demo server, by default | `blood run bots.create.main -- {username}` |
| A server on your own computer | `blood run bots.create.main -- {username} --local` |
| Any other server | `blood run bots.create.main -- {username} --server=play.example.com` |

You don't need to run your own gateway or web client bundler in order to run automations against the demo server, but you may choose to if you are fixing bugs or adding features to the rs-sdk project. [Running the server locally](#running-the-server-locally) says how.

A browser starts WebAssembly only from JavaScript, so `server/webhost/host.js` lends the client its canvas, input,
sockets, storage and sound. It holds no game logic. The game's own content in `server/content` is RuneScript.

## Getting Started:

You need [Blood](https://github.com/anomalyco/blood) 0.0.26, the version that `workspace.blood` names. There is nothing else to install. If you have another version, add this one with `blood toolchain install 0.0.26`. `blood` then uses it in this repository by itself.

```sh
git clone https://git.cafe/rs-sdk/blood-rs-sdk
cd blood-rs-sdk
blood --version
blood pkg fetch  # once: downloads the few Blood packages it uses
```

Without that last step every command here ends with "run blood pkg fetch". `blood run` works only inside the repository.

Out of the box, you can connect to the provided demo server, choose a name that is not already taken!

With claude code:
```sh
claude "start a new bot with name: {username}"
```
Manually:
```sh
blood run bots.create.main -- {username}
```

Use MCP `execute_code` for interactive play; it opens a browser client for the
bot automatically. Keep that browser tab running when switching to a saved
script. To start the client manually, open
`https://rs-sdk.maxbittker.com/bot?bot={username}&password={PASSWORD}` with the
credentials from `bots/{username}/bot.env` (use your server's origin for a local
or custom server).

Standalone scripts drive an attached game client and never start one. For
large fleets of many bots, the optional headless lite client avoids maintaining
many browser tabs. Run one process per bot and leave it running:
```sh
blood run lite.runner.main -- {username}
```

Then, in another terminal:
```sh
blood run bots.{username}.main
```
Without a client the script exits with `No game client is attached`. The name in this command is in small letters, and
one that starts with a digit has `bot_` before it: `bots.create.main` prints the command for your bot.

The first start of each program compiles it, which can take some minutes. For a fleet, build the lite
client once and start the binary for each bot:
```sh
blood build lite.runner.main -o lite-runner
./lite-runner {username}
```
The client ends when it loses the game, as when the server restarts. With `./lite-runner {username} --stay`
it logs in again by itself until you stop it. The clients of one machine then also take turns to log in, 4 at
a time, because a server refuses an address that logs in too often: 50 bots take about 5 minutes to get in,
after a restart of the server too. A script goes on after such a break if its `RunOptions` have
`on_disconnect: .Ignore`.

Many bots with different scripts can also share one process, which takes a small part of the memory:
```sh
blood build bots.crew.main -o crew
./crew list.txt
```
[server/crew](server/crew/README.md) tells what goes into the list and how to add your scripts.

## Agent API and knowledge

The exact generated API surface is documented in
[`sdk/API.md`](sdk/API.md). Methods for whole tasks, such as `bot.chop_tree`,
attempt to observe their effect in the game; low-level `bot.send_...` methods confirm
that the game client dispatched an action and do not prove the server applied it.

MCP `execute_code` snippets are Blood code with a connected `bot`, `log` and
`output` in scope. Standalone files under `bots/<name>/` are programs with a
`main` of their own that connects through `sdk.Run`;
see [`learnings/README.md`](learnings/README.md) for copyable examples and
[`mcp/README.md`](mcp/README.md) for `execute_code` behaviour.

Chat is shown by default. Note that seeing other players' chat exposes the bot to scamming and prompt-injection attempts; opt out with `SHOW_CHAT=false` in the bot.env file (or `blood run bots.create.main -- <name> --no-chat`).

Warning: The demo server is offered as a convenience, and we do not guarantee uptime or data persistence. Hold your accounts lightly, and consider hosting your own server instance. Please do not manually play on the demo server. 




## Gameplay Modifications

This server has a few modifications from the original game to make development and bot testing easier:

- **Faster leveling** - The XP curve is accelerated and less steep.
- **Infinite run energy** - Players never run out of energy 
- **No random events** - Anti-botting random events are disabled 


## Running the server locally

Running the server locally has many advantages, primary being the ability to set a high tickrate. 

The simplest way is the launcher. The first time it opens a settings page: save the settings, press Ctrl+C
and start the launcher again. It then offers to start the server, build the web client and more:

```sh
blood run launcher.main
```

"Start Server" doesn't build the web client. Choose "Advanced Options", "Build Web Client" once, or the game page
in the browser has no script to load. The gateway is a program of its own, which you start yourself as below.

To start the parts yourself, you want the web client built once and the other two running:

```sh
# Web client, again after each change to it
cd server/webclient && blood run client.build.main
```
```sh
# Game engine. The first start packs the game's content
cd server/engine && blood run app.game.main
```
```sh
# Gateway (bridges SDK <-> bot client)
blood run gateway.main
```

The game is then at `http://localhost:8888`. The gateway listens on `ws://localhost:7780` by default (configurable via `AGENT_PORT` env var).

The engine keeps its settings in `server/engine/data/config/world.json`. Environment variables win over that file, and some settings, such as the three below, are only environment variables. Each program also reads variables from a `.env` in the folder it starts in, here `server/engine/.env`; a variable that is already set wins. A `.env` from an older checkout is turned into `world.json` once.

- `NODE_TICKRATE` is the tickrate in ms (default is 400, try 200 or 30 for faster gameplay, especially useful for headless testing): `NODE_TICKRATE=200 blood run app.game.main`. You can also change it at runtime with the in-game `::speed <ms>` command (minimum 20ms, doesn't persist across restarts).
- `NODE_PROFANITY_FILTER=false` disables the chat profanity filter (default on). The server censors chat before broadcasting and injects the setting into the browser client; headless lite runners have no config channel from the server, so also set `PROFANITY_FILTER=false` in the bot's `bot.env` (or process env) to stop their local re-censoring.
- `GE_ENABLED=false` turns the Grand Exchange off, see below.

### Connect a bot to the local gateway

The `SERVER` variable in `bot.env` controls where the bot connects. `blood run bots.create.main -- <botname> --local` makes a bot for a local server, with these lines in `bots/<botname>/bot.env`:

```sh
SERVER=localhost:8888
GATEWAY_URL=ws://localhost:7780
```

To turn an existing bot into a local one, put them there yourself or **leave `SERVER` blank**.

When `SERVER` is empty, all connection paths (scripts, CLI) default to `ws://localhost:7780`.

When `SERVER` is set to a hostname (e.g. `rs-sdk.maxbittker.com`), they connect to `wss://{SERVER}/gateway` instead.

## Development checks

From the repo root:

```sh
blood check sdk          # types, for one package. Without a name, for all of them
blood lint sdk
blood test sdk
blood run sdk.api_docs.main -- --check
```

`blood run sdk.api_docs.main` regenerates the API reference. With `--check` it fails when that document
does not match the public functions and types of `sdk`. See [DEVELOPERS.md](DEVELOPERS.md) for the layout of the source.

## Disclaimer

This is a free, open-source, community-run project.

The goal is strictly education and scientific research.

LostCity Server was written from scratch after many hours of research and peer review. Everything you see is completely and transparently open source.

We have not been endorsed by, authorized by, or officially communicated with Jagex Ltd. on our efforts here.

You cannot play Old School RuneScape here, buy RuneScape gold, or access any of the official game's services! Bots developed here will not work on the official game servers.


## License
This project is licensed under the [MIT License](https://opensource.org/licenses/MIT). See the [LICENSE](LICENSE) file for details.

### Grand Exchange

The server includes a player-funded Grand Exchange at Varrock west bank, with a
5% seller tax and a public price dashboard at `/market`. To run without GE, set
`GE_ENABLED=false` in the engine's environment and restart the server (no content
rebuild needed). It defaults to `true`. Disabling GE restores the ordinary bank
table and hides the teller and market link,
and the SDK reports `ge_unavailable` when asked to use GE. See the
[market API and player guide](sdk/MARKET.md) and
[maintenance notes](docs/grand-exchange.md).
