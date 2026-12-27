# Jewelry Crafting & Enchanting

## Overview

Jewelry crafting uses gold/silver bars + moulds at a furnace. Enchanting uses magic spells on crafted jewelry.

### Full Pipeline: Bar → Jewelry → String → Enchant

1. **Craft** jewelry at furnace: `bot.craft_jewelry("amulet", "ruby")`
2. **String** amulets with ball of wool: `bot.string_amulet("ruby amulet")`
3. **Enchant** with magic: `bot.enchant_item("ruby amulet", 3)`

## Crafting Jewelry at a Furnace

### Requirements
- **Gold bar** (id 2357) or **Silver bar** in inventory
- **Mould**: ring mould (1592), necklace mould (1597), or amulet mould (1595)
- **Gem** (optional): sapphire (1607), emerald (1605), ruby (1603), diamond
- Must be near a **furnace**

### Interface: 4161 (Gold Jewelry)

Uses `send_use_item_on_loc` with bar on furnace → opens interface 4161 → click component with INV_BUTTON.

**Component mapping** (confirmed via testing):

| Component | Product Type |
|-----------|-------------|
| **4233** | Ring |
| **4239** | Necklace |
| **4245** | Amulet |

**Gem slot mapping** (the `slot` parameter in `send_click_component_option`):

| Slot | Gem |
|------|-----|
| 0 | Plain gold |
| 1 | Sapphire |
| 2 | Emerald |
| 3 | Ruby |
| 4 | Diamond |

Example: Ruby amulet = `send_click_component_option(4245, 1, 3)`

### Usage

```blood
// Craft a gold ring (Crafting level 5)
let ring = bot.craft_jewelry("ring")?

// Craft a ruby amulet (Crafting level 50)
let amulet = bot.craft_jewelry("amulet", "ruby")?

// Auto-detect product from mould, gem from inventory
let any = bot.craft_jewelry()?
```

### Furnace Locations
| Location | Coordinates | Notes |
|----------|-------------|-------|
| Lumbridge | (3225, 3256) | Near spawn, furnace id=2785 (second furnace id=2781 at 3226, 3255) |
| Al Kharid | (3273, 3184) | 10gp toll gate. Furnace ids 2785 / 2781, next to the Kebab seller |

### Confirmed XP Values
| Product | XP |
|---------|-----|
| Gold ring | 375 |
| Gold necklace | 500 |
| Gold amulet | 750 |
| Sapphire amulet | 875 (estimated) |
| Ruby amulet | 1000+ |

## Stringing Amulets

Unstrung amulets need a **ball of wool** (id 1759) to complete.
Gives 100 Crafting XP.

```blood
let r = bot.string_amulet("ruby amulet")?
```

Uses `send_use_item_on_item` (ball of wool + amulet).

## Enchanting Jewelry

### Enchant Levels & Requirements

| Level | Gem | Magic Req | Runes | Spell ID |
|-------|-----|-----------|-------|----------|
| 1 | Sapphire | 7 | 1 cosmic + 1 water | 1155 |
| 2 | Emerald | 27 | 1 cosmic + 3 air | 1165 |
| 3 | Ruby | 49 | 1 cosmic + 5 fire | 1176 |
| 4 | Diamond | 57 | 1 cosmic + 10 earth | 1180 |
| 5 | Dragonstone | 68 | 1 cosmic + 15 water + 15 earth | 1187 |

### Usage

```blood
// Enchant sapphire ring → ring of recoil
let ring = bot.enchant_item("sapphire ring", 1)?

// Enchant ruby amulet → amulet of strength (confirmed: +1475 Magic XP)
let amulet = bot.enchant_item("ruby amulet", 3)?
```

Uses `send_spell_on_item(slot, spell)` — no furnace needed, just runes + cosmic rune (id 564).

## Low-Level API Reference

| Method | Purpose |
|--------|---------|
| `bot.send_use_item_on_loc(slot, x, z, id)` | Bar on furnace |
| `bot.send_use_item_on_item(src, dst)` | Wool on amulet |
| `bot.send_spell_on_item(slot, spell)` | Enchant spell on item |
| `bot.send_click_component_option(comp, 1, slot)` | Select product from jewelry interface |
| `bot.wait_until(timeout_ms, { s => .. })` | Wait for interface/XP |

## TODO
- Test silver bar jewelry (holy symbol, tiara, etc.)
- Find optimal locations with bank + furnace close together
- Test dragonstone jewelry (slot 5?)
