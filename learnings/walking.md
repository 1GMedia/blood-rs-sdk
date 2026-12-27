# Walking & Navigation

Successful patterns for movement and pathfinding.

## Basic Walking

`bot.walk_to` performs pathfinding for both short and long routes:

```blood
let r = bot.walk_to(3222, 3218)? // Walk to Lumbridge
if !r.success { log("${r.reason} ${r.message}") }
```

## Long Distance Walking

`walk_to` supports long routes. Use waypoints when you intentionally need a
safer route, want progress checkpoints, or need to avoid a dangerous area:

```blood
let to_bank: [(i32, i32); 5] = [(3270, 3380), (3250, 3395), (3230, 3410), (3210, 3425), (3185, 3436)]
for (x, z) in to_bank {
    // Try up to 3 times per waypoint
    for _ in 0..3 {
        let r = bot.walk_to(x, z, 5)?
        if r.success { break }
        log(r.message)
    }
}
```

## Verifying Arrival

`r.success` says whether the walk ended within its tolerance, 3 tiles unless you give another. To check the place yourself:

```blood
let (x, z): (i32, i32) = (3185, 3436)
let r = bot.walk_to(x, z)?
let left = bot.distance_to(x, z)
if left > 5 { log("Walk failed: still $left tiles away") }
```

## Known Routes

### Varrock Mine to Varrock West Bank (~100 tiles)

```blood
let mine_to_bank: [(i32, i32); 5] = [(3270, 3380), (3250, 3395), (3230, 3410), (3210, 3425), (3185, 3436)]
let bank_to_mine: [(i32, i32); 5] = [(3210, 3425), (3230, 3410), (3250, 3395), (3270, 3380), (3285, 3365)]
```

## Opening Obstacles

`bot.walk_to` attempts to open doors and gates on its route. If a route fails,
inspect nearby objects and open the specific obstacle before retrying:

```blood
let r = bot.walk_to(3250, 3260)?
if !r.success && bot.loc("^gate$$", "^open$$") is .Some(gate) {
    let _ = bot.open_door(gate)?
    r = bot.walk_to(3250, 3260)?
}
```





## Cow Field to Draynor Bank

Draynor Bank (3092, 3243) is the closest bank to Lumbridge cow field.

### DANGER: Dark Wizards
**AVOID** the area around (3220, 3220) - aggressive Dark Wizards here will attack and likely kill characters under combat level 20.

### Safe Route Strategy
Stay **north of z=3240** when walking west from cow field to Draynor. Use `walk_to` with intermediate points that curve north around the danger zone rather than walking in a straight line.

```blood
// Safe: curve north around Dark Wizards
let _ = bot.walk_to(3230, 3270)? // Go west, stay north
let _ = bot.walk_to(3150, 3250)? // Continue west
let _ = bot.walk_to(3092, 3243)? // Draynor Bank

// DANGEROUS: walking to the bank in one go may pass (3220, 3220), through the wizards!
```

## Key Coordinates

| Location | Coordinates |
|----------|-------------|
| Lumbridge spawn | (3222, 3218) |
| Lumbridge cows (field center) | (3253, 3290) |
| Cow field south gate | (3253, 3266) |
| Draynor fishing | (3087, 3230) |
| Varrock West bank | (3185, 3436) |
| SE Varrock mine | (3285, 3365) |
| Lumbridge general store | (3212, 3247) |
| Lumbridge castle (thieving) | (3222, 3218) |
| Falador center | (2951, 3380) |
| Falador north gate (to Taverley and wester side of map) | ~(2935, 3460) | 
| Taverley (stone circle) | (2935, 3479) |

### Al Kharid Coordinates

| Location | Coordinates | Notes |
|----------|-------------|-------|
| Toll gate (Lumbridge side) | (3268, 3228) | Pay 10gp to enter |
| Toll gate (Al Kharid side) | (3277, 3227) | Walk here after paying |
| Al Kharid bank | (3269, 3167) | x=3269 is 1 tile west of typical "in Al Kharid" check |
| Kebab seller | (3273, 3180) | Dialog-based shop, 1gp per kebab.
| Scimitar shop (Zeke) | (3287, 3186) | Bronze to Mithril scimitars |
| Al-Kharid warriors (palace) | ~(3293, 3170) | Good thieving/combat training.
| Fishing spots | (3267, 3148) | Safe shrimp fishing (there is a lvl 14 scorpion)

### Al Kharid Detection

```blood
// Simple check: x >= 3270 means inside Al Kharid
// BUT note the bank is at x=3269, so use x >= 3267 for safety
let is_in_al_kharid = bot.state.player is .Some(p) && p.world_x >= 3267 && p.world_z < 3220
```
