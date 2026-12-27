# Dialogs & UI

Successful patterns for handling game dialogs and interfaces.

## Dismissing Level-Up Dialogs

Level-up dialogs block all actions. Dismiss them immediately:

```blood
if bot.state.dialog.is_open { let _ = bot.send_click_dialog(0)? }
```

## Dismiss at Arc Start

All whole-task methods of `bot` automatically dismiss blocking UI before executing. Manual dismissal is only needed when using the `bot.send_...` methods directly:

```blood
bot.dismiss_blocking_ui()?
```

## Checking Dialog State

```blood
let dialog = bot.state.dialog

if dialog.is_open && !dialog.is_waiting { log("The dialog waits for a choice") }
for o in dialog.options { log("${o.index}: ${o.text}") }
```

## Navigating Multi-Step Dialogs

For NPC conversations with choices:

```blood
// One entry per page. An empty one clicks "continue", another picks the option that matches.
let r = bot.navigate_dialog(["", "", "yes"])?
if !r.success { log(r.message) }

// When the number of pages isn't known:
for _ in 0..20 {
    if bot.state.dialog.options.any({ o => o.text.lower().contains("yes") }) {
        let _ = bot.click_dialog("yes")?
        break
    }
    if bot.state.dialog.is_open { let _ = bot.send_click_dialog(0)? }
    let _ = bot.wait_ticks(1)?
}
```

## Shop Interfaces

```blood
if bot.state.shop.is_open { log(bot.state.shop.title) }

// Any other interface
if bot.state.interface.is_open { log(bot.state.interface.interface_id) }
```

## Indexes of send_click_dialog

- `bot.send_click_dialog(0)` = special "continue" action (RESUME_PAUSEBUTTON)
- `bot.send_click_dialog(1)` to `(5)` = click actual option buttons (1-based indices)

Always use `0` as fallback for "Click here to continue" screens.

## Al Kharid Toll Gate Pattern

Requires 10gp. Position west of gate: (3267, 3228).

```blood
let gate = bot.loc("gate") ?? fail .Stopped { why: "No gate nearby" }
let _ = bot.send_interact_loc(gate.x, gate.z, gate.id, 1)?
let _ = bot.wait_ticks(2)?

// Click through the dialog: "Yes" when available, or else continue
for _ in 0..10 {
    let may_pay = bot.state.dialog.options.any({ o => o.text.lower().contains("yes") })
    if may_pay { let _ = bot.click_dialog("yes")? } else { let _ = bot.send_click_dialog(0)? }
    let _ = bot.wait_ticks(1)?
}

let _ = bot.walk_to(3277, 3227)? // Walk through to Al Kharid
```

## Buying Kebabs from the Kebab Seller (Al Kharid)

Sells kebabs via dialog (not a shop interface). Location: (3273, 3180), spawns at (3272, 3182).

```blood
let _ = bot.walk_to(3273, 3180)?

let met = bot.talk_to("kebab")?
if !met.success { fail .Stopped { why: met.message } }

// Handle the dialog to buy a kebab (1gp each)
for _ in 0..15 {
    if bot.state.dialog.options.any({ o => o.text.lower().contains("yes") }) {
        let _ = bot.click_dialog("yes")?
        break
    }
    if bot.state.dialog.is_open { let _ = bot.send_click_dialog(0)? }
    let _ = bot.wait_ticks(1)?
}
```

Kebabs cost 1gp and heal 1-19 HP (random). Good cheap food for training.

## Detecting Stuck in Dialog

If your script makes no progress, check for stuck dialogs:

```blood
// In your main loop
if bot.state.dialog.is_open {
    log("Dialog open, dismissing...")
    let _ = bot.send_click_dialog(0)?
}
```
