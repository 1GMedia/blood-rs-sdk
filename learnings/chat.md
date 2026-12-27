# Chat: reading, sending, and bot↔bot coordination

## Reading chat — use the helpers, not raw state

Don't slice `bot.state.game_messages` — that's a 50-message snapshot that churns
fast under system spam. The SDK accumulates chat across state syncs into a
**500-deep history** (per connection), and all helpers read
from it:

```blood
let last = bot.recent_chat(sdk.ChatFilter {}) // last 20 player-chat lines (public + PMs), newest last
let all = bot.recent_chat(sdk.ChatFilter {}, 0) // full retained history
let system = bot.recent_chat(sdk.ChatFilter { kinds: [0] }) // system/game messages instead
let mine = bot.recent_chat(sdk.ChatFilter { include_self: true }) // include your own lines
let friend = bot.recent_chat(sdk.ChatFilter { from: "partner" }) // lines from a specific sender (substring match)
let new = bot.new_chat() // only lines since your last new_chat() call
let private = bot.new_chat(sdk.ChatFilter { kinds: [3, 7] }) // the same for private messages only
for m in friend { log("${m.sender}: ${m.text}") }
```

`new_chat()` keeps an internal cursor — poll it in a loop and you'll see each
message exactly once, even if dozens of lines scrolled past between polls. A
filter picks from the new lines, and the cursor moves past the others too.

## Waiting for a message

For coordination, prefer `wait_for_chat` over polling:

```blood
let _ = bot.say("meet me at the bank")?
match bot.wait_for_chat(sdk.ChatFilter { from: "partner" }, 60_000)? {
    .Some(reply) => log(reply.text),
    .None => log("no reply within 60s"),
}

// Filter by content too:
let go = bot.wait_for_chat(sdk.ChatFilter { text: "ready|go" }, 30_000)?
```

It only matches messages arriving *after* the call, excludes your own messages
by default, and doesn't disturb the `new_chat()` cursor.

## Sending

- `bot.send_say(text)` — one message. The server caps length (default 80 chars,
  see `bot.max_message_length`); the result's `data` reports
  `truncated`, `filtered` and `final_text` so you know if it was clipped/censored.
- `bot.say(text)` — auto-chunks onto word boundaries and sends in order.
  Use this for anything that might exceed the cap. A
  `sdk.SayOptions { max_length: 60, delay_ticks: 2 }` makes the lines shorter or slower.
- `bot.dm(name, text)` — the same as a private message.

## Message anatomy

`GameMessage`: `{ kind, text, sender, tick, from_self }`.
Codes of `kind`: 0 = system/game, 1/2 = public chat, 3/7 = PM received, 6 = PM sent.
Player chat = kinds 1/2/3/6/7 (the default filter). `sender` has colour/crown
codes already stripped.

## Gotchas

- History starts at connect: each `execute_code` call and each program only backfills the ~50
  messages still in the client's snapshot window. For long-running coordination,
  keep one process alive rather than re-running short scripts.
- Each program has its own history and cursor — two calls of `execute_code` for the
  same bot don't share `new_chat()` state.
- `show_chat: false` in `sdk.Config` strips player chat before it reaches the
  history, so `recent_chat` will only ever return system lines.
