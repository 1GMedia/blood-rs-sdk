# SDK

The package `sdk` controls bots and reads game state. [API.md](API.md) lists all of it.

## CLI

Dump world state for a connected bot:

```bash
blood run sdk.cli.main -- <username> <password> [--server <host>]
```

Send or read chat without taking control of the bot (uses an `observe`-mode
connection: observers may send `say` and nothing else, and never pre-empt the
bot's controller):

```bash
blood run sdk.chat.main -- <botname> "message"     # send
blood run sdk.chat.main -- <botname>               # recent chat
blood run sdk.chat.main -- <botname> --watch       # tail live
```

Examples:

```bash
# Demo server (default)
blood run sdk.cli.main -- mybot secret

# Local server
blood run sdk.cli.main -- mybot secret --server localhost

# Via env vars
USERNAME=mybot PASSWORD=secret SERVER=localhost blood run sdk.cli.main
```

Output:

```
# World State
Tick: 15095 | In Game: true

## Player
Name: Max (Combat 17)
Position: (2965, 3374) Level 0
In Combat: Man HP: 6/7
  -> Dealt 3 damage (2 ticks ago)

## Skills
Attack: 34 (4,400 xp)
Defence: 1 (0 xp)
...

## Inventory
- Bronze sword x1 [Wield]

## Nearby NPCs
- Man (Lvl 2) HP: 6/7 [in combat] - 1 tiles [Talk-to, Attack]
...
```

## Reporting SDK Bugs

When the SDK has a bug or rough edge, first find a workaround, then file a report. One command, no auth needed:

```bash
blood run sdk.bug_report.main -- "incorrect results from bot.foo(), had to use bot.send_foo() instead for xyz reason."
```

Important note: The game itself is extremely well tested and complete, it's not buggy. If you can't figure out how to do something, don't blame the game, blame your assumptions and keep investigating. File a bug report _after_ you figure out
what's going on, don't just assume the game is broken because you got confused, and give up. The SDK is a thin layer on top of the game, and the game is the source of truth.

After filing the bug, keep working on your goal!

## Programmatic Usage

A bot program is a Blood program with the package `sdk`. `sdk.Run` finds the login in
`bots/<name>/bot.env`, connects, reports the end and disconnects:

```blood
namespace bots.mybot

pub fn main() -> u8 {
    provide { sdk.Online } {
        let run = sdk.Run.new("mybot")
        let bot = run.connect() ?? return 1
        run.finish(try play(mut bot), mut bot)
    }
}

priv fn play(mut bot: sdk.Bot) needs { sdk.Online } fails { sdk.Halt } {
    let player = bot.state.player ?? return
    sdk.Link.log("Player: ${player.name} at (${player.world_x}, ${player.world_z})")

    // High-level actions wait for their effects.
    let r = bot.chop_tree("^tree$$")? // Waits for logs in the inventory
    if !r.success { fail .Stopped { why: r.message } }
    let _ = bot.burn_logs("^logs$$")? // Waits for Firemaking experience
    let _ = bot.walk_to(3200, 3200)? // Finds the way and waits for the arrival

    // Single actions return once the game client did them.
    let _ = bot.send_walk(3200, 3200)?
}
```

Create one with `blood run bots.create.main -- mybot`, open a game client for it, leave that
running, and start the program with `blood run bots.mybot.main`.

A failed run ends with exit code 1. A program that does without `sdk.Run` calls
`sdk.connect(sdk.Config { username: "mybot", password: "secret", gateway_url: "wss://rs-sdk.maxbittker.com/gateway" })?`
itself.

### Opening a Browser Client

To actually see your bot in-game, open a browser to the bot client URL:

```
https://rs-sdk.maxbittker.com/bot?bot=mybot123&password=test
```

A program that connects with `Config.launch_browser` set to `.Auto`, its default, opens that page by
itself when the bot has no client. `sdk.Run` never does.

## Connection Configuration

| Field of `sdk.Config` | Default       | Description                                          |
| --------------------- | ------------- | ---------------------------------------------------- |
| `username`            | required      | Bot to control (max 12 chars)                        |
| `password`            | `""`          | Gateway authentication                               |
| `gateway_url`         | `""`          | Full WebSocket URL (e.g. `wss://server.com/gateway`) |
| `host`                | `"localhost"` | Gateway hostname (ignored if `gateway_url` is set)   |
| `port`                | `7780`        | Gateway port (ignored if `gateway_url` is set)       |
| `action_timeout`      | `60_000`      | Action timeout in ms                                 |
| `auto_reconnect`      | `true`        | Reconnect when the connection is lost                |

### Direct gateway

For `rs-sdk.maxbittker.com`, `connect` and the lite runner first try the
gateway's own port, `wss://rs-sdk.maxbittker.com:7443`. State frames arrive
compressed (about 6x smaller), and nothing is relayed through the game server.
If that port doesn't answer within 3 seconds they use
`wss://rs-sdk.maxbittker.com/gateway` as before. Set `GATEWAY_DIRECT=false` to
skip the check.

### Private gateway for a fleet

If your lite runners and the scripts that control them run on one machine, run
the gateway there too. Bot state then stays on that machine and only game
traffic goes to the server.

```bash
GATEWAY_HOSTNAME=127.0.0.1 LOGIN_SERVER=false blood run gateway.main   # ws://127.0.0.1:7780
```

Add `GATEWAY_URL=ws://127.0.0.1:7780` to each bot's `bot.env`. The lite runner,
bot programs, `sdk.cli`, `sdk.chat` and the MCP server all honor it. With `LOGIN_SERVER=false` the gateway accepts any password, so keep it on
`127.0.0.1`. Bots in a browser tab always use the game server's `/gateway`, and
bots on a private gateway don't appear in the server's public `/status`.

## Two layers

Everything that waits fails with `sdk.Halt` when nothing can go on, so it is called with `?`.

### Single actions

They match the messages of the game client and return once the game **acknowledges** them.

```blood
bot.send_walk(x, z)?
bot.send_interact_loc(x, z, loc_id, option)?
bot.send_interact_npc(npc_index, option)?
bot.send_shop_buy(slot, amount)?
```

### Whole tasks

They return an `Outcome` once the **effect** is complete.

```blood
bot.chop_tree("^tree$$")? // Waits for logs OR tree disappears
bot.burn_logs("logs")? // Waits for Firemaking experience
bot.buy_from_shop("tinderbox")? // Waits for item in inventory
bot.walk_to(x, z)? // Finds the way, waits for arrival
```

## State

`bot.state` is the newest state. It changes only during calls that wait.

```blood
let tick = bot.state.tick
let logs = bot.item("logs")
let chicken = bot.npc("chicken")
let tree = bot.loc("^tree$$")

// Wait for conditions. False if the time passed first.
let many = bot.wait_until(30_000, { s => s.inventory.len() > 5 })?
```

## Architecture

```
┌─────────────────┐       ┌─────────────────┐
│  Your program   │       │  Remote Server  │
│                 │       │  ┌───────────┐  │
│                 │       │  │  Gateway  │  │
│                 │       │  │   :7780   │  │
│                 │       │  └─────┬─────┘  │
│  ┌───────────┐  │ ws:// │        │        │
│  │  sdk.Bot  │──┼───────┼────────┤        │
│  └───────────┘  │       │  ┌─────┴─────┐  │
└─────────────────┘       │  │ Web Client│  │
                          │  └───────────┘  │
                          └─────────────────┘
```

## Example program

See `bots/_template/script.blood` for a complete starter example, or create a new
bot with `blood run bots.create.main -- <username>` and run its program:

```bash
blood run bots.<username>.main
```

## Grand Exchange

GE can be disabled by the server (`GE_ENABLED=false`). GE actions then return
`reason: "ge_unavailable"` with a clear message, and public market reads fail with
`sdk.MarketError.Unavailable`. `status()` of a `sdk.MarketClient` tells beforehand.

Use `bot.market()?` and its `items`, `item` and `history` for public
prices and volume. See [MARKET.md](MARKET.md) for the HTTP API, the standalone
`sdk.MarketClient`, and in-game trading instructions. All trading and collection
happen at Varrock west bank. Use `bot.open_ge()`, `bot.place_offer()`,
`bot.cancel_offer()`, `bot.collect_offer()` and `bot.collect_all()` for verified
trading, and `bot.ge()` for your offers and collectible balances.
MCP agents can read prices with `get_market` without connecting a character.
