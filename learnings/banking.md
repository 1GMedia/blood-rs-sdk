# Banking

Successful patterns for bank interactions.

## Opening the Bank


```blood
// Opens the bank, with a banker or a booth
let opened = bot.open_bank()?
if !opened.success { log("Failed to open bank: ${opened.message}") }

// Deposit by name
let coins = bot.deposit_item("coins")? // deposits all
let sword = bot.deposit_item("sword", 1)? // deposits 1

// Withdraw by name
let one = bot.withdraw_item("^iron ore$$")? // withdraws 1
let all = bot.withdraw_item("^iron ore$$", -1)? // withdraws all

let _ = bot.close_bank()?
```

`success` on deposit/withdraw means the **full** requested amount moved. A short
fill returns `success: false` with an `amount` above 0, so check it instead
of assuming you got everything:

```blood
let ore = bot.withdraw_item("iron ore", 28)?
if !ore.success { log("Only got ${ore.amount} of ${ore.requested} (${ore.reason})") }
```



## Depositing Items

```blood
// Deposit all of one kind
if bot.item("ore$$") is .Some(ore) { let _ = bot.deposit_item(ore)? }

// Deposit everything that matches
let r = bot.deposit_item("ore$$")?
log(r.message)
```

## Deposit All of an Item

Use `-1` as the quantity to deposit all of an item type. 

```blood
// High-level (recommended)
let bones = bot.deposit_item("bones", -1)? // Deposits ALL bones (even if in 5 separate slots)
let coins = bot.deposit_item("coins", -1)? // Deposits ALL coins (stacked)

// Low-level
let slot = 0
let sent = bot.send_bank_deposit(slot, -1)? // Deposits ALL items of that type from ANY slot
```


## Withdrawing Items

```blood
// The slot is the position in the bank, not in the inventory
if bot.banked("iron ore") is .Some(ore) { let _ = bot.send_bank_withdraw(ore.slot, 5)? }
```

## Closing the Bank

```blood
// High-level (recommended)
let closed = bot.close_bank()?

// Low-level (works for any modal interface)
let sent = bot.send_close_modal()?
let _ = bot.wait_ticks(1)?
```

## Bank Locations (THERE IS NOT BANK IN LUMBRIDGE in 2004scape)

| Bank | Coordinates | Notes |
|------|-------------|-------|
| Varrock West | (3185, 3436) | Close to GE |
| Draynor | (3092, 3243) | Ground floor |
| Al Kharid | (3269, 3167) | Requires toll or quest |
... others

## Full Banking Loop Pattern

```blood
let _ = bot.walk_to(3185, 3436)? // Varrock West
let opened = bot.open_bank()? // finds a banker or a booth
if opened.success {
    // One call deposits ALL that match, even what doesn't stack
    let _ = bot.deposit_item("ore$$")?
    let _ = bot.close_bank()?
    let _ = bot.walk_to(3285, 3365)? // back to the mine
} else { log("Failed to open bank: ${opened.message}") }
```


### Key Learnings from Cow hide Banking
1. **Gate exit threshold**: Use `z < 3268` not `z < 3265` for cow field
2. **Let `walk_to` handle the gate first**: It attempts to open doors on its route
3. **Recover explicitly**: If movement fails at the south gate `(3253, 3266)`,
   inspect its current options, call `bot.open_door(gate)` when `Open` is present,
   then retry `walk_to`
4. **Banking works at Varrock West**: (3185, 3436) confirmed working
