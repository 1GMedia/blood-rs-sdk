# Shops & Selling

Successful patterns for shop interactions and selling items.

## CRITICAL: General Store Pricing (Major Discovery!)

**General stores pay 0 GP when overstocked!**

This was discovered the hard way after selling 40+ cow hides for 0 GP total. General stores have dynamic pricing based on stock levels:

| Stock Level | Price You Get |
|-------------|---------------|
| 0 (depleted) | Best price |
| Normal | Fair price |
| Overstocked | ~0 GP! |

### Implication for Money-Making

Cow hides are worth ~100 GP each normally, but the Lumbridge general store pays **0 GP** because it's completely overstocked (likely from other bots selling there).

**Solutions:**
1. Find specialized shops (tanner, leather worker)
2. Sell items the store actually needs (depleted stock)
3. Use different money-making methods (mining, fishing sell for more)

## Shop Locations

| Shop | Location | Coordinates | What They Sell |
|------|----------|-------------|----------------|
| Lumbridge General Store | Lumbridge | (3212, 3247) | Basic supplies, tools |
| Varrock Sword Shop | Varrock | (3204, 3398) | Bronze to steel swords. Shop keeper (3203, 3397), Shop assistant (3205, 3399) |
| Bob's Axes | Lumbridge | (3230, 3203) | Axes (bronze 16gp), Pickaxes (bronze 1gp) |
| Lumbridge General Store | Lumbridge | (3210, 3244) | Hammer (1gp), Pot, Jug, Bucket, Tinderbox, Chisel, Shears |
| Gerrant's Fishy Business | Port Sarim | (3014, 3224) | Small fishing net (5gp), fishing gear |

## Opening a Shop

```blood
// Trades with the nearest shopkeeper and waits for the shop
let r = bot.open_shop("shopkeeper")?
if r.success { log("Shop opened!") } else { log(r.message) }
```

## Selling Items

```blood
// The shop must be open first
if bot.state.shop.is_open {
    let r = bot.sell_to_shop("^cow hide$$", -1)?
    log(r.message)
} else { log("Shop not open!") }
```

## Buying Items

```blood
for i in bot.state.shop.shop_items { log("${i.name}: ${i.count} for ${i.buy_price}") }
let r = bot.buy_from_shop("sword")?
```

## Partial Fills

`bot.buy_from_shop` / `bot.sell_to_shop` report `success: true` only when the whole
requested amount went through. Running out of stock, coins, or inventory space
gives `success: false` with an `amount` above 0 — read it rather than
assuming the request was filled:

```blood
let bought = bot.buy_from_shop("bronze pickaxe", 5)?
if !bought.success { log("Got ${bought.amount} of ${bought.requested} (${bought.reason})") }
```

Quantities above 1000 are rejected up front rather than expanded into thousands
of Buy-1 packets.

## Money-Making Alternatives

Since general stores are unreliable for selling, consider:

| Method | GP/Hour (approx) | Requirements |
|--------|------------------|--------------|
| Pickpocketing men | ~50-100 GP | Thieving 1+ |
| Mining copper/tin | Variable | Mining 1+, pickaxe |
| Fishing shrimp | Variable | Fishing 1+, net |

Combat drops (bones, hides) are only valuable if you can find a specialized buyer or player to trade with.
