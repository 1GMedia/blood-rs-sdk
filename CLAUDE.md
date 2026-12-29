# RS-Agent Bot Guide

You're here to play the mmo game through the progressive development of botting scripts, starting small then adapting to your desires and ideas.
It is strongly recommended to get started and make the first step towards your goals, then researching and learning as you go.

## First Time Setup

You need [Blood](https://github.com/anomalyco/blood) 0.0.26 (`blood --version`). There is nothing else to install. Run `blood pkg fetch` once after cloning. Run the commands below from the repo root.

**Create a new bot using the setup script:**

Ask the user for a bot name (max 12 chars, alphanumeric). If they skip, use the command without a username to auto-generate a random 9-character name.

```bash
# With custom username
blood run bots.create.main -- {username}

# Auto-generate random username
blood run bots.create.main

# Use local server (sets SERVER=localhost:8888 and GATEWAY_URL in bot.env)
blood run bots.create.main -- {username} --local

# Use a custom server
blood run bots.create.main -- {username} --server=myserver.example.com
```

This automatically creates:

- `bots/{username}/bot.env` - Credentials with auto-generated password
- `bots/{username}/lab_log.md` - Session notes template
- `bots/{username}/script.blood` - Ready-to-run starter script, the program `bots.{username}.main`

In program names (`bots.{username}.main`) the name is in lower case, and has `bot_` in front if it starts with a digit or is a
reserved word such as `create`. `bots.create.main` prints the right command; the script's first line has the name too.

### Start a Game Client (scripts only)

Scripts (`blood run bots.{username}.main`) and `blood run sdk.cli.main` need a running game
client; they never start one. Before running a script, start the headless lite
client in the background and leave it running:

```bash
blood run lite.runner.main -- {username}
```

It logs `Gateway connected, registering as '{username}'` once it's ready. One
process per bot; it exits non-zero if the game session ends, or logs in again by
itself if `--stay` follows the username. Without the client, a
script exits with `No game client is attached`. MCP `execute_code` doesn't need
this step; it opens a browser client itself.

### Quick Start

1. Build the MCP server: `blood pkg fetch`, then `blood build --dev rsmcp.main -o mcp/rsmcp`. It takes about a minute, once. Without it the server compiles when it first starts, and your tool may give up waiting
2. Open project in your AI coding tool — the MCP server will be available automatically
3. Control your bot with suggestions.

### Tools

| Tool                           | Description                                    |
| ------------------------------ | ---------------------------------------------- |
| `execute_code(bot_name, code)` | Run code on a bot. Auto-connects on first use. |
| `list_bots()`                  | List connected bots                            |
| `disconnect_bot(name)`         | Disconnect a bot                               |

### Example

```
execute_code
  bot_name: "mybot"
  code:
```

```blood
// Just execute - auto-connects on first use
if bot.state.player is .Some(p) { log("Position: ${p.world_x}, ${p.world_z}") }

// Chop trees for 1 minute
let end = sdk.Link.now() + 60_000
while sdk.Link.now() < end {
    let r = bot.chop_tree("^tree$$")?
    if !r.success { log(r.message) }
}

output(bot.state.inventory)
```

See `mcp/README.md` for detailed API reference.

The code is the body of a function. `bot` is the connected `sdk.Bot`, `args` holds your arguments, `log(value)` prints, and
`output(value)` hands over the result. Put `?` behind every call that waits.

## Reporting SDK Bugs

When the SDK has a bug or rough edge, first find a workaround, then file a report. One command, no auth, no permission needed:

```bash
blood run sdk.bug_report.main -- "incorrect results from bot.foo(), had to use raw bot.send_foo() instead for xyz reason."
```

Important note: The game itself is extremely well tested and complete, it's not buggy. If you can't figure out how to do something, don't blame the game, blame your assumptions and keep investigating. File a bug report _after_ you figure out
what's going on, don't just assume the game is broken because you got confused, and give up. The SDK is a thin layer on top of the game, and the game is the source of truth.

After filing the bug, keep working on your goal!

## Session Workflow

This is a **persistent character** - you don't restart fresh each time. The workflow is:

### 1. Check World State First

Before writing any script, check where the bot is and what it has:

```bash
blood run sdk.cli.main -- {username}
```

This shows: position, inventory, skills, nearby NPCs/objects, and more.

**Exception**: Skip this if you just created the character and know it's at spawn.

**Tutorial Check**: The server of this repository starts new characters in Lumbridge, past the tutorial. On another server a character can be in the tutorial area: call `bot.skip_tutorial()?` before running any other scripts there, as the tutorial blocks normal gameplay. Anywhere else the call does nothing.

### 2. Write Your Script

Edit `bots/{username}/script.blood` with your goal. Keep scripts focused on one task. you may write multiple scripts for different tasks and switch between them: each is a file of its own with its own namespace, such as `bots/{username}/fish.blood` with `namespace bots.{username}.fish`.

All bots are one package, so a file that does not compile stops every bot from starting. Try a script with `blood check bots`.

### 3. Run the Script

```bash
blood run bots.{username}.main        # script.blood
blood run bots.{username}.fish.main   # fish.blood
```

### 4. Observe and Iterate

Watch the output. After the script finishes (or fails), check state again:

```bash
blood run sdk.cli.main -- {username}
```

Record observations in `lab_log.md`, then improve the script.

### Chatting Without Taking Control

To talk in-game (or read chat) without disturbing whatever script currently
owns the bot, use the chat CLI — it connects in `observe` mode, which can send
chat (and nothing else) and never pre-empts (or gets pre-empted by) a
controller:

```bash
blood run sdk.chat.main -- {username} "meet me at the bank"     # send public chat
blood run sdk.chat.main -- {username} --to {player} "on my way"  # send a private message
blood run sdk.chat.main -- {username}                            # recent chat
blood run sdk.chat.main -- {username} --watch                    # tail live
```

Public chat is capped at 400 chars per message; `bot.say()` auto-splits longer
text into wire-safe chunks.

Private messages (`bot.dm(name, text)` / `bot.send_private_message(name, msg)`)
reach the target anywhere in the world - no friends-list setup needed - and
show up in `bot.recent_chat()` as kind 3 (received) / 6 (sent). The server accepts one
social packet (say or PM) per tick; `dm()` paces its chunks automatically.

## Script Duration Guidelines

**Start short, extend as you gain confidence:**

| Duration      | Use When                                              |
| ------------- | ----------------------------------------------------- |
| **10s**       | New script, single actions, untested logic, debugging |
| **30s-1 min** | Validated approach, building confidence               |
| **5+ min**    | Proven strategy, grinding runs. USE SPARINGLY         |

A failed 5-minute run wastes more time than five 30 second diagnostic runs. **Fail fast and start simple.**

Look out for "I can't reach" messages - the solution is often to open closed gates or that the item isn't accessible.

Read and grep in the learnings/ and wiki/ folder for tips, skill guides, item and npc locations, and shop information.

## SDK API Reference

For the complete method reference, see **[sdk/API.md](sdk/API.md)** (auto-generated from source).

**Quick overview:** everything is a method of `bot`.

- Methods for whole tasks (`chop_tree`, `walk_to`, `attack`, etc.) attempt to observe method-specific evidence. Check `success`, `reason` and `message` of the `Outcome` they return.
- `bot.send_...` methods are low-level dispatches by the game client. A successful result does not prove the game server applied the effect.
- `bot.state` is the newest state of the world. It changes only during calls that wait.

A target is a name pattern or something found before. A pattern is a regular expression without regard to case; write `$$` for its `$`, as in `"^tree$$"`. `""` takes any.

### Whole tasks: Quick Reference

| Method                          | What it does                                                     |
| ------------------------------- | ---------------------------------------------------------------- |
| `walk_to(x, z, tolerance?)`      | Pathfind to coords, opens doors along the way                    |
| `talk_to(target)`                | Walk to NPC, start dialog                                        |
| `interact_npc(target, option?)`  | Walk to NPC, interact with any option (e.g. `"trade"`, `"fish"`) |
| `interact_loc(target, option?)`  | Walk to loc, interact with any option (e.g. `"mine"`, `"smelt"`) |
| `attack(target)` / `attack_player(target)` | Walk to an NPC or player and start combat              |
| `cast_spell(target, spell)`      | Cast a combat spell on an NPC                                    |
| `pickpocket(target)`             | Pickpocket NPC, detects XP gain vs stun                          |
| `chop_tree(target)`              | Chop tree, wait for logs                                         |
| `mine_rock(target)`              | Mine a rock, wait for ore                                        |
| `pickup_item(target)`            | Pick up ground item                                              |
| `open_door(target)`              | Open a door or gate                                              |
| `open_bank()`                    | Open nearest bank                                                |
| `deposit_item(target, amount?)`  | Deposit item to bank                                             |
| `withdraw_item(target, amount?)` | Withdraw item from bank                                          |
| `close_interface()`              | Close any open modal (shop, bank, book, quest scroll)            |
| `close_shop()` / `close_bank()`  | Close the shop / bank interface                                  |
| `open_shop(target)`              | Open shop via shopkeeper NPC                                     |
| `buy_from_shop(target, amount?)` | Buy item from open shop                                          |
| `sell_to_shop(target, amount?)`  | Sell item to open shop                                           |
| `equip_item(target)`             | Equip from inventory                                             |
| `unequip_item(target)`           | Unequip to inventory                                             |
| `eat_food(target)`               | Eat food, returns HP gained                                      |
| `use_item_on_loc(item, loc)`     | Use inventory item on loc (e.g. fish on range)                   |
| `use_item_on_npc(item, npc)`     | Use inventory item on NPC                                        |
| `burn_logs(target)`              | Light logs with tinderbox                                        |
| `fletch_logs(product)`           | Fletch logs with knife                                           |
| `craft_leather(product)`         | Craft leather with needle                                        |
| `smith_at_anvil(product)`        | Smith bars at anvil                                              |
| `dismiss_blocking_ui()`          | Dismiss level-up dialogs (called automatically by whole tasks)   |
| `navigate_dialog(choices)`       | Auto-click through dialog options                                |
| `skip_tutorial()`                | Skip the tutorial island                                         |

### State and single actions Commonly Used Directly

| Method                                              | What it does                                        |
| --------------------------------------------------- | --------------------------------------------------- |
| `state`                                             | Full world state snapshot                           |
| `state.skill(name)`                                 | Skill info                                          |
| `state.inventory` / `item(pattern)` / `count(pattern)` | Inventory queries                                |
| `npc(pattern)` / `loc(pattern, option?)`            | Find nearby entities                                |
| `player(pattern)` / `state.nearby_players`          | Find other players                                  |
| `ground_item(pattern)` / `scan_ground_items()`      | Find ground items                                   |
| `state.dialog`                                      | Current dialog state                                |
| `send_click_dialog(option)`                         | Click dialog option by its published `index`        |
| `click_dialog(pattern)`                             | Click dialog option by label — prefer this          |
| `send_click_component(id)`                          | Click interface button                              |
| `send_close_modal()` / `send_close_shop()`          | Close the open modal / shop                         |
| `send_drop(slot)`                                   | Drop inventory item                                 |
| `send_use_item(slot)`                               | Use inventory item (bury, etc.)                     |
| `send_use_item_on_item(src, dst)`                   | Combine two items                                   |
| `say(text)`                                         | Send chat, auto-chunked past the length cap         |
| `dm(name, text)`                                    | Send a private message, auto-chunked                |
| `recent_chat(filter)` / `new_chat()`                | Read chat history (500-deep) / only unseen messages |
| `wait_for_chat(filter, timeout_ms)`                 | Wait for a message                                  |
| `wait_until(timeout_ms, { s => ... })`              | Wait for state predicate                            |
| `wait_ticks(n)`                                     | Wait n game ticks                                   |
| `scan_locs(radius?)`                                | Extended-range loc scan                             |

See `sdk/API.md` for exact signatures, parameter defaults, and return
types.

### Code environments

MCP `execute_code` takes the body of a function, with `bot`, `args`, `log` and `output` in scope. Standalone
`bots/{username}/*.blood` files are whole programs: `main` connects through `sdk.Run`, and its `play` receives
`bot`. In them, log with `sdk.Link.log(text)` and hand over a result with `sdk.output(value)`. Do not paste a whole program into
`execute_code`.

Only one control connection should own a bot. Use observe mode for read-only
monitoring, avoid overlapping action programs on the same bot, and inspect
`bot.state_age()` before acting after a disconnect or long pause.

---

### Modals Hide the Inventory

A shop or bank modal replaces the inventory tab, so the server rejects
inventory packets sent underneath it as "component not visible" — with no game
message. Close the modal before doing anything else:

```blood
let _ = bot.close_interface()?  // any modal
let _ = bot.close_shop()?       // shop specifically
let _ = bot.send_close_modal()? // low-level
```

Don't click the interface's own "Close Window" component id. It's a
client-side close button with no server trigger; the SDK now routes those to a
close for you, but the named methods above are what to reach for.

### Dialog Options Are Not In Product Order

Skill dialogs (fletching, crafting) publish four buttons _per product_ — Make
X, Make 10, Make 5, then one labelled with the product name. Arrow shafts are
option 4 of 12, not option 1. Never assume ordering:

```blood
for o in bot.state.dialog.options { log("${o.index}: ${o.text}") }
let _ = bot.click_dialog("arrow shaft")? // or bot.fletch_logs("arrow shaft")
```

### Dismiss Level-Up Dialogs

All methods for whole tasks automatically dismiss blocking UI (level-up dialogs, etc.) before executing. You don't need to call this manually in loops.

```blood
// Only needed if using bot.send_... methods directly:
bot.dismiss_blocking_ui()?

// Or manually check
if bot.state.dialog.is_open { let _ = bot.send_click_dialog(0)? }
```

### Error Handling

```blood
let r = bot.chop_tree("^tree$$")?
if !r.success {
    log("Failed: ${r.message}")
    // Handle failure - maybe walk somewhere else
}
```

`?` ends the run only when nothing can go on: the connection is gone or the time is over.

## Project Structure

```

bots/
└── {username}/
    ├── bot.env        # Credentials (BOT_USERNAME, PASSWORD, SERVER)
    ├── lab_log.md     # Session notes and observations
    └── script.blood   # Current script

sdk/
├── API.md             # Every function and type
├── *.blood            # sdk.Bot: actions, state, waiting
└── programs/          # cli, chat, bug_report, fetch_map, api_docs

mcp/                   # MCP server: execute_code

server/                # Game server, web client, lite client, gateway, content

learnings/
├── banking.md
└── ...etc

wiki/
├── npcs/
├── items/
├── quests/
├── skills/
└── shops/

```

## Troubleshooting

**"No game client is attached" / "No state received"** - No client is publishing state for the bot. Start the lite client (`blood run lite.runner.main -- {username}`) or open the bot's browser URL, then rerun.

**"Client out of date" / "the server now runs revision N" / lite runner exits with code 3** - The game server was upgraded to a new game revision. Update your checkout (`git pull`) and restart the lite runner. Browser clients only need a page reload.

**Script stalls** - Check for open dialogs (`bot.state.dialog.is_open`). Level-ups block everything.

**"Can't reach"** - Path is blocked. Try walking closer first, or find a different target.

**Wrong target** - Use more specific regex patterns: `"^tree$$"` not `"tree"` (which matches "tree stump").

**Everything succeeds and nothing happens** - The two silent failure modes. A
`send_...` call returning success only means the client wrote bytes; it is not an ack.

- **The client never sent anything.** The client pathfinds before every interaction, and when it can't route it returns `cant_reach` without writing a packet - so the server never replies "I can't reach that!" either. Check `reachable` on the target before using it. `bot.npc`, `bot.loc` and the others already prefer reachable matches, and `bot.npc(name, true)` returns nothing else.
- **The server discarded the op.** A refused op (mid-action, stunned, target gone or out of view, bad option) gets `UNSET_MAP_FLAG` and nothing else - no message, no error. A blocking modal is worse: the op is accepted and the trigger never runs. Check `bot.state.op_feedback` around a send, and gate loops on an observed effect rather than on a timer.

Start small and build up!
