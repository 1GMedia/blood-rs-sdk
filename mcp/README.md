# RS-Agent MCP Server

MCP (Model Context Protocol) server for controlling RS-Agent bots. Supports multiple simultaneous bot connections.

## Quick Start (Claude Code)

Claude Code auto-discovers the MCP server via `.mcp.json`. Just:

1. **Install [Blood](https://github.com/anomalyco/blood)** 0.0.26, so that `blood` is on your `PATH`.

2. **Prepare the server, from the project root:**

   ```bash
   blood pkg fetch
   blood build --dev rsmcp.main -o mcp/rsmcp
   ```

   This takes about a minute. Without the build, the server compiles when your coding tool first
   starts it, and the tool may stop waiting before that is done. After an update of the SDK the
   next start takes longer again (about 10 seconds), or run the build again first.

3. **Create a bot (if you haven't):**

   ```bash
   blood run bots.create.main -- mybot
   ```

4. **Open the project in Claude Code** — it will prompt you to approve the MCP server.

5. **Control your bot:**
   ```
   Execute code on "mybot" to chop some trees
   ```

### Starting it from another folder

The tool configurations start the server with `blood run rsmcp.main`, which works only inside the
repository. For a tool that starts its servers somewhere else, give the full path of the built
`mcp/rsmcp` as the command. It finds the repository from its own place. Build it again after an update.

## Tools

### `get_market`

Public Grand Exchange research without a bot connection or controller takeover:
Use `get_market` with `operation: "status"` to check whether the server enables GE.
Disabled servers return a clear `ge_unavailable` error for market data reads.

```json
{
  "origin": "http://localhost:8888",
  "operation": "items",
  "query": "logs",
  "sort": "buyValue",
  "days": 7
}
```

Operations: `status`, `items`, `item` (requires `item_id`), `history` (requires `item_id`).
Use the game HTTP origin, not the gateway port. This tool cannot trade or read
private offers. See [the GE guide](../sdk/MARKET.md) for typed options and trading
through `bot.open_ge()`, `bot.place_offer()`, `bot.cancel_offer()` and collection.

### `execute_code`

Compile Blood and run it on a bot, in a process of its own. Each call connects with
the credentials in `bots/{name}/bot.env`, and opens a browser game client if the
bot has none; leave that running if you switch to a standalone program.

The code is a function body. In scope are `bot` (an `sdk.Bot`), `args`, `log(value)`,
which prints, and `output(value)`, which hands over the result: any value with a JSON
form. Calls that wait fail when the connection is lost or the time is over, so put a
`?` behind them. Any other error can go through `?` as well and ends the run.

It opens one when the bot has no client, and also when the bot's client has
stale state, and then the new client takes over the login. If you run the
client yourself (another browser, the lite runner, another machine), set
`AUTO_LAUNCH_BROWSER` in `bot.env` or in the MCP server's `env`. Use `false`
to never open a client, or `true` to open one only when the bot has no client.
`auto` is the default.

Each bot runs one execution at a time: a new call cancels the one still running.
Timeout, MCP cancellation, or a newer call stops further SDK waits and action
packets, including those inside `walk_to`; packets already sent may still take
effect. Different bots run concurrently. If world state is stale, the code
still runs and the output starts with a warning.

```json
{
  "bot_name": "mybot",
  "code": "if bot.loc(\"^tree$$\") is .Some(tree) {\n    let r = bot.chop_tree(tree)?\n    log(\"Chopped: ${r.message}\")\n}\noutput(bot.state.inventory)"
}
```

Pass values through `args` instead of splicing them into the code string, and
use `world` to choose how much state comes back (`brief` by default, `full`, or
`none` when calling in a loop):

```json
{
  "bot_name": "mybot",
  "code": "let to = std.json.decode<Vec<i32>>(std.json.encode(args))?\noutput(bot.walk_to(to[0], to[1])?)",
  "args": [3222, 3218],
  "world": "none"
}
```

To reuse a routine, give `script` the path of a program (absolute, or relative to the
repo root) in place of `code`. It is the same kind of program as
[`bots/_template/script.blood`](../bots/_template/script.blood), so `blood run` starts it
too. It can use the other files in its folder, reads `args` with `sdk.run_args()` and
hands over a result with `sdk.output(value)`.

#### How long a call takes to compile

The server compiles the SDK when it starts, and calls wait for that. The compiler keeps
what it built, so later calls and later sessions compile only the code of the call. That took
2 to 7 seconds on a busy machine; code with an error came back in about 1 second. Programs
are built one after the other, in `~/.cache/rs-mcp` (or under `XDG_CACHE_HOME`), and run at
the same time. What the compiler keeps for them is there too. When a server starts and that is
above 500 MB, it clears it and compiles the SDK again.
The time that took is in the server's log: `[MCP] mybot: compiled in 1520 ms`.
`BLOOD` names the compiler if it is neither in `~/.blood/bin` nor on the `PATH`.

Results include a readable text block for the model, plus `structuredContent`
for code-mode harnesses (it matches the tool's `outputSchema`):

```
{
  ok: boolean,
  result: unknown,          // the value given to output (credentials redacted), or null
  logs: string[],
  error: { kind, message, activeActions } | null,
  elapsedMs: number,
  world: { player, skills, inventory, equipment, dialog, modal, nearby, messages, ... } | null,
}
```

`error.kind` is one of `exception`, `compile_error`, `timeout`, `superseded` (a newer call for
the same bot replaced this one), `cancelled`, `not_connected` or
`invalid_input`. Nearby lists are `{ total, items }`, capped by the
`world` option only, so a probe on a quiet tile has the same shape as the
result on a busy one.

### `list_bots`

List the bots used so far. `connected` says whether the last run reached the game.

```json
{ "bots": [{ "name": "mybot", "username": "mybot", "connected": true }], "count": 1 }
```

### `disconnect_bot`

Stop the code that a bot is running and take the bot off the list. Its argument is `name`.

## Resources

The server exposes API documentation as a resource:

- `file://../sdk/MARKET.md` — GE workflow, market data, receipts and recovery.
- `file://../sdk/API.md` — Generated reference of the package `sdk`

## Manual Setup (without auto-discovery)

If you're not using Claude Code's auto-discovery, add to your MCP client config:

```json
{
  "mcpServers": {
    "rs-agent": {
      "command": "blood",
      "args": ["run", "rsmcp.main"],
      "cwd": "/path/to/rs-sdk"
    }
  }
}
```

Or run directly for testing:

```bash
blood run rsmcp.main
```

## Architecture

```
mcp/
├── main.blood      # The server: reads calls from stdin, and a crew carries them out
├── tools.blood     # Tool definitions and their arguments, get_market
├── execute.blood   # execute_code: compile, run, look at the world, describe
├── workshop.blood  # The small workspace in which a call's code is compiled
├── desk.blood      # Which bot runs what, and what has to stop
└── console.blood   # Bounded output of one run
```

Each server process has a folder in `$TMPDIR` (or `/tmp`) that only its user can read. It
holds one workspace per bot, with copies of the SDK's sources, and goes away with the server.

## Troubleshooting

**"Bot not found"**

- Create the bot first: `blood run bots.create.main -- {name}`
- Check `bots/{name}/bot.env` exists

**"Connection failed"**

- Check the gateway is running
- Verify credentials in `bots/{name}/bot.env`

**MCP server not appearing in Claude Code**

- Check that `blood --version` works in the shell that starts Claude Code
- Check `.mcp.json` exists at project root
- Restart Claude Code

## API Reference

See [`sdk/API.md`](../sdk/API.md) for the full auto-generated API documentation.
