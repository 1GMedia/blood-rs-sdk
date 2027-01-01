# SDK API Reference

> Generated from the source. Do not edit it.
> `blood run sdk.api_docs.main` writes it, and with `-- --check` checks it.

## How it works

- A bot program is a Blood program with the package `sdk`. `sdk.Run` finds the login, connects and reports the end; see "Running a program". In `execute_code` that is done already, and `bot`, `args`, `log` and `output` are there.
- `bot.state` is the newest state of the world. It changes only during calls that wait, so between two of them it stays as it is.
- Methods such as `bot.chop_tree` and `bot.walk_to` see a task through and watch for its effect. They return an `Outcome`: look at `success`, `reason` and `message`. That something didn't work is an outcome, not a failure.
- The `bot.send_...` methods do one thing in the game client. Success means that the client did it. It does **not** prove that the game server accepted it.
- Everything that waits needs `sdk.Link` and fails with `sdk.Halt`, so call it with `?`. This reference leaves both out. `Halt` means that nothing can go on: the connection is gone or the time is over.
- A target is a name pattern such as `"^oak"`, or something found before, such as `bot.npc("goblin")`. A pattern is a regular expression without regard to case. In a Blood string, `$$` stands for one dollar sign.
- `bot.state.inventory.len()` counts used slots, and `count` of an item is the amount in its one slot. `bot.count(name)` adds up all slots.

```blood
namespace mybot

pub fn main() -> u8 {
    provide { sdk.Online } {
        let run = sdk.Run.new("mybot")
        let bot = run.connect() ?? return 1
        run.finish(try play(mut bot), mut bot)
    }
}

priv fn play(mut bot: sdk.Bot) needs { sdk.Online } fails { sdk.Halt } {
    let r = bot.chop_tree("^tree$$")?
    if !r.success { fail .Stopped { why: r.message } }
    sdk.output(r)
}
```

## Running a program

The frame around a bot program: it finds the login, connects, and reports how it went.

| Call | What it does |
|---|---|
| `sdk.Run.new(bot: str = "", options: RunOptions = RunOptions {}) -> Run` | The login comes from the environment if `BOT_USERNAME` and `PASSWORD` are set, or else from `bots/BOT/bot.env`. Without `bot`, the program's first argument names it. |
| `run.connect() -> Option<Bot>` | Connects and makes sure that the character is in the game. If that fails, it says why and returns `.None`. |
| `run.finish(result: Result<(), Halt>, mut b: Bot) -> u8` | Shows how the program ended, disconnects, and returns the exit code: 1 after a failure. |
| `sdk.output(value: std.Json)` | Shows a result as JSON, and text as it is. Under `execute_code`, the last one is the answer. |
| `sdk.run_args() -> std.json.Value` | The `args` of `execute_code`, or null for a program started in another way. |
| `sdk.why_halted(h: Halt) -> str` | Why a call halted, in words. |

`sdk.RUN_FOLDER_VARIABLE`, `sdk.RUN_LIMIT_VARIABLE`

### OnDisconnect

What a run does when it loses its connection.

```blood
enum OnDisconnect {
    /// The next call that waits fails, which ends the program.
    Fail
    /// Tries to reconnect for this long. The calls go on once it worked.
    Wait { timeout_ms: u64 = 60_000 }
    /// Tries to reconnect forever.
    Ignore
}
```

### RunOptions

```blood
struct RunOptions {
    /// How long the program may take once it is connected. With 0 there is no limit.
    timeout_ms: u64 = 0
    on_disconnect: OnDisconnect = .Fail
    /// Whether the end shows where the character is, what it gained and what it carries.
    print_state: bool = true
}
```

### Run

One run of a bot program.

```
pub fn main() -> u8 {
    provide { sdk.Online } {
        let run = sdk.Run.new("mybot")
        let bot = run.connect() ?? return 1
        run.finish(try play(mut bot), mut bot)
    }
}

priv fn play(mut bot: sdk.Bot) needs { sdk.Online } fails { sdk.Halt } {
    sdk.output(bot.chop_tree("tree")?)
}
```

```blood
struct Run {
    /// The folder in `bots` with the login.
    bot: str = ""
    options: RunOptions = RunOptions {}
}
```

### RunReport

How `execute_code` of the MCP server follows a program that it started.

```blood
struct RunReport {
    connected: bool = false
    finished: bool = false
    timed_out: bool = false
    error: Option<str> = .None
}
```

## Walking and doors

| Call | What it does |
|---|---|
| `bot.route(x: i32, z: i32, max_corners: u64 = 500) -> Route` | Finds the way from the character to a tile on the same floor. It goes through closed doors, but not through those in `shut_doors`. |
| `bot.avoid_door(level: i32, x: i32, z: i32, ms: u64 = 30_000) -> bool` | Makes routes avoid a door for a while. False if the map has no door there. |
| `bot.is_avoiding(level: i32, x: i32, z: i32) -> bool` |  |
| `bot.open_door_at(x: i32, z: i32) -> DoorResult` | Opens whatever stands at `x`, `z`. |
| `bot.try_another_way(at: Option<(i32, i32)>) -> bool` | Prepares another try after "I can't reach that": walks to another side of `at`, or else opens a door close by. False if neither helped. |
| `bot.open_nearest_door(tiles: i32 = 15) -> bool` | Opens the nearest door, gate or fence within `tiles`. False if there is none or it stays shut. |
| `bot.walk_beside(x: i32, z: i32) -> bool` | Walks to a tile next to `x`, `z`, trying the nearest side first. Doesn't open doors. |
| `bot.wait_for_walk(x: i32, z: i32, tolerance: i32) -> WalkEnd` | Waits while the character walks to `x`, `z`, until it is within `tolerance` or stands still for two ticks. |
| `bot.walk_to(x: i32, z: i32, tolerance: i32 = 3, timeout_ms: u64 = 120_000) -> Outcome` | Walks to a place, opening doors on the way. It ends within `tolerance` tiles of it. It gives up when the character dies, when the game stops sending states, and after `timeout_ms`. |

### Route

A way to a place, from `Bot.route`.

```blood
struct Route {
    /// The corners to walk to, in order.
    corners: Vec<Waypoint> = []
    /// Whether it ends at the place asked for, rather than as near as one gets.
    arrives: bool = false
    /// Why there are no corners.
    problem: str = ""
}
```

### DoorResult

What `open_door_at` found.

```blood
enum DoorResult {
    Opened
    AlreadyOpen
    Locked
    CannotReach
    /// Nothing is there. The map knows doors that the game has since removed.
    NotFound
}
```

### WalkEnd

```blood
struct WalkEnd {
    arrived: bool
    /// Whether the character stood still before it arrived.
    stopped: bool
}
```

## Items, trees, doors and talking

| Call | What it does |
|---|---|
| `sdk.count_held(s: WorldState, id: i32) -> i32` | How many items of `id` a state's inventory holds. |
| `bot.use_item_on_loc(item: ItemTarget, target: LocTarget, timeout_ms: u64 = 10_000) -> Outcome` | Uses an item on scenery, such as fish on a range. Walks there first. |
| `bot.use_item_on_npc(item: ItemTarget, target: NpcTarget, timeout_ms: u64 = 10_000) -> Outcome` | Uses an item on an npc, such as a bucket on a cow. Walks there first. |
| `bot.chop_tree(target: LocTarget) -> Outcome` | Chops a tree and waits for the logs. `""` is any plain tree. |
| `bot.burn_logs(target: ItemTarget) -> Outcome` | Lights logs from the inventory and waits for the experience. `""` is any logs. |
| `bot.drop_item(target: ItemTarget, slots: i32 = -1) -> Outcome` | Drops items one slot at a time, and waits until each is gone. `slots` counts slots, so a stack is one. With `-1` it drops all of them. |
| `bot.pickup_item(target: GroundTarget) -> Outcome` | Picks something up from the ground. |
| `sdk.said_full(s: WorldState, mark: i64) -> bool` | Whether the server said since `mark` that the inventory is full. |
| `bot.talk_to(target: NpcTarget) -> Outcome` | Talks to an npc and waits until it answers. Then `state.dialog` holds what it says. |
| `bot.open_door(target: LocTarget) -> Outcome` | Opens a door or gate, walking to it if needed. `""` is any door or gate. |
| `sdk.option_texts(options: Vec<MenuOption>) -> str` | The options' texts for a message. |

## Mining, scenery and NPCs

| Call | What it does |
|---|---|
| `bot.mine_rock(target: LocTarget, timeout_ms: u64 = 30_000) -> Outcome` | Mines a rock until ore arrives together with Mining experience. Rocks are called "Rocks copper ore" and the like, so `"copper ore"` finds one. An empty name takes any. |
| `bot.interact_loc(target: LocTarget, option: str = "") -> Outcome` | Clicks an option of some scenery, walking there first, and waits until something comes of it. `option` is a `Pattern`, and an empty one means the first option. Success can mean that the action has only begun: `mine_rock` and `chop_tree` wait for the product. |
| `bot.interact_npc(target: NpcTarget, option: str = "") -> Outcome` | Clicks an option of an npc, as in `b.interact_npc("fishing spot", "net")`. Like `interact_loc`. |
| `bot.pickpocket(target: NpcTarget) -> Outcome` | Picks an npc's pocket once. Reasons: `stunned` when caught, `rejected` when the server threw the click away, and `not_started` when the character stood still and no attempt was reported. |

## Combat, food and prayers

| Call | What it does |
|---|---|
| `bot.equip_item(target: ItemTarget) -> Outcome` | Wields or wears an item from the inventory. |
| `bot.unequip_item(target: ItemTarget) -> Outcome` | Takes off something the character wears. |
| `bot.eat_food(target: ItemTarget) -> Outcome` | Eats or drinks something. An empty name takes the first thing that can be eaten. |
| `bot.attack(target: CombatTarget, timeout_ms: u64 = 5_000) -> Outcome` | Attacks an npc or a player, walking there if needed. It returns once the fight has begun. The server allows attacks on players only in the wilderness and against a similar level. Its own words are then in `message`, with the reason `not_attackable`. |
| `bot.attack_player(target: PlayerTarget, timeout_ms: u64 = 5_000) -> Outcome` | `attack` that looks only among players. |
| `bot.cast_spell(target: CombatTarget, spell: SpellChoice, timeout_ms: u64 = 3_000) -> Outcome` | Casts a fighting spell on an npc or a player. A splash is a success with `hit` false. `hit` is nothing if the target was gone before the outcome could be seen. A spell of the other book fails with `wrong_spellbook`, and nothing is sent. |
| `bot.cast_spell_on_player(target: PlayerTarget, spell: SpellChoice, timeout_ms: u64 = 3_000) -> Outcome` | `cast_spell` that looks only among players. |
| `bot.activate_prayer(prayer: Prayer) -> Outcome` | Turns a prayer on, if the level and the prayer points allow it. |
| `bot.deactivate_prayer(prayer: Prayer) -> Outcome` |  |
| `bot.deactivate_all_prayers() -> Outcome` |  |

### Foe

Whom to fight. A name looks among the npcs first and then among the players, so that a player called
"Goblin" can't step in for one. Pass the `NearbyPlayer` to mean the player.

```blood
enum Foe {
    Name(str)
    Npc(NearbyNpc)
    Player(NearbyPlayer)
}
```

### CombatTarget

```blood
trait CombatTarget { fn choose_foe(t: Self) -> Foe from {}; }
```

### SpellChoice

A spell as one of the `sdk.spell` constants, or by its name if it is for fighting.

```blood
trait SpellChoice { fn spell_id(s: Self) -> Option<i32> from {}; }
```

## Spell ids

The spells of the game, as `Bot.cast_spell` and the `send_spell_on_*` calls take them.

A player can cast from one of two books at a time: `bot.state.player.spellbook` says which. The
Ancient Magicks take the place of the ordinary spells once Desert Treasure is done and the altar in
the pyramid has switched them on.

| Call | What it does |
|---|---|
| `sdk.spell.by_name(name: str) -> Option<i32>` | The spell of that name that is cast on an npc or a player, as in `Fire Strike` or `ice_barrage`. |
| `sdk.spell.book_of(spell: i32) -> Option<sdk.Spellbook>` | The book a spell is in. Nothing for components that are no known spell. |

`sdk.spell.WIND_STRIKE`, `sdk.spell.CONFUSE`, `sdk.spell.WATER_STRIKE`, `sdk.spell.EARTH_STRIKE`, `sdk.spell.WEAKEN`, `sdk.spell.FIRE_STRIKE`, `sdk.spell.WIND_BOLT`, `sdk.spell.CURSE`, `sdk.spell.WATER_BOLT`, `sdk.spell.EARTH_BOLT`, `sdk.spell.FIRE_BOLT`, `sdk.spell.CRUMBLE_UNDEAD`, `sdk.spell.WIND_BLAST`, `sdk.spell.WATER_BLAST`, `sdk.spell.EARTH_BLAST`, `sdk.spell.FIRE_BLAST`, `sdk.spell.WIND_WAVE`, `sdk.spell.WATER_WAVE`, `sdk.spell.EARTH_WAVE`, `sdk.spell.FIRE_WAVE`, `sdk.spell.SARADOMIN_STRIKE`, `sdk.spell.CLAWS_OF_GUTHIX`, `sdk.spell.FLAMES_OF_ZAMORAK`, `sdk.spell.IBAN_BLAST`, `sdk.spell.VULNERABILITY`, `sdk.spell.ENFEEBLE`, `sdk.spell.STUN`, `sdk.spell.BIND`, `sdk.spell.SNARE`, `sdk.spell.ENTANGLE`, `sdk.spell.MAGIC_DART`, `sdk.spell.TELEOTHER_LUMBRIDGE`, `sdk.spell.TELEOTHER_FALADOR`, `sdk.spell.TELEOTHER_CAMELOT`, `sdk.spell.TELE_BLOCK`, `sdk.spell.ENCHANT_LVL1`, `sdk.spell.BONES_TO_BANANAS`, `sdk.spell.LOW_ALCHEMY`, `sdk.spell.VARROCK_TELEPORT`, `sdk.spell.ENCHANT_LVL2`, `sdk.spell.LUMBRIDGE_TELEPORT`, `sdk.spell.TELEKINETIC_GRAB`, `sdk.spell.FALADOR_TELEPORT`, `sdk.spell.SUPERHEAT`, `sdk.spell.CAMELOT_TELEPORT`, `sdk.spell.ENCHANT_LVL3`, `sdk.spell.HIGH_ALCHEMY`, `sdk.spell.CHARGE_WATER_ORB`, `sdk.spell.ENCHANT_LVL4`, `sdk.spell.CHARGE_EARTH_ORB`, `sdk.spell.CHARGE_FIRE_ORB`, `sdk.spell.CHARGE_AIR_ORB`, `sdk.spell.ENCHANT_LVL5`, `sdk.spell.CHARGE`, `sdk.spell.ARDOUGNE_TELEPORT`, `sdk.spell.WATCHTOWER_TELEPORT`, `sdk.spell.TROLLHEIM_TELEPORT`, `sdk.spell.SMOKE_RUSH`, `sdk.spell.SHADOW_RUSH`, `sdk.spell.BLOOD_RUSH`, `sdk.spell.ICE_RUSH`, `sdk.spell.SMOKE_BURST`, `sdk.spell.SHADOW_BURST`, `sdk.spell.BLOOD_BURST`, `sdk.spell.ICE_BURST`, `sdk.spell.SMOKE_BLITZ`, `sdk.spell.SHADOW_BLITZ`, `sdk.spell.BLOOD_BLITZ`, `sdk.spell.ICE_BLITZ`, `sdk.spell.SMOKE_BARRAGE`, `sdk.spell.SHADOW_BARRAGE`, `sdk.spell.BLOOD_BARRAGE`, `sdk.spell.ICE_BARRAGE`, `sdk.spell.PADDEWWA_TELEPORT`, `sdk.spell.SENNTISTEN_TELEPORT`, `sdk.spell.KHARYRLL_TELEPORT`, `sdk.spell.LASSAR_TELEPORT`, `sdk.spell.DAREEYAK_TELEPORT`, `sdk.spell.CARRALLANGAR_TELEPORT`, `sdk.spell.ANNAKARL_TELEPORT`, `sdk.spell.GHORROCK_TELEPORT`

## Fletching, crafting and smithing

| Call | What it does |
|---|---|
| `bot.fletch_logs(product: str = "") -> Outcome` | Cuts logs into the product whose label on the menu matches, such as `"arrow shaft"`, `"shortbow"` or `"oak long"`. An empty name takes the first one. Each call makes one batch: 15 shafts, or one bow. |
| `sdk.product_button(options: [DialogOption], product: str) -> Option<DialogOption>` | The button of a product: the first one with every word of `product`, or else one that contains it without regard to spaces, so that "shortbow" finds "Oak Short Bow". |
| `bot.craft_leather(product: str = "") -> Outcome` | Makes one piece of armour from leather, with needle and thread. `product` is part of the label, such as `"gloves"`, `"body"` or `"chaps"`. An empty one makes gloves of plain leather. |
| `sdk.smithing_place(product: str) -> Option<(i32, i32)>` | Where a product is on the anvil menu. The longest known name wins, so that "longsword" isn't a sword. |
| `bot.smith_at_anvil(product: str = "dagger", bars: str = "", timeout_ms: u64 = 10_000) -> Outcome` | Smiths one item at an anvil nearby, such as `"dagger"` or `"mithril longsword"`. Without a metal it uses the first bars it finds, unless `bars` is a `Pattern` for them. |
| `bot.craft_jewelry(product: str = "", gem: str = "", bar: str = "gold bar", timeout_ms: u64 = 10_000) -> Outcome` | Makes a `"ring"`, `"necklace"` or `"amulet"` at a furnace nearby, from a bar and a mould. `gem` is `"sapphire"` and so on, or `"gold"` for none. What is left empty comes from the mould and the gem in the inventory. |
| `bot.enchant_item(target: ItemTarget, level: i32, timeout_ms: u64 = 5_000) -> Outcome` | Enchants a piece of jewellery. `level` goes with the gem: 1 sapphire, 2 emerald, 3 ruby, 4 diamond, 5 dragonstone. |
| `bot.string_amulet(target: ItemTarget, timeout_ms: u64 = 5_000) -> Outcome` | Strings an amulet with a ball of wool. `""` is any amulet. |

## Banking

| Call | What it does |
|---|---|
| `bot.open_bank(timeout_ms: u64 = 10_000) -> Outcome` | Opens the nearest bank, walking there first. |
| `bot.deposit_item(target: ItemTarget, amount: i32 = -1) -> Outcome` | Puts an item into the open bank, all of it with `-1`. Then a name that matches several kinds of item puts in all of them, so `"^(shark\|burnt shark)"` empties both. |
| `bot.withdraw_item(target: BankTarget, amount: i32 = 1, as_note: bool = false) -> Outcome` | Takes an item out of the open bank, all of it with `-1`. `as_note` takes it as a banknote. Something that has no note comes as it is. |
| `bot.arrange_bank(order: Vec<i32>) -> Outcome` | Puts the stacks of the open bank into this order, by item id. Those that it doesn't name come after the others and keep their order among themselves. It counts everything after each step and stops with `bank_changed` if anything but the places is different. `amount` is how many moves it took. |

### BankTarget

A bank item by name, by slot, or one that was found before.

```blood
trait BankTarget { fn choose_bank_item(t: Self) -> Choice<BankItem> from {}; }
```

## Shops

| Call | What it does |
|---|---|
| `sdk.bad_amount(amount: i32, most: i32) -> Option<Outcome>` | The refusal for an amount that isn't from 1 to `most`. |
| `sdk.amount_outcome(doing: str, name: str, requested: i32, amount: i32) -> Outcome` | Sets success and reason by how much of the amount happened. |
| `bot.open_shop(target: NpcTarget) -> Outcome` | Opens a shop by trading with an npc. An empty name takes the nearest shopkeeper, or else anyone who trades, since many shops belong to someone with a name. |
| `bot.buy_from_shop(target: ShopTarget, amount: i32 = 1) -> Outcome` | Buys from the open shop. It succeeds only if all of `amount` arrived; `amount` in the outcome says how many did. |
| `bot.sell_to_shop(target: ShopTarget, amount: i32 = 1) -> Outcome` | Sells to the open shop. `-1` sells all of them. It succeeds only if all of `amount` was sold. |

`sdk.MAX_SHOP_AMOUNT`

### ShopTarget

```blood
trait ShopTarget { fn choose_goods(t: Self) -> Choice<ShopItem> from {}; }
```

## Trading with players

| Call | What it does |
|---|---|
| `sdk.count_offered(offer: [TradeItem], item: str) -> i32` | How many offered items match. |
| `sdk.missing_from(want: Vec<TradeSpec>, offer: [TradeItem]) -> Vec<TradeSpec>` | The wishes that an offer doesn't meet. |
| `sdk.surplus(more: [TradeItem], less: [TradeItem]) -> Vec<TradeItem>` | What `more` has beyond `less`, by id. |
| `bot.trade_with(target: PlayerTarget, timeout_ms: u64 = 30_000, retry_on_busy: bool = false) -> Outcome` | Opens a trade with a player, walking closer if needed. If that player asked first, this accepts. A trade that opens with someone else, whose request came in between, is turned down. |
| `bot.offer_items(items: Vec<TradeSpec>, timeout_ms: u64 = 15_000) -> Outcome` | Puts items into the bot's side of the open trade. Any change takes back what either side accepted. |
| `bot.accept_trade(timeout_ms: u64 = 10_000) -> TradeOutcome` | Accepts the screen that shows, and waits until something comes of it: the second screen, the end of the trade, or the wait for the other side. |
| `bot.decline_trade(timeout_ms: u64 = 5_000) -> Outcome` | Turns the open trade down and waits until its screen is gone. |
| `bot.trade(target: PlayerTarget, plan: TradePlan) -> TradeOutcome` | Trades with a player from the request to the end: puts in `plan.give`, and accepts once the offer holds `plan.want`. |
| `bot.trade_if(target: PlayerTarget, plan: TradePlan, accept: ([TradeItem]) -> bool) -> TradeOutcome` | `trade` with a rule of its own in place of `plan.want`. `accept` sees the other side's offer whenever it changes and about every two seconds, and once more on the second screen. |
| `bot.serve_trades(serve: ServePlan) -> Served` | Accepts the requests of other players and trades with each, until the time is up. A collector of what several bots gather uses this. |
| `bot.serve_trades_until(serve: ServePlan, done: (WorldState) -> bool, accept: ([TradeItem]) -> bool) -> Served` | `serve_trades` that also stops once `done` holds between two trades, and that decides by `accept` in place of `plan.want`. |

### TradeSpec

An item to give or to ask for in a trade.

```blood
struct TradeSpec {
    /// A name pattern.
    item: str
    /// To give, how many, or `-1` for all. To ask for, at least how many.
    amount: i32 = 1
}
```

### TradePlan

What a trade is about.

```blood
struct TradePlan {
    give: Vec<TradeSpec> = []
    /// What the other side has to offer before the bot accepts. Empty means that anything will do,
    /// even nothing.
    want: Vec<TradeSpec> = []
    /// How long both screens may take in all.
    timeout_ms: u64 = 60_000
    /// How long the other player may take to answer the request.
    request_timeout_ms: u64 = 30_000
    /// Turns the trade down if the offer isn't good enough after this long. Otherwise a player who
    /// won't pay can hold the bot for the whole timeout.
    reject_after_ms: Option<u64> = .None
    /// Keeps asking a player who is busy, until `request_timeout_ms`.
    retry_on_busy: bool = false
}
```

### TradeOutcome

How a trade ended. Without `success` nothing changed hands.

```blood
struct TradeOutcome {
    success: bool = false
    message: str = ""
    /// `player_not_found`, `no_response`, `declined`, `busy`, `offer_failed`, `want_not_met`,
    /// `no_space`, `not_open`, `timeout` or `error`.
    reason: str = ""
    partner: str = ""
    /// What left the inventory.
    gave: Vec<TradeItem> = []
    /// What arrived in it.
    received: Vec<TradeItem> = []
    /// What the other side offered but didn't arrive. It falls to the ground when the inventory is
    /// full.
    possibly_dropped: Vec<TradeItem> = []
}
```

### ServePlan

How `serve_trades` treats the players who ask.

```blood
struct ServePlan {
    /// A name pattern for the players it trades with. Empty means everyone.
    from: str = ""
    /// The trade with each. `plan.timeout_ms` counts from when its screen opens.
    plan: TradePlan = TradePlan {}
    /// Stops after this many trades that went through.
    max_trades: Option<u64> = .None
    timeout_ms: u64 = 600_000
}
```

### Served

What `serve_trades` did.

```blood
struct Served {
    /// Every trade in order, also those that didn't go through.
    trades: Vec<TradeOutcome> = []
    /// Why it stopped: `until`, `max_trades` or `timeout`.
    reason: str = ""
    message: str = ""
}
```

## Grand Exchange

| Call | What it does |
|---|---|
| `bot.ge() -> Option<GeState>` | Your offers and the exchange's screen, or `.None` while no exchange is open. |
| `sdk.is_ge_query(query: str) -> bool` |  |
| `bot.refuse_ge() -> Option<GeOutcome>` | The outcome if this server can't trade. Asked before walking or advising anything. |
| `bot.open_ge(timeout_ms: u64 = 15_000) -> GeOutcome` | Walks to the Grand Exchange in the west bank of Varrock and opens it. |
| `bot.search_ge(query: str, side: GeSide = .Buy, timeout_ms: u64 = 15_000) -> GeOutcome` | Searches the catalogue in a free slot. The matches are then in `b.ge()`, under `search`. The side `.Sell` finds only items in the backpack. |
| `bot.place_offer(request: GeRequest, timeout_ms: u64 = 30_000) -> GeOutcome` | Places an offer with what the backpack holds, and returns it as the server accepted it. |
| `bot.cancel_offer(offer_id: i64, timeout_ms: u64 = 15_000) -> GeOutcome` | Cancels what is left of an offer, by its id and not its slot. What comes back waits for `collect_offer`. |
| `bot.collect_offer(offer_id: i64, notes: bool = true, timeout_ms: u64 = 15_000) -> GeOutcome` | Collects what one offer has earned so far, items as notes if `notes` is set. What doesn't fit stays in the exchange. |
| `bot.collect_all(timeout_ms: u64 = 15_000) -> GeOutcome` | Collects from all offers, as notes and coins. |

`sdk.GE_SLOTS`

### GeOutcome

What a Grand Exchange action did.

```blood
struct GeOutcome {
    success: bool = false
    message: str = ""
    /// One word to test for, such as `ge_unavailable`, `no_interface`, `no_slot` or `timeout`.
    reason: str = ""
    /// The last step was sent, but its result was not seen. Look at `Bot.ge` before trying again.
    is_unknown: bool = false
    /// The offer placed or cancelled. It may not be filled yet.
    offer: Option<GeOffer> = .None
    /// How many items and coins arrived in the backpack.
    items: i64 = 0
    coins: i64 = 0
}
```

### GeRequest

An offer to place. `item` is an unnoted item id, and `price` is for one of them.

```blood
struct GeRequest {
    item: i32
    side: GeSide
    quantity: i64
    price: i64
    /// Counts from 0. Without it, the first empty slot.
    slot: Option<i32> = .None
}
```

## Market prices

| Call | What it does |
|---|---|
| `sdk.MarketClient.at(url: str) -> MarketClient fails { MarketError }` | A client for the game at `url`, which is the game's web address and not the gateway's. Only its scheme, host and port are used, so a password in it goes nowhere. |
| `bot.market() -> MarketClient fails { MarketError }` | The market of the server this bot plays on. It needs no connection. |
| `market_client.status() -> GeAvailability fails { MarketError }` | Whether the server has a Grand Exchange. |
| `market_client.items(query: str = "", sort: Option<MarketSort> = .None, days: i64 = 7, limit: i64 = 25, offset: i64 = 0) -> MarketItems fails { MarketError }` | Finds items by name, allowing for typos and short names such as `"rscim"`, and quotes them. An empty `query` means all. `days` is the period of the totals: 1, 7, 30 or 90. The server returns at most 100 items at once. |
| `market_client.item(id: i64, days: i64 = 7) -> MarketQuote fails { MarketError }` | Quotes one item by its id, unnoted. |
| `market_client.history(id: i64, from: Option<i64> = .None, to: Option<i64> = .None, interval: i64 = DAY_MS) -> MarketHistory fails { MarketError }` | The trades of one item by hour or day, as `interval` says. Without `from` and `to` it covers the last 30 days. |
| `market_client.fetch(path: str, params: [(str, str)]) -> str fails { MarketError }` | Requests a page of the market and returns its JSON. |

`sdk.NO_EXCHANGE`, `sdk.HOUR_MS`, `sdk.DAY_MS`

### MarketSort

How `MarketClient.items` orders its results. All but `Relevance`, `Name` and `NameDesc` are rankings.

```blood
enum MarketSort {
    Relevance
    Name
    NameDesc
    Recent
    Rises
    Falls
    MarketCap
    Price
    Volume
    Value
    BuyValue
    SellRecent
}
```

### MarketQuote

Prices are per item, in coins. Times are milliseconds since 1970.

```blood
struct MarketQuote {
    id: i64 = 0
    name: str = ""
    /// The value in the item's definition. Not a market price.
    base_price: i64 = 0
    item: i64 = 0
    /// The highest open offer to buy, and the lowest to sell.
    bid: Option<i64> = .None
    ask: Option<i64> = .None
    buy_quantity: i64 = 0
    /// Coins waiting in open offers to buy.
    buy_value: i64 = 0
    sell_quantity: i64 = 0
    /// Coins asked for in open offers to sell.
    sell_value: i64 = 0
    /// When the newest open offer to sell was made.
    last_sell_at: Option<i64> = .None
    /// Items traded in the chosen period.
    volume: i64 = 0
    /// Coins paid in the chosen period.
    gross: i64 = 0
    tax: i64 = 0
    trades: i64 = 0
    last_price: Option<i64> = .None
    last_trade_at: Option<i64> = .None
    /// The average price in the chosen period, weighted by quantity.
    vwap: Option<f64> = .None
    /// The last price before the chosen period.
    reference_price: Option<i64> = .None
    change: Option<i64> = .None
    change_percent: Option<f64> = .None
    /// The quantity on sale times the last price. Not the value of all such items.
    market_cap: Option<i64> = .None
}
```

### MarketSummary

```blood
struct MarketSummary {
    volume: i64 = 0
    gross: i64 = 0
    active_items: i64 = 0
    total_items: i64 = 0
}
```

### MarketItems

```blood
struct MarketItems {
    items: Vec<MarketQuote> = []
    total: i64 = 0
    offset: i64 = 0
    limit: i64 = 0
    days: i64 = 7
    sort: MarketSort = .Relevance
    updated_at: i64 = 0
    summary: MarketSummary = MarketSummary {}
    /// The item that is traded most.
    featured: Option<MarketQuote> = .None
}
```

### MarketPeriod

The trades of one hour or day, which starts at `time`.

```blood
struct MarketPeriod {
    time: i64 = 0
    volume: i64 = 0
    gross: i64 = 0
    tax: i64 = 0
    low: i64 = 0
    high: i64 = 0
    vwap: f64 = 0.0
    trades: i64 = 0
}
```

### MarketHistory

```blood
struct MarketHistory {
    item: i64 = 0
    from: i64 = 0
    to: i64 = 0
    interval: i64 = 0
    /// Periods without a trade are left out.
    history: Vec<MarketPeriod> = []
}
```

### GeAvailability

Whether this server has a Grand Exchange.

```blood
struct GeAvailability {
    enabled: bool
    message: Option<str> = .None
}
```

### MarketError

```blood
enum MarketError {
    /// The server has switched the Grand Exchange off. Trying again won't help.
    Unavailable { why: str }
    /// The request failed or was refused. `status` is 0 if there was no answer.
    Failed { status: i32, why: str }
}
```

### MarketClient

```blood
struct MarketClient {
    /// Such as `http://localhost:8888`.
    origin: str
}
```

## Windows, dialogs and the tutorial

| Call | What it does |
|---|---|
| `sdk.is_blocked(s: WorldState) -> bool` | Whether a window is open that only informs. A choice between answers isn't one. |
| `bot.dismiss_blocking_ui()` | Closes windows that only inform, such as a new level or a book. Leaves a question for the script to answer. |
| `bot.wait_for_effect(timeout_ms: u64, ready: (WorldState) -> bool) -> bool` | Like `wait_until`, but closes windows that only inform while it waits. It returns true only with none of them open, so that the next action isn't blocked. |
| `bot.close_interface(timeout_ms: u64 = 5_000) -> Outcome` | Closes whatever window is open, such as a book, a scroll or the bank. |
| `bot.close_bank(timeout_ms: u64 = 5_000) -> Outcome` |  |
| `bot.close_shop(timeout_ms: u64 = 5_000) -> Outcome` |  |
| `bot.on_tutorial_island() -> bool` | Whether the character is on Tutorial Island or in the caves below it. |
| `bot.skip_tutorial(randomize: bool = true) -> Outcome` | Gets a new character off Tutorial Island by talking to the guide, and does nothing anywhere else. `randomize` gives it a random look when the game asks for one. This repository's own server takes new characters past the tutorial by itself. It fails with `still_there` on a server whose guide doesn't offer to skip the tutorial. |

## Waiting for something

| Call | What it does |
|---|---|
| `bot.wait_for_level(skill: str, level: i32, timeout_ms: u64 = 60_000) -> bool` | Waits until a skill's trained level is at least `level`. |
| `bot.wait_for_item(name: str, timeout_ms: u64 = 30_000) -> Option<InventoryItem>` | Waits until the inventory holds an item of that name. |
| `bot.wait_for_dialog_close(timeout_ms: u64 = 30_000) -> bool` |  |
| `bot.wait_for_idle(timeout_ms: u64 = 10_000) -> bool` | Waits until the character has stood still for a whole tick. |
| `bot.navigate_dialog(choices: Vec<str>) -> Outcome` | Answers one dialog page after another. Each choice is a `Pattern` for the option to click, and an empty one clicks "continue". A choice that no option matches is skipped. The outcome is then no success, `amount` has the number of clicks, and `message` names the first choice that was skipped. |

## Finding things in the state

| Call | What it does |
|---|---|
| `sdk.count_matching(items: [InventoryItem], pattern: Pattern) -> i32` | How many of the items whose name matches there are, counting whole stacks. |
| `sdk.count_id(items: [InventoryItem], id: i32) -> i32` | How many of item `id` there are, counting whole stacks. |
| `bot.item(name: str) -> Option<InventoryItem>` |  |
| `bot.item_at(slot: i32) -> Option<InventoryItem>` |  |
| `bot.count(name: str) -> i32` | How many matching items the inventory holds, counting whole stacks. |
| `bot.is_full() -> bool` | Whether all 28 slots are taken. |
| `bot.worn(name: str) -> Option<InventoryItem>` |  |
| `bot.banked(name: str) -> Option<BankItem>` | An item in the bank, which has to be open. |
| `bot.npc(name: str, reachable: bool = false) -> Option<NearbyNpc>` | With `reachable`, only one that there is a way to. |
| `bot.player(name: str, reachable: bool = false) -> Option<NearbyPlayer>` | A player by shown name or login name. With `reachable`, only one that there is a way to. |
| `bot.loc(name: str, option: str = "", reachable: bool = false) -> Option<NearbyLoc>` | A piece of scenery. With `option`, only one that offers a matching option: some objects stand on top of a twin that does nothing. With `reachable`, only one that there is a way to. |
| `bot.ground_item(name: str, reachable: bool = false) -> Option<GroundItem>` | With `reachable`, only one that there is a way to. |
| `sdk.find_option(options: [MenuOption], pattern: Pattern) -> Option<MenuOption>` | The first option whose text matches. |
| `bot.is_praying(prayer: Prayer) -> bool` |  |
| `chat_filter.accepts(m: GameMessage, text: Pattern) -> bool` | Whether a message passes the filter. `text` is `Pattern.new(f.text)`, so that a loop makes it once. |
| `bot.recent_chat(filter: ChatFilter, limit: u64 = 20) -> Vec<GameMessage>` | The last `limit` messages that pass the filter, oldest first. With 0, all that are kept. |
| `bot.wait_for_chat(filter: ChatFilter, timeout_ms: u64 = 30_000) -> Option<GameMessage>` | Waits for a message that arrives from now on and passes the filter. `.None` if none came in time. |

### ChatFilter

What a chat call looks for.

```blood
struct ChatFilter {
    /// Part of the sender's shown or login name. Empty means anyone.
    from: str = ""
    /// A `Pattern` for the text. Empty means any.
    text: str = ""
    /// `GameMessage.kind` values. Empty means whatever players say, public or private.
    kinds: Vec<i32> = []
    include_self: bool = false
}
```

## Name patterns

| Call | What it does |
|---|---|
| `sdk.Pattern.new(text: str) -> Pattern` |  |
| `sdk.Pattern.exactly(name: str) -> Pattern` | Matches exactly `name`, ignoring case. |
| `sdk.Pattern.containing(text: str) -> Pattern` | Matches any name that contains `text`, ignoring case. Nothing in `text` is special. |
| `pattern.matches(name: str) -> bool` |  |
| `sdk.escape_pattern(text: str) -> str` | `text` with every character that is special in a regular expression made plain. |
| `sdk.contains_text(name: str, text: str) -> bool` | Whether `name` contains `text`, ignoring case. |
| `sdk.player_name_forms(name: str) -> Vec<str>` | The name as the game shows it ("Acct 74e9ad") and as the player logs in ("acct_74e9ad"). |
| `sdk.matches_player_name(text: str, name: str) -> bool` | Whether `text` occurs in the player's shown or login name, ignoring case. |
| `sdk.best_match(items: [Named + std.Clone], pattern: Pattern) -> Option<Named + std.Clone>` | The best match: something reachable before something that isn't, then the shortest name, then the first in the list. So "hopper" finds "Hopper" and not a nearer "Hopper controls". If no match is reachable it still returns one. Check its `reachable` before walking to it. |
| `sdk.best_player(players: [NearbyPlayer], pattern: Pattern) -> Option<NearbyPlayer>` | `best_match` for players, who are found by their login name too. |

### Pattern

A name to look for: a regular expression that ignores case, as in `"tree"`, `"^oak$"` or
`"ore|coal"`.

Item names such as "Cake (1/3)" hold characters that mean something in a regular expression. If
nothing matches such a text as an expression, lookups try it as plain text.

```blood
struct Pattern {
    /// The text it was made from.
    text: str
}
```

### Named

Something in the world or in an inventory that lookups find by name.

```blood
trait Named {
    fn name_of(x: Self) -> str from {};
    /// False only when the client knows there is no path to it.
    fn is_reachable(x: Self) -> bool;
}
```

## The connection and the state

| Call | What it does |
|---|---|
| `sdk.Bot.new(config: Config) -> Bot` | A bot that isn't connected yet. |
| `sdk.connect(config: Config) -> Bot` | A bot for the character in `config`, connected. |
| `bot.connect()` | Connects to the gateway and waits for the game, as `config` says. It succeeds once the gateway accepted the login, even if the game isn't ready by then. |
| `bot.disconnect()` | Ends the connection. The character stays in the game. |
| `bot.is_connected() -> bool` | Whether the gateway accepted this bot. If there is still no state, no game client is logged in. |
| `bot.state_age() -> i64` | How old the state is, in milliseconds. |
| `bot.limit_time(ms: u64) -> Option<u64>` | Lets this bot run for at most `ms` from now, or less if an earlier limit is closer. Returns the limit it replaced, for `restore_limit`. When it is over, every wait fails with `.OutOfTime`. |
| `bot.restore_limit(old: Option<u64>)` | Undoes `limit_time`. |
| `bot.check_time()` |  |
| `bot.wait_until(timeout_ms: u64, ready: (WorldState) -> bool) -> bool` | Waits until `ready` holds for the state, which it checks at once and then for every new one. False if `timeout_ms` passed first. |
| `bot.wait_for_change(timeout_ms: u64, ready: (WorldState) -> bool) -> bool` | Like `wait_until`, but only a state that arrives from now on counts. |
| `bot.next_state(end: u64) -> bool` | Waits for the next state until `end`, a `Link.now`. For a loop that remembers something between states. |
| `bot.wait_for_update() -> bool` | Waits for the next state. False if none comes within five seconds. |
| `bot.wait_ticks(ticks: i32 = 1) -> bool` | Waits for `ticks` game ticks. False if the game stopped sending states or began anew after a login. |
| `bot.pause(ms: u64)` | Waits for `ms` milliseconds, taking in states meanwhile. |
| `bot.wait_for_ready(timeout_ms: u64 = 15_000) -> bool` | Waits until the character is in the game with something around it. |
| `bot.wait_for_connection(timeout_ms: u64 = 60_000) -> bool` | Waits for a lost connection to come back. False if it didn't in time. |
| `bot.send_action(action: Action) -> ActionResult` | Sends one action and waits for the game client to carry it out. A dropped action comes back as a failed result, so a script can try again. It fails only without a connection. |
| `bot.send_together(actions: Vec<Action>) -> Vec<ActionResult>` | Sends several actions at once and waits until the game client has carried out all of them, which is much quicker than one after another. The results come in the same order. The game server takes in only the first few clicks of a tick, five in the original game, and drops the rest. |
| `bot.screenshot(timeout_ms: u64 = 10_000) -> Result<str, str>` | A picture of the game as a `data:image/png;base64,` address, or why there is none. Only the browser client can make one. |
| `bot.status() -> BotStatus` | Asks the gateway whether the bot is online and who controls it. Reads as offline if the gateway doesn't answer. |
| `bot.launch_browser()` | Opens the game page in the person's web browser. |
| `bot.wait_for_client(timeout_ms: u64) -> bool` | Waits until a game client is online with the character in the game. |
| `bot.new_chat(filter: ChatFilter = ChatFilter {}) -> Vec<GameMessage>` | Chat since the last call that passes the filter, oldest first. The first call looks at all of it. What the filter leaves out counts as read too. |

### ConnectionState

```blood
enum ConnectionState {
    Disconnected
    Connecting
    Connected
    /// Lost, and trying again.
    Reconnecting
}
```

### Halt

Why a bot can't go on. An action that merely didn't work returns an `Outcome` or `ActionResult`.

```blood
enum Halt {
    /// There is no connection to the gateway and none is coming back.
    NotConnected { why: str }
    /// The time that `Bot.limit_time` or the script runner allowed is over.
    OutOfTime
    /// The script itself gave up. `sdk` never raises this one.
    Stopped { why: str }
}
```

### Bot

One RuneScape character under control of this program.

`state` is the newest state. It changes only during a call that waits, so it stays the same
between two such calls. Any call that takes `mut` may wait.

```blood
struct Bot {
    config: Config
    /// The newest state, or an empty one if `has_state` is false.
    state: WorldState = WorldState {}
    has_state: bool = false
    /// When the gateway received `state`, in milliseconds since 1970.
    state_received_at: i64 = 0
    /// The longest chat message the server accepts.
    max_message_length: u64 = 80
    connection: ConnectionState = .Disconnected
    /// How often reconnecting was tried since the connection was lost.
    reconnect_attempt: u32 = 0
    /// The chat since `connect`.
    chat: ChatHistory
    /// Doors that didn't open lately, which paths avoid.
    shut_doors: Vec<ShutDoor> = []
}
```

### ShutDoor

A door that paths avoid until `until`, a `Link.now`.

```blood
struct ShutDoor {
    level: i32
    x: i32
    z: i32
    until: u64
}
```

## Single actions

| Call | What it does |
|---|---|
| `bot.send_walk(x: i32, z: i32, running: bool = true) -> ActionResult` |  |
| `bot.send_interact_loc(x: i32, z: i32, loc_id: i32, option: i32 = 1) -> ActionResult` | Picks option `option` (a `MenuOption.op_index`) of a piece of scenery. |
| `bot.send_interact_npc(npc_index: i32, option: i32 = 1) -> ActionResult` |  |
| `bot.send_interact_player(player_index: i32, option: i32 = 2, approach: Option<bool> = .None) -> ActionResult` | Option 2 attacks in the wilderness, 3 follows and 4 trades. |
| `bot.send_talk(npc_index: i32) -> ActionResult` |  |
| `bot.send_pickup(x: i32, z: i32, item_id: i32) -> ActionResult` |  |
| `bot.send_use_item(slot: i32, option: i32 = 1, interface_id: Option<i32> = .None) -> ActionResult` | Picks an option of an item: eat, wear, bury. `interface_id` is for an item that isn't in the inventory tab, such as one on the side of a bank. |
| `bot.send_use_equipment(slot: i32, option: i32 = 1) -> ActionResult` |  |
| `bot.send_drop(slot: i32) -> ActionResult` |  |
| `bot.send_use_item_on_item(source_slot: i32, target_slot: i32) -> ActionResult` | Uses one inventory item on another. It refuses while a shop, bank or trade is open. Those replace the inventory tab, and the server would drop the action without a word. |
| `bot.send_use_item_on_loc(item_slot: i32, x: i32, z: i32, loc_id: i32) -> ActionResult` |  |
| `bot.send_use_item_on_npc(item_slot: i32, npc_index: i32) -> ActionResult` |  |
| `bot.send_use_item_on_ground_item(item_slot: i32, x: i32, z: i32, item_id: i32) -> ActionResult` |  |
| `bot.send_click_dialog(option: i32 = 0) -> ActionResult` | Picks a dialog option by its `DialogOption.index`, which counts from 1. With 0 it clicks "continue". `click_dialog` finds the option by its text. |
| `bot.click_dialog(text: str) -> ActionResult` | Picks the dialog option whose text matches. The client refuses with `stale_dialog` if the dialog moved on meanwhile. |
| `bot.send_click_component(component_id: i32) -> ActionResult` | Presses a plain button. |
| `bot.send_click_component_option(component_id: i32, option: i32 = 1, slot: i32 = 0) -> ActionResult` | Picks an option on an item slot of an interface, as in smithing. |
| `bot.click_interface_option(text: str) -> ActionResult` | Presses the first button of the open interface whose text matches. |
| `bot.send_click_interface_option(position: i32) -> ActionResult` | Presses the button at a place in `bot.state.interface.options`, counted from 0. That is not its `InterfaceOption.index`. `click_interface_option` finds the button by its text. |
| `bot.send_accept_design() -> ActionResult` |  |
| `bot.send_randomize_design() -> ActionResult` |  |
| `bot.send_shop_buy(slot: i32, amount: i32 = 1) -> ActionResult` |  |
| `bot.send_shop_sell(slot: i32, amount: i32 = 1) -> ActionResult` |  |
| `bot.send_close_shop() -> ActionResult` |  |
| `bot.send_close_modal() -> ActionResult` | Closes whatever interface is open. |
| `bot.send_amount(value: i32) -> ActionResult` | Answers an "Enter amount" prompt. |
| `bot.send_bank_deposit(slot: i32, amount: i32 = 1) -> ActionResult` | An `amount` of -1 deposits all. |
| `bot.send_bank_withdraw(slot: i32, amount: i32 = 1) -> ActionResult` |  |
| `bot.send_bank_move(slot: i32, to_slot: i32) -> ActionResult` | Drags the stack in one slot of the open bank to another one. |
| `bot.send_set_combat_style(style: i32) -> ActionResult` | Picks a style of the combat tab, 0 to 3. |
| `bot.send_special_attack(on: bool = true) -> ActionResult` | Switches the special attack on or off and waits until it is. Does nothing if it already is. It fails with `no_special_attack` or `insufficient_energy`. The dragon battleaxe and Excalibur act at once and never stay on. |
| `bot.send_toggle_prayer(prayer: Prayer) -> ActionResult` |  |
| `bot.send_spell_on_npc(npc_index: i32, spell: i32) -> ActionResult` | Casts one of the `sdk.spell` spells. This and the calls below fail with `wrong_spellbook` if the spell is in the book that is not switched on. |
| `bot.send_spell_on_player(player_index: i32, spell: i32) -> ActionResult` |  |
| `bot.send_spell_on_item(slot: i32, spell: i32) -> ActionResult` |  |
| `bot.send_spell_on_ground_item(x: i32, z: i32, item_id: i32, spell: i32) -> ActionResult` |  |
| `bot.send_spell_on_loc(x: i32, z: i32, loc_id: i32, spell: i32) -> ActionResult` | Casts on scenery, as in charging an orb at an obelisk. |
| `bot.send_set_tab(tab: i32) -> ActionResult` |  |
| `bot.send_wait(ticks: i32 = 1) -> ActionResult` | Has the client itself wait. `wait_ticks` only watches. |
| `bot.send_say(message: str) -> ActionResult` | Says one line in public chat. The server cuts it at `max_message_length` and filters words. `data` holds what became of it. |
| `bot.send_private_message(to: str, message: str) -> ActionResult` | Sends one line to a player anywhere in the game. The server takes one chat line per tick. |
| `bot.say(text: str, options: SayOptions = SayOptions {}) -> Vec<ActionResult>` | Says a text of any length in public chat, as several lines if needed. One result per line. |
| `bot.dm(to: str, text: str, options: SayOptions = SayOptions {}) -> Vec<ActionResult>` | Like `say`, but privately to one player. |
| `bot.trade_state() -> TradeState` | The trade, or a closed one if there is none. |
| `bot.send_trade_request(player_index: i32) -> ActionResult` | Asks a player to trade. Asking someone who already asked you accepts, and opens the trade. |
| `bot.send_offer(slot: i32, amount: i32 = 1) -> ActionResult` | Adds items of an inventory slot to the offer. An `amount` of -1 adds all. |
| `bot.send_retract(slot: i32, amount: i32 = 1) -> ActionResult` | Takes items back out of the offer. Any change of an offer makes both players accept again. |
| `bot.send_accept_trade() -> ActionResult` | Accepts the trade screen that is open. Both players have to, on both screens. |
| `bot.send_decline_trade() -> ActionResult` |  |
| `bot.wait_for_trade_request(from: str = "", timeout_ms: u64 = 30_000) -> Option<str>` | Waits for a trade request and returns who sent it. `from` accepts only one sender. |
| `bot.scan_locs(radius: i32 = 15) -> Vec<NearbyLoc>` | All scenery within `radius` tiles on this floor, nearest first. The state holds only the closest. |
| `bot.scan_ground_items(radius: i32 = 15) -> Vec<GroundItem>` | All items on the ground within `radius` tiles, nearest first. |
| `bot.send_ge_search(query: str) -> ActionResult` | Filters the catalogue of the open Grand Exchange. A success means that it was sent: `search_ge` waits for the answer. |

`sdk.TRADE_SIDE_ITEMS`, `sdk.TRADE_OFFER`, `sdk.TRADE_ACCEPT`, `sdk.TRADE_CONFIRM`

### SayOptions

How `say` and `dm` cut a long text into lines.

```blood
struct SayOptions {
    /// The longest line. With 0, or more than the server takes, it is `max_message_length`.
    max_length: u64 = 0
    /// Game ticks between two lines.
    delay_ticks: i32 = 1
}
```

## Outcomes, and tools for your own actions

| Call | What it does |
|---|---|
| `outcome.is_partial() -> bool` | Whether some of what was asked for happened, but not all of it. |
| `sdk.did(message: str) -> Outcome` |  |
| `sdk.did_not(reason: str, message: str) -> Outcome` |  |
| `sdk.sent_outcome(r: ActionResult) -> Outcome` | The outcome of sending one action, without waiting for its effect. |
| `choice.or_usual(usual: str) -> Choice<T>` | The choice, or what an action usually is about if it was given the empty name. |
| `choice.label() -> str` | How a message names the target. |
| `bot.pick_loc(c: Choice<NearbyLoc>, option: str = "") -> Option<NearbyLoc>` | The scenery meant. One that was found on another floor is looked up again, because a click on it would land on whatever is at that place on this floor. |
| `bot.same_loc(l: NearbyLoc) -> Option<NearbyLoc>` | The same scenery in the newest state, by its id and place. |
| `bot.pick_loc_again(c: Choice<NearbyLoc>, first: NearbyLoc, option: str = "") -> Option<NearbyLoc>` | The target after some walking: by name the best match now, or else the scenery that was chosen, or what took its place under the same name. |
| `bot.pick_npc(c: Choice<NearbyNpc>) -> Option<NearbyNpc>` |  |
| `bot.same_npc(index: i32) -> Option<NearbyNpc>` | The same npc in the newest state. Its index stays the same while it walks about. |
| `bot.pick_npc_again(c: Choice<NearbyNpc>) -> Option<NearbyNpc>` | The target after some walking: by name the best match now, or else the npc that was chosen. |
| `bot.same_player(index: i32) -> Option<NearbyPlayer>` |  |
| `bot.pick_player(c: Choice<NearbyPlayer>) -> Option<NearbyPlayer>` |  |
| `bot.pick_item(c: Choice<InventoryItem>) -> Option<InventoryItem>` |  |
| `bot.pick_ground(c: Choice<GroundItem>) -> Option<GroundItem>` |  |
| `bot.x() -> i32` |  |
| `bot.z() -> i32` |  |
| `bot.floor() -> i32` | The floor the character is on, 0 to 3. |
| `sdk.tiles_between(x1: i32, z1: i32, x2: i32, z2: i32) -> i32` | Tiles between two places as the game counts them: a diagonal step is one. |
| `bot.distance_to(x: i32, z: i32) -> i32` |  |
| `bot.message_mark() -> i64` | Marks the newest message, for `server_said`. Take it just before an action. |
| `sdk.is_server_message_after(m: GameMessage, mark: i64) -> bool` | Whether the server itself wrote the message after `mark`. What players say never counts, or anyone nearby could say "Accepted trade." and be believed. |
| `sdk.server_said(s: WorldState, mark: i64, phrases: [str]) -> Option<str>` | The first server message since `mark` that contains one of `phrases`, in lower case. |
| `bot.cannot_reach(mark: i64) -> bool` |  |
| `bot.reject_mark() -> i32` | Counts the clicks that the server threw away, for `was_rejected`. `-1` if the client doesn't report them. |
| `sdk.was_rejected(s: WorldState, mark: i32) -> bool` | Whether the server has probably thrown a click away since `mark`. Nothing tells why: a window in the way, a stun, or a target that left are all possible, so just try again. |
| `sdk.inventory_print(s: WorldState) -> str` | The inventory as text, to notice any change. Milking a cow shows in no other way. |
| `sdk.option_named(options: [MenuOption], text: str) -> Option<MenuOption>` | The option whose whole text is `text`, ignoring case. |
| `sdk.option_with(options: [MenuOption], text: str) -> Option<MenuOption>` | The first option that contains `text`, in lower case. |

`sdk.CANNOT_REACH`, `sdk.PVP_REFUSALS`, `sdk.ALREADY_FIGHTING`, `sdk.NO_RUNES`, `sdk.MAGIC_LEVEL_TOO_LOW`, `sdk.SPLASH_SPOTANIM`

### Outcome

What a high-level action did.

Such an action returns when its effect shows in the game, not when the click was sent. It never
fails because the game refused something: then `success` is false, and `reason` and `message`
say why.

```blood
struct Outcome {
    success: bool = false
    /// One sentence for a person or a log.
    message: str = ""
    /// One word to test for, such as `cant_reach`, `timeout`, `item_not_found` or `inventory_full`.
    /// Empty if there is nothing to add.
    reason: str = ""
    /// The item that was made, taken, bought or taken off.
    item: Option<InventoryItem> = .None
    /// The scenery it was about, after the action.
    loc: Option<NearbyLoc> = .None
    /// How many items or attempts were asked for.
    requested: i32 = 0
    /// How many of them happened.
    amount: i32 = 0
    xp_gained: i32 = 0
    /// Hitpoints regained.
    hp_gained: i32 = 0
    /// Whether a spell hit. `.None` for everything else, and when the outcome of a cast was not seen.
    hit: Option<bool> = .None
}
```

### Choice

A name to look for, or one thing that was found before.

So `bot.attack("cow")` takes the best match, and `bot.attack(npc)` that very npc.

```blood
enum Choice<T> {
    Name(str)
    This(T)
}
```

### LocTarget

```blood
trait LocTarget { fn choose_loc(t: Self) -> Choice<NearbyLoc> from {}; }
```

### NpcTarget

```blood
trait NpcTarget { fn choose_npc(t: Self) -> Choice<NearbyNpc> from {}; }
```

### PlayerTarget

```blood
trait PlayerTarget { fn choose_player(t: Self) -> Choice<NearbyPlayer> from {}; }
```

### ItemTarget

```blood
trait ItemTarget { fn choose_item(t: Self) -> Choice<InventoryItem> from {}; }
```

### GroundTarget

```blood
trait GroundTarget { fn choose_ground(t: Self) -> Choice<GroundItem> from {}; }
```

## The state as text

World states as text, for people and agents to read.

| Call | What it does |
|---|---|
| `sdk.strip_colors(text: str) -> str` | Text without the client's color codes, such as `@red@`. |
| `sdk.cut_text(text: str, most: u64) -> str` | The first `most` bytes at the most, without cutting a character in two. |
| `sdk.format_state(s: WorldState, options: FormatOptions = FormatOptions {}) -> str` | The whole state as Markdown. |
| `sdk.format_summary(s: WorldState, age_ms: i64 = 0, xp_before: Option<Vec<SkillState>> = .None) -> str` | What the character looks like in a few lines: place, health, experience since `xp_before`, inventory, what blocks the next action, and the last messages. |

### FormatOptions

```blood
struct FormatOptions {
    /// How old the state is, in milliseconds.
    age_ms: Option<i64> = .None
    /// Shows only messages after this tick.
    since_tick: i32 = -1
    /// Leaves out untrained skills, NPC indexes and what NPCs and scenery offer.
    brief: bool = false
}
```

## The state as short JSON

World states as short JSON, for programs that have to read them.

| Call | What it does |
|---|---|
| `sdk.summarize_state(s: WorldState, age_ms: Option<i64> = .None, since_tick: i32 = -1, detail: WorldDetail = .Brief) -> WorldSummary` |  |

### WorldDetail

```blood
enum WorldDetail {
    /// At most 10 things of each kind nearby and 5 messages.
    Brief
    /// At most 50 of each.
    Full
}
```

### WorldList

A list that was cut short and says how long it was.

```blood
struct WorldList<T> {
    total: u64 = 0
    items: Vec<T> = []
}
```

### WorldSummary.Player

```blood
struct WorldSummary.Player {
    name: str
    combat_level: i32
    x: i32
    z: i32
    level: i32
    hp: i32
    max_hp: i32
    run_energy: i32
    is_dead: bool
    in_combat: bool
    combat_target_index: Option<i32>
}
```

### WorldSummary.Skill

```blood
struct WorldSummary.Skill {
    name: str
    level: i32
    base_level: i32
    xp: i32
}
```

### WorldSummary.Item

```blood
struct WorldSummary.Item {
    slot: i32
    id: i32
    name: str
    count: i32
}
```

### WorldSummary.Inventory

```blood
struct WorldSummary.Inventory {
    free_slots: i64
    items: Vec<WorldSummary.Item>
}
```

### WorldSummary.Worn

```blood
struct WorldSummary.Worn {
    slot: i32
    id: i32
    name: str
}
```

### WorldSummary.DialogOption

```blood
struct WorldSummary.DialogOption {
    index: i32
    text: str
}
```

### WorldSummary.Dialog

```blood
struct WorldSummary.Dialog {
    text: Option<str>
    is_waiting: bool
    options: Vec<WorldSummary.DialogOption>
}
```

### WindowKind

```blood
enum WindowKind {
    Shop
    Bank
    Trade
    Ge
    Interface
}
```

### WorldSummary.Button

```blood
struct WorldSummary.Button {
    component_id: i32
    text: str
}
```

### WorldSummary.Window

The window in the way. Its options are clicked by `component_id`.

```blood
struct WorldSummary.Window {
    kind: WindowKind
    interface_id: i32
    options: Vec<WorldSummary.Button>
}
```

### WorldSummary.Npc

```blood
struct WorldSummary.Npc {
    index: i32
    id: i32
    name: str
    combat_level: i32
    x: i32
    z: i32
    distance: i32
    hp: Option<i32>
    max_hp: Option<i32>
    in_combat: bool
    reachable: Option<bool>
    options: Vec<str>
}
```

### WorldSummary.OtherPlayer

```blood
struct WorldSummary.OtherPlayer {
    index: i32
    name: str
    combat_level: i32
    x: i32
    z: i32
    distance: i32
}
```

### WorldSummary.Loc

```blood
struct WorldSummary.Loc {
    id: i32
    name: str
    x: i32
    z: i32
    distance: i32
    reachable: Option<bool>
    options: Vec<str>
}
```

### WorldSummary.Drop

```blood
struct WorldSummary.Drop {
    id: i32
    name: str
    count: i32
    x: i32
    z: i32
    distance: i32
    reachable: Option<bool>
}
```

### WorldSummary.Nearby

```blood
struct WorldSummary.Nearby {
    npcs: WorldList<WorldSummary.Npc>
    players: WorldList<WorldSummary.OtherPlayer>
    locs: WorldList<WorldSummary.Loc>
    ground_items: WorldList<WorldSummary.Drop>
}
```

### WorldSummary.Chat

```blood
struct WorldSummary.Chat {
    from: str
    text: str
    private: bool
}
```

### WorldSummary.Messages

```blood
struct WorldSummary.Messages {
    chat: Vec<WorldSummary.Chat>
    system: Vec<str>
}
```

### WorldSummary

A state cut down to what decisions need.

Every key is always there, and only `WorldDetail` limits the lists. So code written on a quiet
tile also works on a crowded one.

```blood
struct WorldSummary {
    tick: i32
    in_game: bool
    state_age_ms: Option<i64>
    player: Option<WorldSummary.Player>
    skills: Vec<WorldSummary.Skill>
    inventory: WorldSummary.Inventory
    equipment: Vec<WorldSummary.Worn>
    dialog: Option<WorldSummary.Dialog>
    modal: Option<WorldSummary.Window>
    nearby: WorldSummary.Nearby
    /// Messages after the tick asked for, oldest first.
    messages: WorldSummary.Messages
}
```

## Connecting by hand

| Call | What it does |
|---|---|
| `sdk.derive_gateway_url(server: str, override_url: str = "") -> str` | The gateway address for the `SERVER` of a `bot.env`. `override_url` is `GATEWAY_URL`, for a server whose gateway is somewhere else than its game page. |
| `sdk.redact_credentials(text: str) -> str` | Hides passwords and keys in addresses. |
| `config.gateway() -> str` |  |
| `config.status_url() -> str` | Where the gateway reports whether the bot is online. |
| `config.client_url() -> str` | The game page that logs this bot in. It holds the password, so pass it through `redact_credentials` before showing it. |
| `sdk.direct_gateway(url: str) -> Option<str>` | The public server also takes gateway connections on their own port. That avoids the detour through the game server. |

### LaunchBrowser

When `Bot.connect` opens the game in the person's web browser.

```blood
enum LaunchBrowser {
    /// If no game client is connected, or the one that is has stopped sending states.
    Auto
    /// If no game client is connected.
    IfMissing
    Never
}
```

### Config

How to reach a bot. Times are in milliseconds.

```blood
struct Config {
    username: str
    password: str = ""
    /// The gateway's `ws://` or `wss://` address. If empty, `host` and `port` make one.
    gateway_url: str = ""
    host: str = "localhost"
    port: u16 = 7780
    /// `.Control` takes the bot over from whatever controls it now. `.Observe` can only watch and chat.
    mode: ConnectionMode = .Control
    launch_browser: LaunchBrowser = .Auto
    /// The game page to open. If empty, it follows from the gateway's address.
    launch_url: str = ""
    launch_timeout: u64 = 30_000
    /// How long `connect` waits for the game itself once the gateway accepted the login. With 0 it
    /// doesn't wait.
    ready_timeout: u64 = 15_000
    /// The limit for reaching the gateway and getting its answer. The gateway itself may take 15
    /// seconds to check a password.
    connect_timeout: u64 = 30_000
    action_timeout: u64 = 60_000
    auto_reconnect: bool = true
    /// `.None` never gives up.
    reconnect_retries: Option<u32> = .None
    /// How long after the connection was lost to give up, whatever `reconnect_retries` says.
    reconnect_limit: Option<u64> = .None
    reconnect_base_delay: u64 = 1_000
    reconnect_max_delay: u64 = 30_000
    /// Whether states show what other players say. Off, it hides private messages too.
    show_chat: bool = true
}
```

## bot.env

`bots/NAME/bot.env`: a bot's login, its server and its settings, one `KEY=value` on each line.

| Call | What it does |
|---|---|
| `sdk.BotEnv.parse(text: str) -> BotEnv` | Reads `KEY=value` lines. Blank lines, comments and lines without a key are skipped. |
| `bot_env.get(key: str) -> str` | The value, or empty text if there is none. |
| `bot_env.names(key: str) -> bool` | Whether the file names the key, even without a value. |
| `sdk.BotEnv.find(name: str, repository: str = "") -> Option<BotEnv>` | Reads `bots/NAME/bot.env` in this folder or the nearest one above it that has the file. |
| `sdk.shows_chat(value: str) -> bool` | Whether other players' chat is shown. It is unless `SHOW_CHAT` says `false`. |
| `sdk.parse_launch_browser(value: str) -> Option<LaunchBrowser>` | `AUTO_LAUNCH_BROWSER`, or `.None` if it says nothing known. |
| `sdk.repository() -> Option<str>` | The repository that this folder is in: the nearest one above with the SDK's package. |

`sdk.PUBLIC_SERVER`

### BotEnv

```blood
struct BotEnv {
    values: Map<str, str> = Map.new()
}
```

## The map

| Call | What it does |
|---|---|
| `sdk.place(level: i32, x: i32, z: i32) -> i64` |  |
| `sdk.WorldMap.parse(text: str) -> WorldMap fails { BadMap }` | Reads the text of `collision-data.json`: - `tiles`: `level, x, z, flags` - `zones`: `level, x, z` of the zone's south-west corner - `doors`: `level, x, z, shape, angle, blocks sight` It holds over a million rows, so they go straight into the map. |
| `sdk.WorldMap.of_bytes(d: [u8]) -> WorldMap fails { BadMap }` |  |
| `world_map.is_known(level: i32, x: i32, z: i32) -> bool` | Whether the map knows the zone around a tile. |
| `world_map.is_walkable(level: i32, x: i32, z: i32) -> bool` | Whether one can stand on the tile. |
| `world_map.sees(level: i32, from: (i32, i32), to: (i32, i32)) -> bool` | Whether an arrow or a spell gets from one tile to another. A closed door stops it in the game, but counts as open here. |
| `world_map.can_walk_straight(level: i32, from: (i32, i32), to: (i32, i32)) -> bool` | Whether one can walk straight from one tile to another. Closed doors count as open. |
| `world_map.piece(level: i32, from: (i32, i32), to: (i32, i32)) -> routefinder.Collision` | A copy of a small part of the map, corners included, for a program that asks about the same place all the time. No walk and no sight leads out of it. |
| `world_map.can_step(level: i32, x: i32, z: i32, dx: i32, dz: i32) -> bool` | Whether one can step from the tile by `dx`, `dz`, one tile at most each way. Closed doors count as open. |
| `world_map.is_land(level: i32, x: i32, z: i32) -> bool` | Whether anything is known around the tile. If not, it is most likely sea. |
| `world_map.door_at(level: i32, x: i32, z: i32) -> Option<Door>` |  |
| `world_map.path(from: Waypoint, x: i32, z: i32, shut: [Door], max_corners: u64 = 500) -> Vec<Waypoint>` | The corners of the shortest walk, or of the walk that ends nearest if there is none. `shut` are doors to go around. |
| `world_map.doors_along(from: Waypoint, path: [Waypoint]) -> Vec<Door>` | The doors that a walk from `from` along the corners of `path` goes through, in its order. Those right beside it don't count: one that leads whoever opens it to the other side would take the character off its way, and back through a door it has just come out of. |

### WorldMap

The walls, scenery and doors of the whole game world, for finding ways across it.

Every door counts as open, because a walk opens the doors in its way.

```blood
struct WorldMap {
}
```

### Door

```blood
struct Door {
    level: i32
    x: i32
    z: i32
    shape: i32
    angle: i32
    blocks_sight: bool
}
```

### Waypoint

```blood
struct Waypoint {
    x: i32
    z: i32
    level: i32
}
```

### BadMap

The world map's file isn't what `sdk.fetch_map` writes.

```blood
struct BadMap {
    why: str
}
```

## What a bot needs from outside

### LinkEvent

What `Link.receive` returned.

```blood
enum LinkEvent {
    /// One message from the gateway.
    Text(str)
    /// The connection is gone. `why` says how it ended.
    Closed { why: str }
    /// The deadline passed first.
    Quiet
}
```

### LinkError

A connection or request failed.

```blood
struct LinkError {
    why: str
}
```

### Fetched

An answer to `Link.get`.

```blood
struct Fetched {
    status: i32
    body: str
}
```

### Link

Everything a `Bot` needs from outside: one socket to the gateway, web requests, the time and a log.

`Link.Live` is the real one. A test provides its own.

```blood
service Link default Link.Live {
    /// Connects to a `ws://` or `wss://` address. Closes the socket that was open before.
    fn open(url: str, timeout_ms: u64) fails { LinkError };
    fn is_open() -> bool;
    fn send(text: str) fails { LinkError };
    /// Waits for the next message until `deadline`, a value of `now`.
    fn receive(deadline: u64) -> LinkEvent;
    fn close();
    /// Requests an `http://` or `https://` page.
    fn get(url: str, timeout_ms: u64) -> Fetched fails { LinkError };
    /// Milliseconds since some fixed moment.
    fn now() -> u64;
    /// Milliseconds since 1970.
    fn unix_ms() -> i64;
    fn sleep(ms: u64);
    fn env(name: str) -> Option<str>;
    /// Writes a line for the person or agent watching.
    fn log(line: str);
    /// Opens an address in the person's web browser. False if no browser could be started.
    fn browse(url: str) -> bool;
    /// Lets `f` look something up on the world map, which is read the first time from the file that
    /// `RS_MAP_FILE` names or else from `sdk/collision-data.json`.
    fn with_map(f: |mut WorldMap| -> ()) fails { LinkError };
}
```

### Online

Everything a program with a bot provides: `provide { sdk.Online } { .. }`.

```blood
bundle Online = { std.sys.Host, dotenv.Files, http.DnsLookup, Atlas.Live, Link.Live }
```

## The world state

| Call | What it does |
|---|---|
| `world_state.skill(name: str) -> Option<SkillState>` | A skill by its name. "hp" and "hitpoint" mean Hitpoints. |
| `world_state.xp(name: str) -> i32` | The experience in a skill, or 0 if the state doesn't have it. |
| `spellbook.name() -> str` |  |
| `sdk.is_player_chat(kind: i32) -> bool` |  |

`sdk.PLAYER_CHAT_TYPES`, `sdk.TRADE_REQUEST_CHAT_TYPE`

### WorldState

A snapshot of everything the game client knows. The client publishes one per game tick, and
another after each action result.

Fields a client may leave out have defaults, so an older client's state still decodes.

```blood
struct WorldState {
    tick: i32 = 0
    /// Version of the nearby-player combat target fields.
    combat_target_telemetry_version: Option<i32> = .None
    /// Counts publications, so it advances even when two states share a tick.
    revision: Option<i64> = .None
    player: Option<PlayerState> = .None
    skills: Vec<SkillState> = []
    inventory: Vec<InventoryItem> = []
    equipment: Vec<InventoryItem> = []
    combat_style: Option<CombatStyleState> = .None
    nearby_npcs: Vec<NearbyNpc> = []
    nearby_players: Vec<NearbyPlayer> = []
    nearby_locs: Vec<NearbyLoc> = []
    ground_items: Vec<GroundItem> = []
    game_messages: Vec<GameMessage> = []
    recent_dialogs: Vec<DialogEntry> = []
    menu_actions: Vec<MenuAction> = []
    shop: ShopState = ShopState {}
    bank: BankState = BankState {}
    /// Absent from clients older than trade support.
    trade: Option<TradeState> = .None
    /// Set only while the Grand Exchange is open.
    ge: Option<GeState> = .None
    in_game: bool = false
    combat_events: Vec<CombatEvent> = []
    dialog: DialogState = DialogState {}
    interface: InterfaceState = InterfaceState {}
    modal_open: bool = false
    modal_interface: i32 = -1
    prayers: PrayerState = PrayerState {}
    is_skulled: Option<bool> = .None
    auto_retaliate_enabled: Option<bool> = .None
    /// Special attack energy in percent.
    special_energy: Option<i32> = .None
    /// The special attack is switched on for the next hit.
    special_active: Option<bool> = .None
    op_feedback: Option<OpFeedbackState> = .None
    /// Absent from clients that don't publish it.
    barrows: Option<BarrowsVars> = .None
    /// The tile under the yellow arrow that the game shows at times, such as over a pillar of the Agility Arena.
    arrow: Option<ArrowTile> = .None
    /// The tick on which the lite client already attacked the King Black Dragon by itself.
    fast_kbd_attack_tick: Option<i32> = .None
    fast_kbd_prayer_on: Option<PrayerPackets> = .None
    fast_kbd_prayer_off: Option<PrayerPackets> = .None
}
```

### PrayerPackets

```blood
struct PrayerPackets {
    tick: i32 = 0
    prayer_indices: Vec<i32> = []
}
```

### BarrowsVars

The two variables the server keeps a player's Barrows run in, as they are. Their bits are in the content script of the minigame.

```blood
struct BarrowsVars {
    /// Tunnel, ladder, locked doors and the answer to the puzzle.
    tunnels: i32 = 0
    /// Brothers and levels killed, and how many chests were opened.
    kills: i32 = 0
}
```

### ArrowTile

A tile that the game points at.

```blood
struct ArrowTile {
    x: i32
    z: i32
}
```

### TargetType

What an index refers to. NPC and player indexes are separate, so read both together.

```blood
enum TargetType {
    None
    Npc
    Player
}
```

### Spellbook

Only the spells of one book can be cast at a time.

```blood
enum Spellbook {
    Standard
    /// Ancient Magicks, which an altar in the pyramid switches on after Desert Treasure.
    Ancient
}
```

### PlayerCombatState

```blood
struct PlayerCombatState {
    in_combat: bool = false
    /// The NPC or player being fought, or -1.
    target_index: i32 = -1
    target_type: TargetType = .None
    /// When the player last took damage, or -1.
    last_damage_tick: i32 = -1
}
```

### PlayerState

```blood
struct PlayerState {
    name: str = ""
    combat_level: i32 = 0
    hp: i32 = 0
    max_hp: i32 = 0
    /// Position inside the loaded scene, 128 units to a tile. Use `world_x` and `world_z`.
    x: i32 = 0
    z: i32 = 0
    /// The tile on which the player is drawn. It trails a moving player by up to a tick.
    world_x: i32 = 0
    world_z: i32 = 0
    /// The tile the player really stands on, as `tile_x` of an NPC. Absent from older clients.
    tile_x: Option<i32> = .None
    tile_z: Option<i32> = .None
    /// The floor: 0 is the ground.
    level: i32 = 0
    run_energy: i32 = 0
    run_weight: i32 = 0
    /// The current animation, or -1.
    anim_id: i32 = -1
    spotanim_id: i32 = -1
    /// The spells the player has now. Absent until the magic tab is there, and from older clients.
    spellbook: Option<Spellbook> = .None
    combat: PlayerCombatState = PlayerCombatState {}
    /// Hitpoints are zero.
    is_dead: bool = false
    /// Changes after each death and respawn. Zero from clients that don't report it.
    life_id: i32 = 0
    respawn_count: i32 = 0
    last_death_tick: Option<i32> = .None
}
```

### SkillState

```blood
struct SkillState {
    name: str = ""
    /// The current level, with boosts and drains.
    level: i32 = 0
    base_level: i32 = 0
    experience: i32 = 0
}
```

### MenuOption

Something a target offers in its menu. `op_index` (1 to 5) is what the `send_*` calls take.

```blood
struct MenuOption {
    text: str = ""
    op_index: i32 = 0
}
```

### InventoryItem

```blood
struct InventoryItem {
    slot: i32 = 0
    id: i32 = 0
    name: str = ""
    count: i32 = 0
    options_with_index: Vec<MenuOption> = []
}
```

### NearbyNpc

```blood
struct NearbyNpc {
    /// Always `.Npc`.
    kind: TargetType = .Npc
    /// The NPC's type. Actions take `index`.
    id: i32 = 0
    index: i32 = 0
    name: str = ""
    combat_level: i32 = 0
    /// Where the NPC is drawn. It trails a moving NPC by one to three tiles.
    x: i32 = 0
    z: i32 = 0
    /// The south-west tile the NPC really stands on. Its drops appear here.
    tile_x: Option<i32> = .None
    tile_z: Option<i32> = .None
    /// Tiles along each side.
    size: Option<i32> = .None
    distance: i32 = 0
    /// Unknown until the NPC takes damage.
    hp: Option<i32> = .None
    max_hp: Option<i32> = .None
    health_percent: Option<i32> = .None
    target_index: i32 = -1
    in_combat: bool = false
    last_combat_tick: Option<i32> = .None
    anim_id: i32 = -1
    spotanim_id: i32 = -1
    options_with_index: Vec<MenuOption> = []
    options: Vec<str> = []
    /// Whether the client can find a path to it. An interaction with a target that is
    /// `.Some(false)` fails with `cant_reach` before anything is sent. `.None` means unknown.
    reachable: Option<bool> = .None
}
```

### NearbyPlayer

```blood
struct NearbyPlayer {
    /// Always `.Player`.
    kind: TargetType = .Player
    index: i32 = 0
    name: str = ""
    combat_level: i32 = 0
    x: i32 = 0
    z: i32 = 0
    distance: i32 = 0
    combat_target_type: Option<TargetType> = .None
    combat_target_index: Option<i32> = .None
    in_combat: Option<bool> = .None
    anim_id: Option<i32> = .None
    spotanim_id: Option<i32> = .None
    weapon_id: Option<i32> = .None
    weapon_name: Option<str> = .None
    headicons: Option<i32> = .None
    hp: Option<i32> = .None
    max_hp: Option<i32> = .None
    /// See `NearbyNpc.reachable`.
    reachable: Option<bool> = .None
}
```

### GroundItem

```blood
struct GroundItem {
    id: i32 = 0
    name: str = ""
    count: i32 = 0
    x: i32 = 0
    z: i32 = 0
    distance: i32 = 0
    /// Whether you can stand on the item's tile. See `NearbyNpc.reachable`.
    reachable: Option<bool> = .None
}
```

### NearbyLoc

A piece of scenery: a tree, a door, a furnace.

```blood
struct NearbyLoc {
    id: i32 = 0
    name: str = ""
    x: i32 = 0
    z: i32 = 0
    /// The floor it was seen on. After climbing, scan again instead of using an old one.
    level: i32 = 0
    distance: i32 = 0
    options_with_index: Vec<MenuOption> = []
    options: Vec<str> = []
    /// See `NearbyNpc.reachable`. A door you can open from your side is reachable.
    reachable: Option<bool> = .None
}
```

### GameMessage

```blood
struct GameMessage {
    /// 0 is the game, 1 and 2 public chat, 3 and 7 a private message received, 4 a trade request,
    /// 6 a private message sent.
    kind: i32 = 0
    text: str = ""
    /// Empty for the game's own messages.
    sender: str = ""
    tick: i32 = 0
    /// The state revision that first showed this message.
    observation_id: Option<i64> = .None
    /// This player sent it.
    from_self: bool = false
}
```

### DialogEntry

A dialog that was shown earlier.

```blood
struct DialogEntry {
    text: Vec<str> = []
    tick: i32 = 0
    interface_id: i32 = 0
    observation_id: Option<i64> = .None
}
```

### DialogOption

```blood
struct DialogOption {
    /// Counts from 1. `send_click_dialog` takes it.
    index: i32 = 0
    text: str = ""
    component_id: Option<i32> = .None
    button_type: Option<i32> = .None
}
```

### DialogComponent

```blood
struct DialogComponent {
    id: i32 = 0
    kind: i32 = 0
    button_type: i32 = 0
    option: str = ""
    text: str = ""
    scripts: Option<str> = .None
    script_operand: Option<str> = .None
    client_code: Option<i32> = .None
}
```

### DialogState

```blood
struct DialogState {
    is_open: bool = false
    options: Vec<DialogOption> = []
    is_waiting: bool = false
    /// Identifies this page of the dialog, so a click can't land on the next one.
    page_id: Option<str> = .None
    text: Option<str> = .None
    /// Every part of the dialog, clickable or not.
    all_components: Vec<DialogComponent> = []
    /// What the server wrote on dialog pages in this tick, line by line. After a click that turns several `pages` it
    /// has those that were never open for long enough to be seen.
    passed: Vec<str> = []
}
```

### InterfaceOption

```blood
struct InterfaceOption {
    /// A label that counts from 1, for people. Click by `component_id`.
    index: i32 = 0
    text: str = ""
    component_id: i32 = 0
    /// The model that the button shows, if it shows one.
    model_id: Option<i32> = .None
}
```

### InterfaceModel

A part of an interface that shows a model, as the pieces of a puzzle do.

```blood
struct InterfaceModel {
    component_id: i32 = 0
    model_id: i32 = 0
}
```

### InterfaceItem

Something in a slot of an open interface, as the pieces of a sliding puzzle or a reward are.

```blood
struct InterfaceItem {
    /// `UseInventoryItem` takes it with the slot, as `interface_id`.
    component_id: i32 = 0
    slot: i32 = 0
    id: i32 = 0
    count: i32 = 0
}
```

### InterfaceState

```blood
struct InterfaceState {
    is_open: bool = false
    interface_id: i32 = -1
    options: Vec<InterfaceOption> = []
    /// Every model it shows, clickable or not.
    models: Vec<InterfaceModel> = []
    /// Every item it shows. Those of a bank or a shop are in `bank` and `shop` instead.
    items: Vec<InterfaceItem> = []
    /// Every part of the interface as a line of text.
    debug_info: Vec<str> = []
}
```

### MenuAction

An entry of the client's right-click menu.

```blood
struct MenuAction {
    option: str = ""
    action_code: i32 = 0
    param_a: i32 = 0
    param_b: i32 = 0
    param_c: i32 = 0
}
```

### ShopItem

```blood
struct ShopItem {
    slot: i32 = 0
    id: i32 = 0
    name: str = ""
    count: i32 = 0
    base_cost: i32 = 0
    /// What the shop charges you.
    buy_price: i32 = 0
    /// What the shop pays you.
    sell_price: i32 = 0
}
```

### ShopConfig

```blood
struct ShopConfig {
    buy_multiplier: i32 = 0
    sell_multiplier: i32 = 0
    haggle: i32 = 0
}
```

### ShopState

```blood
struct ShopState {
    is_open: bool = false
    title: str = ""
    shop_items: Vec<ShopItem> = []
    player_items: Vec<ShopItem> = []
    shop_config: Option<ShopConfig> = .None
}
```

### BankItem

```blood
struct BankItem {
    slot: i32 = 0
    id: i32 = 0
    name: str = ""
    count: i32 = 0
}
```

### BankState

```blood
struct BankState {
    is_open: bool = false
    items: Vec<BankItem> = []
    /// Withdrawals arrive as banknotes. Means nothing while the bank is closed.
    note_mode: bool = false
    /// A stack that is dragged goes in between the others, instead of changing places with one.
    insert_mode: Option<bool> = .None
}
```

### TradeItem

```blood
struct TradeItem {
    slot: i32 = 0
    id: i32 = 0
    name: str = ""
    count: i32 = 0
}
```

### TradeScreen

```blood
enum TradeScreen {
    /// The first screen, where offers can change.
    Offer
    /// The last screen, which shows the final offers.
    Confirm
}
```

### TradeState

A trade with another player.

The second accept moves the trade on, so at most one of `my_accepted` and `partner_accepted` is
ever set. The server clears both whenever an offer changes.

```blood
struct TradeState {
    is_open: bool = false
    screen: Option<TradeScreen> = .None
    partner: Option<str> = .None
    my_offer: Vec<TradeItem> = []
    their_offer: Vec<TradeItem> = []
    my_accepted: bool = false
    partner_accepted: bool = false
}
```

### CombatStyleOption

```blood
struct CombatStyleOption {
    /// What `send_set_combat_style` takes.
    index: i32 = 0
    /// The button's label, or "Style N" if the combat tab is unknown.
    name: str = ""
    /// "Accurate", "Aggressive", "Controlled", "Defensive", "Rapid", "Longrange" or "Unknown".
    kind: str = ""
    /// The skills it trains besides Hitpoints. Empty if the combat tab is unknown.
    trains_skills: Vec<str> = []
    /// "Stab", "Slash", "Crush", "Ranged" or "Unknown".
    damage_type: str = ""
}
```

### CombatStyleState

```blood
struct CombatStyleState {
    current_style: i32 = 0
    weapon_name: str = ""
    styles: Vec<CombatStyleOption> = []
    tab_interface_id: i32 = -1
    /// False when the client doesn't recognise the combat tab.
    known: bool = false
}
```

### CombatEventKind

```blood
enum CombatEventKind {
    DamageTaken
    DamageDealt
    Kill
}
```

### CombatParty

```blood
enum CombatParty {
    Player
    Npc
    OtherPlayer
}
```

### CombatEvent

```blood
struct CombatEvent {
    tick: i32 = 0
    kind: CombatEventKind
    damage: i32 = 0
    source_type: CombatParty
    /// -1 if unknown or this player.
    source_index: i32 = -1
    target_type: CombatParty
    target_index: i32 = -1
    observation_id: Option<i64> = .None
}
```

### PrayerState

```blood
struct PrayerState {
    /// One flag per `Prayer`, in its order.
    active_prayers: Vec<bool> = []
    prayer_points: i32 = 0
    prayer_level: i32 = 0
}
```

### OpFeedbackState

Signs that the server dropped an action, which it does without a message.

The server also clears the map flag when a walk ends, so this is a strong hint and not proof.
Compare `op_rejected_count` before and after sending.

```blood
struct OpFeedbackState {
    map_flag_unset_count: i32 = 0
    last_map_flag_unset_tick: i32 = -1
    /// Map flags cleared while the player stood still. Counts packets, not interactions.
    op_rejected_count: i32 = 0
    last_op_rejected_tick: i32 = -1
}
```

## Grand Exchange state

### GeSide

```blood
enum GeSide {
    Buy
    Sell
}
```

### GeOfferState

```blood
enum GeOfferState {
    Open
    Completed
    Cancelled
}
```

### GeOffer

```blood
struct GeOffer {
    id: i64 = 0
    slot: i32 = 0
    item: i32 = 0
    side: GeSide = .Buy
    quantity: i64 = 0
    price: i64 = 0
    remaining: i64 = 0
    filled: i64 = 0
    state: GeOfferState = .Open
    /// Items and coins waiting to be collected, not yet in the backpack.
    items: i64 = 0
    coins: i64 = 0
    gross: i64 = 0
    tax: i64 = 0
    name: str = ""
}
```

### GeScreen

```blood
enum GeScreen {
    Home
    Catalog
    Draft
    Offer
}
```

### GeDraft

The offer being filled in.

```blood
struct GeDraft {
    item: i32 = 0
    name: str = ""
    side: GeSide = .Buy
    quantity: i64 = 0
    price: i64 = 0
    slot: Option<i32> = .None
}
```

### GeSearchResult

```blood
struct GeSearchResult {
    item: i32 = 0
    name: str = ""
    component_id: i32 = 0
}
```

### GeSearch

```blood
struct GeSearch {
    query: str = ""
    side: GeSide = .Buy
    page: i32 = 0
    total: i32 = 0
    results: Vec<GeSearchResult> = []
}
```

### GeInput

```blood
enum GeInput {
    Item
    Quantity
    Price
}
```

### GeReceiptKind

```blood
enum GeReceiptKind {
    Place
    Cancel
    Collect
}
```

### GeReceipt

What the server did for the last command.

```blood
struct GeReceipt {
    token: i64 = 0
    kind: GeReceiptKind = .Place
    offer_id: Option<i64> = .None
    items: Option<i64> = .None
    coins: Option<i64> = .None
}
```

### GeState

Your offers and the Grand Exchange screen. The server sends it only while the exchange is open.

```blood
struct GeState {
    is_open: bool = true
    session: i64 = 0
    revision: i64 = 0
    /// Advances when the server handles one of your commands, never when an offer fills.
    action_revision: i64 = 0
    screen: GeScreen = .Home
    offers: Vec<GeOffer> = []
    selected_offer: Option<i64> = .None
    draft: Option<GeDraft> = .None
    search: Option<GeSearch> = .None
    input: Option<GeInput> = .None
    /// The current screen's buttons by name.
    controls: Map<str, i32> = Map.new()
    notice: str = ""
    error: Option<str> = .None
    receipt: Option<GeReceipt> = .None
}
```

## Actions and their results

### Action

Something the game client can do. `reason` is a note for its logs.

```blood
enum Action {
    None { reason: str = "SDK" }
    Wait {
        reason: str = "SDK"
        ticks: Option<i32> = .None
    }
    TalkToNpc { npc_index: i32, reason: str = "SDK" }
    InteractNpc { npc_index: i32, option_index: i32, reason: str = "SDK" }
    InteractPlayer {
        player_index: i32
        option_index: i32
        approach: Option<bool> = .None
        reason: str = "SDK"
    }
    ClickDialogOption {
        option_index: i32
        reason: str = "SDK"
        guard: Option<DialogGuard> = .None
        /// Also goes through the pages after this one, so many in all. The server takes 5 a tick and stops at the
        /// next question by itself. What they say comes in `DialogState.passed`. A client that can't do it turns one.
        pages: Option<i32> = .None
    }
    /// Presses a plain button or a spell.
    ClickComponent { component_id: i32, reason: str = "SDK" }
    /// Picks an option on an item slot of an interface, such as "Make 5" at an anvil.
    ClickComponentWithOption {
        component_id: i32
        option_index: i32
        slot: Option<i32> = .None
        reason: str = "SDK"
    }
    AcceptCharacterDesign { reason: str = "SDK" }
    RandomizeCharacterDesign { reason: str = "SDK" }
    WalkTo {
        x: i32
        z: i32
        running: Option<bool> = .None
        reason: str = "SDK"
    }
    UseInventoryItem {
        slot: i32
        option_index: i32
        interface_id: Option<i32> = .None
        reason: str = "SDK"
    }
    UseEquipmentItem { slot: i32, option_index: i32, reason: str = "SDK" }
    DropItem { slot: i32, reason: str = "SDK" }
    PickupItem { x: i32, z: i32, item_id: i32, reason: str = "SDK" }
    InteractGroundItem { x: i32, z: i32, item_id: i32, option_index: i32, reason: str = "SDK" }
    InteractLoc { x: i32, z: i32, loc_id: i32, option_index: i32, reason: str = "SDK" }
    ShopBuy { slot: i32, amount: i32, reason: str = "SDK" }
    ShopSell { slot: i32, amount: i32, reason: str = "SDK" }
    CloseShop { reason: str = "SDK" }
    CloseModal { reason: str = "SDK" }
    SetCombatStyle { style: i32, reason: str = "SDK" }
    SetSpecialAttack { on: bool, reason: str = "SDK" }
    UseItemOnItem { source_slot: i32, target_slot: i32, reason: str = "SDK" }
    UseItemOnLoc { item_slot: i32, x: i32, z: i32, loc_id: i32, reason: str = "SDK" }
    UseItemOnNpc { item_slot: i32, npc_index: i32, reason: str = "SDK" }
    UseItemOnGroundItem { item_slot: i32, x: i32, z: i32, item_id: i32, reason: str = "SDK" }
    Say { message: str, reason: str = "SDK" }
    PrivateMessage { target_name: str, message: str, reason: str = "SDK" }
    SpellOnNpc { npc_index: i32, spell_component: i32, reason: str = "SDK" }
    SpellOnPlayer { player_index: i32, spell_component: i32, reason: str = "SDK" }
    SpellOnItem { slot: i32, spell_component: i32, reason: str = "SDK" }
    SpellOnGroundItem { x: i32, z: i32, item_id: i32, spell_component: i32, reason: str = "SDK" }
    SpellOnLoc { x: i32, z: i32, loc_id: i32, spell_component: i32, reason: str = "SDK" }
    SetTab { tab_index: i32, reason: str = "SDK" }
    BankDeposit { slot: i32, amount: i32, reason: str = "SDK" }
    BankWithdraw { slot: i32, amount: i32, reason: str = "SDK" }
    /// Drags a stack in the open bank to another slot.
    BankMove { slot: i32, to_slot: i32, reason: str = "SDK" }
    SearchGe { query: str, reason: str = "SDK" }
    SubmitCountDialog { value: i32, reason: str = "SDK" }
    ScanNearbyLocs {
        radius: Option<i32> = .None
        reason: str = "SDK"
    }
    ScanGroundItems {
        radius: Option<i32> = .None
        reason: str = "SDK"
    }
    TogglePrayer { prayer_index: i32, reason: str = "SDK" }
}
```

### DialogGuard

The page and button a dialog click was meant for. The client refuses the click if either changed.

```blood
struct DialogGuard {
    page_id: str
    component_id: i32
}
```

### Phase

How far an action got.

```blood
enum Phase {
    Validation
    Routing
    Dispatch
    Observation
    Completion
}
```

### ActionResult

The answer to an action. For the `send_*` calls, `success` means that the client sent it. It
doesn't mean that the game server applied it.

```blood
struct ActionResult {
    success: bool
    message: str = ""
    /// Extra values, such as what a scan found.
    data: Option<std.json.Value> = .None
    phase: Option<Phase> = .None
    /// Why it failed, in one word: `cant_reach`, `no_match`, `timeout`.
    reason: Option<str> = .None
}
```

## Prayers

| Call | What it does |
|---|---|
| `prayer.name() -> str` | The name with underscores, such as `thick_skin`. |
| `sdk.Prayer.from_name(name: str) -> Option<Prayer>` | The prayer called `name`, with spaces or underscores. |
| `prayer.index() -> i32` | Its place in `PrayerState.active_prayers`, from 0. |
| `prayer.level() -> i32` | The Prayer level it needs. |

`sdk.PRAYERS`

### Prayer

The prayers, in the order of `PrayerState.active_prayers`.

```blood
enum Prayer {
    ThickSkin
    BurstOfStrength
    ClarityOfThought
    RockSkin
    SuperhumanStrength
    ImprovedReflexes
    RapidRestore
    RapidHeal
    ProtectItems
    SteelSkin
    UltimateStrength
    IncredibleReflexes
    ProtectFromMagic
    ProtectFromMissiles
    ProtectFromMelee
}
```

## Chat history

| Call | What it does |
|---|---|
| `sdk.ChatHistory.new(limit: u64 = sdk.CHAT_HISTORY_LIMIT) -> ChatHistory` | A history that keeps the last `limit` messages. |
| `chat_history.seen() -> u64` | How many messages were ever recorded, including those no longer kept. `since` takes it. |
| `chat_history.record(snapshot: Vec<GameMessage>) -> Vec<GameMessage>` | Merges the messages of one state, oldest first, and returns the new ones. |
| `chat_history.all() -> Vec<GameMessage>` | Every message kept, oldest first. |
| `chat_history.since(cursor: u64) -> Vec<GameMessage>` | The messages recorded after `cursor`, which came from `seen`. Those no longer kept are missing. |

`sdk.CHAT_HISTORY_LIMIT`

### ChatHistory

The chat seen so far.

Each state holds only the last 50 messages, which a busy scene replaces in under a minute. This
merges the states into one list without duplicates.

```blood
struct ChatHistory {
}
```

## Long messages

Splitting chat so that the client never cuts a message short.

| Call | What it does |
|---|---|
| `sdk.chunk_message(text: str, max_length: u64) -> Vec<str>` | Splits `text` between words into messages that each fit in one chat packet of at most `max_length` characters. A word too long for one message is cut. Nothing is dropped. |

## Messages of the gateway

The messages between game clients, the gateway and SDK programs: one JSON object per WebSocket
text frame, told apart by `type`.

`state`, `action` and `result` hold JSON text, empty when absent. The gateway passes them on
unread, so fields it doesn't know survive.

| Call | What it does |
|---|---|
| `sdk.has_json(raw: str) -> bool` | Whether a raw field holds a value: it isn't absent and isn't `null`. |

### ConnectionMode

```blood
enum ConnectionMode {
    /// Can send any action. Connecting disconnects the bot's previous controller.
    Control
    /// Can read everything and send chat. It never disconnects anyone.
    Observe
}
```

### BotClientMessage

From a game client to the gateway: `connected`, `state`, `actionResult`, `setGoal` or
`screenshot_response`.

```blood
struct BotClientMessage {
    kind: str
    state: str = ""
    result: str = ""
    /// The action a result answers.
    action_id: Option<str> = .None
    goal: Option<str> = .None
    client_id: Option<str> = .None
    username: Option<str> = .None
    password: Option<str> = .None
    data_url: Option<str> = .None
    screenshot_id: Option<str> = .None
    /// The server's chat limit, which the gateway passes on to SDK programs.
    max_message_length: Option<i32> = .None
}
```

### SyncToBotMessage

From the gateway to a game client: `action`, `thinking`, `error`, `status`,
`screenshot_request` or `save_and_disconnect`.

```blood
struct SyncToBotMessage {
    kind: str
    action: str = ""
    action_id: Option<str> = .None
    /// How long the sender waits, so the client can drop the action if it's still queued then.
    action_timeout_ms: Option<i64> = .None
    thinking: Option<str> = .None
    error: Option<str> = .None
    status: Option<str> = .None
    screenshot_id: Option<str> = .None
    /// Why the session is being replaced.
    reason: Option<str> = .None
}
```

### SdkMessage

From an SDK program to the gateway: `sdk_connect`, `sdk_action` or `sdk_screenshot_request`.

```blood
struct SdkMessage {
    kind: str
    username: str = ""
    password: Option<str> = .None
    client_id: Option<str> = .None
    mode: Option<ConnectionMode> = .None
    action_id: Option<str> = .None
    action: str = ""
    action_timeout_ms: Option<i64> = .None
    screenshot_id: Option<str> = .None
}
```

### SyncToSdkMessage

From the gateway to an SDK program: `sdk_connected`, `sdk_state`, `sdk_action_result`,
`sdk_error`, `sdk_screenshot_response` or `sdk_info`.

```blood
struct SyncToSdkMessage {
    kind: str
    success: Option<bool> = .None
    state: str = ""
    /// When the gateway received the state, in Unix milliseconds.
    state_received_at: Option<i64> = .None
    action_id: Option<str> = .None
    result: str = ""
    error: Option<str> = .None
    screenshot_id: Option<str> = .None
    /// The picture, as a `data:image/png;base64,` URL.
    data_url: Option<str> = .None
    mode: Option<ConnectionMode> = .None
    other_controllers: Option<i32> = .None
    message: Option<str> = .None
    max_message_length: Option<i32> = .None
}
```

### SessionStatus

```blood
enum SessionStatus {
    /// The client is sending states.
    Active
    /// A client is connected but its last state is old.
    Stale
    /// No client is connected.
    Dead
}
```

### BotStatus.Player

```blood
struct BotStatus.Player {
    name: str = ""
    world_x: i32 = 0
    world_z: i32 = 0
}
```

### BotStatus

What the gateway's `/status/{username}` answers.

```blood
struct BotStatus {
    status: SessionStatus = .Dead
    in_game: bool = false
    /// Milliseconds since the last state, if there was one.
    state_age: Option<i64> = .None
    /// The game server's chat limit, once a client has reported it.
    max_message_length: Option<i32> = .None
    /// SDK programs that control the bot, and those that only watch it.
    controllers: Vec<str> = []
    observers: Vec<str> = []
    player: Option<BotStatus.Player> = .None
}
```

## atlas

`sdk.MAP_FILE`
