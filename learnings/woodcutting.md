# Woodcutting

Successful patterns for woodcutting automation.

## Finding Trees

Trees are **locations** with "Chop down" option:

```blood
let tree = bot.loc("^tree$$", "chop")
```

## Chopping Action

```blood
// The whole task
let r = bot.chop_tree("^tree$$")?

// Or a single action
if bot.loc("^tree$$", "chop") is .Some(tree) && sdk.find_option(tree.options_with_index, sdk.Pattern.new("chop")) is .Some(chop) {
    let _ = bot.send_interact_loc(tree.x, tree.z, tree.id, chop.op_index)?
}
```

## Tree Locations

| Location | Coordinates | Tree Types |
|----------|-------------|------------|
| Lumbridge trees | (3195, 3220) | Regular trees. Large cluster spreading west/south from here |
| Draynor willows | (3087, 3235) | Willow (level 30+). **DANGER: Dark wizards spawn at (3084, 3236)/(3085, 3238)** — right in the willows. Avoid under combat level 20 |
| Varrock oaks | (3190, 3458) | Oak (level 15+) |

## Handling Drift

Stay within a reasonable area:

```blood
let (x, z): (i32, i32) = (3195, 3220)
let max_drift = 15

let drift = bot.distance_to(x, z)
if drift > max_drift { let _ = bot.walk_to(x, z)? }
```

## Drop Logs When Full

```blood
if bot.is_full() { let _ = bot.drop_item("logs$$")? }
```

## Firemaking Combo

Burn logs for additional XP (requires tinderbox):

```blood
if bot.item("tinderbox") is .Some(_) {
    let r = bot.burn_logs("logs$$")?
    if r.success { log("Burned logs, gained ${r.xp_gained} FM XP") }
}
```
