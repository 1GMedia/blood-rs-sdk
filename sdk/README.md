# BotSDK

SDK for controlling bots and reading game state.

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

## Writing a bot

A bot is a Blood program that depends on the package `sdk`. `sdk.Run` finds the login, connects,
reports how the run ended and gives the exit code.

`blood run bots.create.main -- mybot` makes a new bot with a login and a first program in `bots/mybot/`:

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
    sdk.output(bot.chop_tree("^tree$$")?)  // Waits for logs in the inventory
    sdk.output(bot.burn_logs("logs")?)   // Waits for Firemaking experience
    sdk.output(bot.walk_to(3200, 3200)?)  // Finds the way, opens doors and waits until it is there
}
```

Open a game client for the bot, leave that running, and start the program:

```bash
blood run bots.mybot.main
```

`Run` reads the login from `bots/mybot/bot.env`, or from `BOT_USERNAME` and `PASSWORD`. To connect
without it, fill in a `Config`:

```blood
let bot = sdk.connect(sdk.Config { username: "mybot", password: "secret", gateway_url: "wss://rs-sdk.maxbittker.com/gateway" })?
```

[API.md](API.md) lists every function and type.

### Opening a game client

A bot needs a game client that plays the character. `sdk.Run` never starts one. `sdk.connect` opens one
in your browser if none is running, unless the `Config` says `launch_browser: .Never`. You can also open
the page yourself:

```
https://rs-sdk.maxbittker.com/bot?bot=mybot123&password=test
```

The lite client needs no browser and little memory. It reads `bots/<name>/bot.env`:

```bash
blood run lite.runner.main -- mybot
```

## Connection Configuration

The most used fields of `sdk.Config`:

| Field             | Default       | Description                                          |
| ----------------- | ------------- | ---------------------------------------------------- |
| `username`        | required      | Bot to control (max 12 chars)                        |
| `password`        | `""`          | Gateway authentication                               |
| `gateway_url`     | -             | Full WebSocket URL (e.g. `wss://server.com/gateway`) |
| `host`            | `"localhost"` | Gateway hostname (ignored if `gateway_url` is set)   |
| `port`            | `7780`        | Gateway port (ignored if `gateway_url` is set)       |
| `action_timeout`  | `60_000`      | How long the client may take to answer, in ms        |
| `auto_reconnect`  | `true`        | Connects again when the connection is lost           |
| `reconnect_limit` | none          | Gives up after this many ms without a connection     |

### Direct gateway

For `rs-sdk.maxbittker.com`, `connect()` and the lite runner first try the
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

## Two kinds of actions

`bot.send_...` methods do one thing in the game client. Success means that the client did it, not that
the server accepted it.

```blood
let _ = bot.send_walk(3222, 3218)?
let _ = bot.send_interact_loc(3201, 3201, 1276, 1)?  // The place, the loc's id, and its first option
let _ = bot.send_shop_buy(3, 5)?  // Five of what is in slot 3
```

The others see a task through and return an `Outcome` once its **effect** shows. `success`, `reason` and
`message` say how it went. That a tree fell to someone else is an outcome. Only a lost connection, the
end of the time, or `Halt.Stopped` ends the program through `?`.

```blood
let cut = bot.chop_tree("oak")?
if !cut.success { sdk.Link.log(cut.message) }
let _ = bot.buy_from_shop("hammer", 1)?
```

A target is a name pattern (a regular expression without regard to case) or something found before.

## State Access

`bot.state` is the newest state of the world. It changes only during calls that wait.

```blood
let level = bot.state.skill("Woodcutting")
let logs = bot.item("logs")
let hen = bot.npc("chicken")
let furnace = bot.loc("furnace", "smelt")  // The one that offers to smelt

// Waits up to 30 seconds. False if it didn't happen.
let full = bot.wait_until(30_000, { s => s.inventory.len() == 28 })?
```

The newest state may show things that can't be reached, such as an npc behind a fence. A lookup prefers what
can be, and with a last argument of `true` it finds nothing else: `bot.npc("chicken", true)`.

To react in the middle of a task, take the step with a `send_` call and wait for either end:

```blood
let _ = bot.send_walk(3222, 3218)?
let _ = bot.wait_until(20_000, { s =>
    s.player is .Some(me) && (me.hp < 5 || (me.world_x == 3222 && me.world_z == 3218))
})?
```

A second program can watch the same bot while the first one plays. As an observer it can only look and talk,
and it doesn't take the bot over:

```blood
let bot = sdk.connect(sdk.Config { username: "mybot", password: "secret", mode: .Observe })?
loop {
    // False if none came within the time, for example without a game client.
    if bot.next_state(sdk.Link.now() + 10_000)? { sdk.Link.log("Tick ${bot.state.tick}") }
}
```

A lost connection comes back by itself, and calls that wait go on after it. `bot.connection` tells how it
stands, and `bot.wait_for_connection()` waits for it. Only the first connection is not repeated, so that a
wrong password shows at once. To wait for a gateway that is still starting, try again:

```blood
let bot = sdk.Bot.new(sdk.Config { username: "mybot", password: "secret" })
while (try bot.connect()) is .Err(_) { sdk.Link.sleep(5_000) }
```

## Architecture

```
┌─────────────────┐       ┌─────────────────┐
│  Your Script    │       │  Remote Server  │
│  ┌───────────┐  │       │  ┌───────────┐  │
│  │ your code │  │       │  │  Gateway  │  │
│  └─────┬─────┘  │       │  │   :7780   │  │
│        │        │       │  └─────┬─────┘  │
│  ┌─────┴─────┐  │ ws:// │        │        │
│  │  sdk.Bot  │──┼───────┼────────┤        │
│  └───────────┘  │       │  ┌─────┴─────┐  │
└─────────────────┘       │  │ Web Client│  │
                          │  └───────────┘  │
                          └─────────────────┘
```

## Tests

`blood test sdk` runs the unit tests against a scripted gateway. They need no server.

`sdk.live` plays real scenes, such as cooking, banking or a trade between two bots, on a game server on
your machine. Each scene writes a save for a new character, starts a lite client for it, and passes only
if the effect shows in the game. Use a server that is only for tests.

```bash
blood build lite.runner.main -o lite-runner
RS_LIVE_SERVER=localhost:8888 RS_LITE_RUNNER=./lite-runner blood run sdk.live.main -- mining trade
```

Without scene names it plays all of them, which takes about 15 minutes. `--list` shows the names and
`--help` the other settings. A new scene is a line in `sdk/live/scenes.blood`: where the character starts,
what it carries, and what it does.

Keep a scene small, so that a failure is found within a minute:

- Test one mechanic, from a character that starts at the right place with only the items it needs.
- End as soon as the effect shows, or can no longer show.
- Judge by what changed in the game: experience, items, position. That an interface opened, or that the
  bot tried, is no success.
- Do everything through `sdk.Bot`. A scene never reaches into the engine, the saves or the client while it
  runs.
- Log the state at the start, the important steps and the state at the end.

## Grand Exchange

GE can be disabled by the server (`GE_ENABLED=false`). Check `bot.market()?.status()?`. GE actions
return `reason: "ge_unavailable"` with a clear message when it is disabled, and public market reads fail
with `MarketError.Unavailable`.

`bot.market()` gives public prices and volume. See [MARKET.md](MARKET.md) for the HTTP API and in-game
trading instructions. All trading and collection happen at Varrock west bank. Use `bot.open_ge()`,
`bot.place_offer()`, `bot.cancel_offer()`, `bot.collect_offer()` and `bot.collect_all()` for verified
trading, and `bot.ge()` for your offers and collectible balances. MCP agents can read prices with
`get_market` without connecting a character.
