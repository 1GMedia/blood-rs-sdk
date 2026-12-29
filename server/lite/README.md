# Lite client

A headless RS289 client: the same protocol and the same game state as the browser client, without a
browser and without drawing, so many bots fit on one machine.

## Programs

```bash
blood build lite.runner.main -o lite-runner     # one bot that takes its orders from the gateway
blood build lite.swarm.main -o lite-swarm       # a fleet that pickpockets beside Lumbridge castle
blood build lite.loadtest.main -o lite-loadtest # fills a server with idle players
blood build lite.bench.main -o lite-bench       # what a bot costs in memory and processor time
```

`./lite-runner NAME`, started anywhere in the repository, reads `bots/NAME/bot.env`. It stops with 0
when told to, with 3 when the server runs another revision, and with 1 when the game ended by itself.

```bash
./lite-swarm <bot> [<bot>...] [--collector=<bot>] [--minutes=N] [--debug=<bot>]
./lite-loadtest [--n=100] [--host=localhost:8888] [--prefix=load] [--minutes=10] [--batch=10]
./lite-bench [number of bots, 8 by default]    # plays as litetest1, litetest2, ...
```

They are in `server/lite/programs`. For many bots with different scripts in one process, see
[server/crew](../crew/README.md).

## Use from Blood

`lite.start_session` logs in; `Session.step` moves the game on by whatever has arrived and says when a
tick, or the game, is over. `Client.execute` carries out an `sdk.Action`, and `Client.collect` returns the
`sdk.WorldState`. These need no services: the client is plain data that is given bytes and hands bytes
out, so it also compiles to WebAssembly. Sockets, clocks and files are in `session`, `link` and `assets`.

## Layout

| File | Holds |
| --- | --- |
| `session`, `login`, `login_backoff`, `link` | logging in, staying in, and how a session ends |
| `assets`, `loc_index` | the game's files, and every loc and tile height in the world |
| `stream`, `client_prot`, `server_prot`, `incoming`, `info`, `zone` | packets in and out |
| `client`, `entity`, `scene`, `ui`, `chat` | what is known of the world |
| `actions`, `say`, `market`, `fast_kbd` | what a bot can do |
| `avatar`, `view` | what `server/bridge` needs to play the client |
| `bot_env`, `messenger` | the gateway |
| `fleet`, `turns` | many clients in one process, and their turns to log in |

`server/bridge` holds what this client shares with the browser client: the state a bot is told, how its
actions are carried out and queued, what it can reach, and the talk with the gateway.

## Worth knowing

- A packet that has been written must be sent. Its opcode has already used up a key, so dropping it
  loses the cipher's place.
- A sent action is not an accepted one. The engine answers what it refuses with `UNSET_MAP_FLAG` alone,
  and an open window makes it accept an action and never run it. Wait for an effect.
  `state.opFeedback` counts the refusals.
- A packet the client can't use is dropped, because its length is known. Twenty in 500 cycles end the
  session, so that whoever runs it can start afresh.
- A session that has heard nothing for a minute ends as `idle`. The engine writes to every player on
  every tick, so the socket is dead.
- Doors change `Scene` at once, and its collision map is built again at the next walk. Change the scene
  only, never the map made from it.
- The game's files are shared by all clients of a server. What a server changes in an interface belongs
  to one client, in `Ui`.
