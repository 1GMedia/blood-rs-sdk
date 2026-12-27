# Combat

Successful patterns for combat training.

## Attacking NPCs

Use `bot.attack` for cleaner code, or single actions for more control:

```blood
// The whole task (recommended)
let r = bot.attack("cow")?
if !r.success { log("${r.reason} ${r.message}") }

// A single action (observe the fight afterwards)
if bot.npc("cow") is .Some(npc) && sdk.find_option(npc.options_with_index, sdk.Pattern.new("attack")) is .Some(attack) {
    let _ = bot.send_interact_npc(npc.index, attack.op_index)?
    let _ = bot.wait_until(5_000, { s => s.player is .Some(p) && p.combat.in_combat })?
}
```

## Combat Style Cycling

Combat-style indices depend on the equipped weapon the SDK reads
the table from the combat tab the server installed, so resolve indices from state

```blood
let wanted = "Defence"
// A controlled style lists every skill it trains, so look through trains_skills.
let table = bot.state.combat_style ?? fail .Stopped { why: "No combat styles yet" }
let style = table.styles.find({ s => s.trains_skills.contains(wanted) }) ?? fail .Stopped { why: "No $wanted style for the equipped weapon" }
let index = style.index
let _ = bot.send_set_combat_style(index)?
let _ = bot.wait_until(5_000, { s => s.combat_style is .Some(now) && now.current_style == index })?
```

## Checking Combat State

```blood
if bot.state.player is .Some(player) {
    let in_combat = player.combat.in_combat
    // Animation is a useful heuristic, but is not specific to combat.
    let is_animating = player.anim_id != -1
}
```

## Safe Training Locations

| Location | Coordinates | Targets | Notes |
|----------|-------------|---------|-------|
| Lumbridge cows | (3253, 3290) | Cows | Safe, good for all levels. South gate at (3253, 3266) |
| Lumbridge goblins | (3252, 3230) | Goblins, rats | Mixed enemies. Cluster runs NE from here — nothing at the old (3240, 3220) waypoint |
| Lumbridge chickens | (3237, 3295) | Chickens | Very safe, feathers drop |
| Al Kharid warriors | ~(3293, 3170) | `Al-Kharid warrior` (lvl 9) | Faster XP, kebabs nearby for food, can hit hard via multicombat vs low combat levels. |

## Cow Field Details (Proven from 200+ kills)

The cow field is fenced with a gate on the south side:
- **Field center**: ~(3253, 3290)
- **South gate position**: (3253, 3266)
- **Inside cow pen**: x between 3242-3265, z between 3255-3298

```blood
let is_inside = bot.state.player is .Some(p) && p.world_x >= 3242 && p.world_x <= 3265 && p.world_z >= 3255 && p.world_z <= 3298
```

## Opening Gates

Cow field and chicken coop have fenced gates:

```blood
if bot.loc("gate", "^open$$") is .Some(gate) { let _ = bot.open_door(gate)? }
```

## Finding New Targets

After killing an NPC, find the next one quickly:

```blood
let attack = sdk.Pattern.new("attack")
let targets = bot.state.nearby_npcs.filter({ n => sdk.find_option(n.options_with_index, attack) is .Some(_) && !n.in_combat })
let next = sdk.best_match(targets, sdk.Pattern.new("goblin"))
```

## Looting Ground Items

**CRITICAL**: Use `bot.scan_ground_items()` NOT `bot.state.nearby_locs` for dropped items!

```blood
// WRONG - nearby_locs is for static objects (trees, rocks, etc.)
let nothing = bot.loc("hide")

// CORRECT - scan_ground_items for drops
let loot = sdk.Pattern.new("hide|bones|coins")
let drops = bot.scan_ground_items()?.filter({ i => loot.matches(i.name) })
```

### Limit Pickups Per Loop

Pick up a few items (e.g. 3), then return to combat. Prevents getting stuck in infinite loot loops:

```blood
let loot = sdk.Pattern.new("hide|bones")
let near = bot.scan_ground_items(5)?.filter({ i => loot.matches(i.name) })
for i in 0..std.num.min(near.len(), 3) { let _ = bot.pickup_item(near[i])? }
// Back to combat
```

## Error Handling for Long Runs (Critical!)

Timeouts are frequent in crowded areas:

```blood
// A target that died or ran away is no failure of the program. Look at `success` and go on.
for _ in 0..100 {
    let r = bot.attack("cow")?
    if !r.success {
        log("${r.message}, trying next cow")
        let _ = bot.wait_ticks(1)?
    }
}
```

### Common Messages and Handling

| Message | Meaning | Response |
|---------|---------|----------|
| "I'm already under attack" | Crowded area, NPC in combat | Find different target |
| "I can't reach that!" | Obstacle or fence | Move closer, check gates |
| Attack timeout | Target died/moved | Try next NPC |

### State Validation

Browser glitches sometimes return invalid positions. Validate state before acting:

```blood
let is_valid = bot.state.player is .Some(p) && p.world_x != 0 && p.world_z != 0
if !is_valid {
    log("Invalid state - waiting for sync")
    bot.pause(2000)?
}
```

## Auto-Train Lowest Combat Stat

For balanced progression, automatically train whichever stat is lowest:

```blood
let lowest = ""
let least: i32 = 100
for name in ["Defence", "Strength", "Attack"] {
    if bot.state.skill(name) is .Some(s) && s.base_level < least {
        lowest = name.clone()
        least = s.base_level
    }
}

let table = bot.state.combat_style ?? fail .Stopped { why: "No combat styles yet" }
let style = table.styles.find({ s => s.trains_skills.contains(lowest) }) ?? fail .Stopped { why: "No style trains $lowest with the equipped weapon" }
let _ = bot.send_set_combat_style(style.index)?
log("Training $lowest with ${style.name}")
```

This pattern enabled balanced 60+ in all melee stats.
