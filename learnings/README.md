# Agent learning snippets

Unless a section explicitly says otherwise, snippets in this directory are
written for the MCP `execute_code` environment. Each is Blood code that runs in a
function: `bot` is the connected `sdk.Bot`, `args` holds your arguments, `log(value)`
prints and `output(value)` hands over the result:

```blood
let r = bot.walk_to(3222, 3218)?
output(r)
```

A program under `bots/<name>/` has a different wrapper. Its `play` takes the same code,
except that it prints with `sdk.Link.log(text)` and hands over with `sdk.output(value)`:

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
    let r = bot.walk_to(3222, 3218)?
    sdk.output(r)
}
```

For a long or background run, start that program with `blood run bots.<name>.main`.
`sdk.Run` owns the connection, the time limit and the report. Keep the browser client
opened by MCP running: programs do not start a client.

## Action semantics

- Prefer calls for whole tasks, such as `bot.chop_tree`. They wait for evidence of their
  effect. Look at `success`, `reason` and `message` of what they return.
- The `bot.send_...` calls confirm only that the game client did something. A successful
  result does not prove that the game server applied the action. Observe the
  intended state, XP, inventory, dialog, or message change before continuing.
- Put `?` behind every call that waits. A lost connection or the end of the time then ends
  the run.
- `bot.state` changes only during calls that wait.
- A name is a regular expression that ignores case, and `$$` stands for one dollar sign:
  `"^tree$$"` is exactly "Tree".
- `bot.state.inventory.len()` counts occupied slots. An `InventoryItem.count` is the
  quantity in that slot; `bot.item` returns only the first matching slot, and `bot.count`
  adds up all of them.

See [`../sdk/API.md`](../sdk/API.md) for exact signatures.
