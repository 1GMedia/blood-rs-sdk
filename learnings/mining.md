# Mining

Successful patterns for mining automation.

## Finding Rocks

Rocks are **locations** (not NPCs). Filter for rocks with a "Mine" option:

The client names live rocks `Rocks copper ore`, `Rocks tin ore`, and so on.
Use `"copper ore"` to find a rock; `"^copper ore$$"` matches the inventory item only.
Depleted rocks can appear as plain `Rocks`; select a live ore-specific rock again.

```blood
// The nearest rock that can be mined
let rock = bot.loc("rocks?", "^mine$$")
```

## Mining Action

```blood
let r = bot.mine_rock("rocks?")?
if !r.success { log("${r.reason} ${r.message}") }
```

For lower-level control, `send_interact_loc` only confirms client dispatch. Take
an XP/inventory baseline and wait for the intended change rather than sleeping
for an arbitrary duration.

## Detecting Mining Activity

Animation ID 625 indicates active mining:

```blood
let animation = match bot.state.player { .Some(p) => p.anim_id, .None => -1 }
let is_mining = animation == 625
let is_idle = animation == -1
```

**Note:** Al Kharid mine is full of Lvl 14 scorpions. Combat 27+ with defensive style is enough to survive while mining. The scorpion fights actually train Defence passively.

## Reliable Locations

| Location             | Coordinates  | Notes                                              |
| -------------------- | ------------ | -------------------------------------------------- |
| SE Varrock mine      | (3285, 3365) | Copper, tin, iron                                  |
| Al Kharid mine       | (3295, 3287) | Iron, coal, gold, silver, mithril, tin. Scorpions! |
| Lumbridge Swamp mine | -            |                                                    |

**Getting to Al Kharid mine from Lumbridge:** Pay 10gp toll at gate (3268, 3227), walk NE. Dialog sequence: continue → continue → "Yes, ok." (index 3) → continue.

## Counting Ore

```blood
let ore = bot.count("ore$$")
```

## Drop When Full

```blood
if bot.is_full() { let _ = bot.drop_item("ore$$")? }
```
