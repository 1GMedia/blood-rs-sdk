# Thieving

Successful patterns for thieving training.

## Pickpocketing Men (Level 1-40)

Men at Lumbridge castle are excellent for early thieving. Proven: 1 → 43 in ~10 minutes.

### Location

| Target | Coordinates | Notes |
|--------|-------------|-------|
| Men at Lumbridge castle | (3222, 3218) | Multiple men, "Pickpocket" option |

### Basic Pickpocket Pattern

```blood
let r = bot.pickpocket("^man$$")?
if !r.success { log("${r.reason}: ${r.message}") }
```

### XP and Gold Rates

| Outcome | GP Gained | XP |
|---------|-----------|-----|
| Success | 3 GP | 8 XP |
| Success (bonus) | 6 GP | 8 XP |
| Stunned | 0 GP | 0 XP |

- ~52 successful pickpockets = 200+ GP and level 43
- Stun recovery takes ~5 seconds

### Handling Stuns

When caught, the character is stunned for ~5 seconds:

```blood
let r = bot.pickpocket("^man$$")?
if r.reason == "stunned" {
    log("Stunned! Waiting for recovery...")
    bot.pause(5000)? // 5 second stun
}
```

### Full Thieving Loop

```blood
let attempts: u64 = 0
let end = sdk.Link.now() + 60_000
while sdk.Link.now() < end {
    if bot.npc("^man$$") is .None {
        let _ = bot.walk_to(3222, 3218)? // Lumbridge castle
        continue
    }
    let r = bot.pickpocket("^man$$")? // closes dialogs by itself
    attempts += 1
    if r.reason == "stunned" { bot.pause(5000)? }
}
log("Completed $attempts pickpocket attempts")
```

## Thieving + Banking Loop

Bank when you hit 200-500 GP to avoid losing progress on disconnect:

```blood
let gp = bot.count("^coins$$")
if gp >= 500 {
    log("Have $gp GP - banking!")
    let _ = bot.walk_to(3092, 3243)? // Draynor
    let opened = bot.open_bank()?
    if opened.success { let _ = bot.deposit_item("^coins$$")? }
}
```

Draynor Bank is closest to Lumbridge thieving spot.

## Al Kharid Thieving (with Kebab Sustain)

Al Kharid is excellent for sustained thieving because kebabs cost only 1gp and can heal the stun damage. Warriors can also be thieved.

### Location
| Target | Coordinates | Notes |
|--------|-------------|-------|
| Al-Kharid warriors near palace | ~(3293, 3170) | Good density. NPC name is `Al-Kharid warrior` (id 18) — **not** "Man". Has a Pickpocket option |
| Al Kharid men | ~(3277, 3187), (3294, 3196) | NPC name `Man` (id 16), also pickpocketable, but scattered — 15+ tiles north of the warriors |
| Kebab seller (kebabs) | (3273, 3180) | 1gp per kebab (dialog shop).

### Thieving + Kebab Loop

```blood
let player = bot.state.player ?? fail .Stopped { why: "No player state" }

// Eat if hurt
if player.hp <= 7 && bot.item("kebab") is .Some(food) { let _ = bot.eat_food(food)? }

// Restock kebabs if low
if bot.count("kebab") < 3 && bot.count("^coins$$") >= 3 {
    let _ = bot.walk_to(3273, 3180)? // Kebab seller
    // Then buy with the dialog, as in dialogs.md
}

// Walk to the warriors, and match the actual NPC name: "^man$$" finds nothing here
let _ = bot.walk_to(3293, 3170, 15)?
let r = bot.pickpocket("^al-kharid warrior$$")?
```

### Results from calk Character

- Thieving 1 → 54 in ~15 minutes total
- ~3gp per successful pickpocket
- ~70% success rate at higher levels
- Kebab sustain works well (bought 14, ate ~28 including starting food)


### Baker's Stall Cake Stealing (Safe Spot)

Stand on **(2669, 3310)** to steal from the **east** Baker's stall at (2667, 3310) without guards aggroing. This is a safe spot — guards don't path here.

- **Heads up on the stand tile**: (2669, 3310) is the Baker's own spawn tile, and Baker (id 571) is `blockwalk=yes`. You can only stand there once he has wandered off it — expect the walk to fail or stop short while he's home. Retry, or accept an adjacent tile.
- **Only use the east stall** — the west stall at (2655, 3311) has no safe spot and guards will attack.
- Stall id: 2561, steal opIndex: 2
- Gives cakes, bread, chocolate slices (all heal HP)
- Use cakes to sustain HP while pickpocketing knights/heroes

```blood
// Make sure you're on the safe spot
let _ = bot.send_walk(2669, 3310)?
let _ = bot.wait_ticks(5)?

// Find the stall by its place, to avoid the wrong one
let steal = sdk.Pattern.new("steal")
for l in bot.state.nearby_locs.clone() {
    if l.x == 2667 && l.z == 3310 && sdk.find_option(l.options_with_index, steal) is .Some(option) {
        let _ = bot.send_interact_loc(l.x, l.z, l.id, option.op_index)?
        let _ = bot.wait_ticks(4)?
        break
    }
}
```

## Why Thieving for Money?

Thieving requires no tools or equipment - making it ideal for:
- Early game gold farming
- Recovery after death (lost all items)
- Characters with no starting capital

With Attack 70+ you could easily farm goblins for drops, but thieving works from level 1 with nothing in inventory.
