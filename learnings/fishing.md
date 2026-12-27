# Fishing

Successful patterns for fishing automation.

## Finding Fishing Spots

Fishing spots are **NPCs**, not locations:

```blood
let spot = bot.npc("fishing spot")
```

## Spot Types Matter

Different spots have different level requirements:

| Spot Options | Fish Type           | Level |
| ------------ | ------------------- | ----- |
| Net, Bait    | Shrimp, anchovies   | 1+    |
| Net, Harpoon | Mackerel, cod, bass | 16+   |
| Lure, Bait   | Trout, salmon       | 20+   |

Filter for the right spot type:

```blood
// Level 1 fishing: the "Bait" option indicates a small net spot
let bait = sdk.Pattern.exactly("bait")
let small_net_spots = bot.state.nearby_npcs.filter({ n => n.name.lower().contains("fishing spot") && sdk.find_option(n.options_with_index, bait) is .Some(_) })
log(small_net_spots.len())
```

## Fishing Action

```blood
let r = bot.interact_npc("fishing spot", "^net$$")?
```

## Continuous Clicking Works

Don't over-engineer wait conditions. Just keep clicking:

```blood
for _ in 0..600 {
    // Closes any dialogs (level-ups) by itself, and takes the nearest spot
    let r = bot.interact_npc("fishing spot", "^net$$")?
    if !r.success { log(r.message) }
    bot.pause(1000)?
}
```

## Safe Fishing Locations

| Location            | Coordinates      | Spot Type    | Notes                                                                                                                                     |
| ------------------- | ---------------- | ------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| **Draynor Village** | **(3087, 3230)** | **Net/Bait** | **USE THIS for level 1.** Shrimp/anchovies. Dark wizards at (3084, 3236)/(3085, 3238) — stay south of z≈3232 if you are low combat level! |
| Al Kharid river     | (3267, 3148)     | Lure/Bait    | Fly fishing (level 20+). 10gp toll gate to reach. Watch for a lvl 14 scorpion.                                                            |
| Barbarian Village   | (3110, 3434)     | Lure/Bait    | Fly fishing (level 20+). Second spot at (3104, 3424).                                                                                     |

**COMMON MISTAKE**: Lumbridge area (3238, 3251) has NO level-1 fishing spots. Use Draynor!

**COMMON MISTAKE**: Lumbridge Swamp **(3239, 3147)** has NO fishing spots _at all_ — not net, not lure/bait. Verified against map spawn data: nearest spot is 28 tiles east at (3267, 3148) across the toll gate. Do not walk here to fish.

## Handling Drift

Fishing spots move. Check distance and walk back if needed:

```blood
let (x, z): (i32, i32) = (3087, 3230)
let max_drift = 15

let drift = bot.distance_to(x, z)
if drift > max_drift {
    log("Drifted $drift tiles, walking back")
    let _ = bot.walk_to(x, z)?
}
```
