# Crew

Many bots with different programs in one process, each with its own game client. They share the game's
files and the world map, so another bot costs little:

| Bots at work in one process | Memory | One processor core |
| --- | --- | --- |
| 8 that chop trees | 68 MB | 12% |
| 8 on a quest, with walks across the map | 110 MB, 130 MB at most | 12% |
| 30 that chop trees | 92 MB | 47% |

A client and a script in processes of their own take about 55 MB and up to 95 MB for each bot.

```bash
blood build bots.crew.main -o crew
./crew list.txt
```

`list.txt` has one line for each bot: a program, the bot and words for the program. Empty lines and lines
with `#` don't count.

```
chop anna --minutes=60
chop bert
```

| Option | |
| --- | --- |
| `--inbox=folder` | Takes more rounds without a restart, see below. |
| `--logs=folder` | Where each bot's log goes. By default it is `bots/<bot>/crew.log`. |
| `--no-clients` | The bots' clients run elsewhere already. |
| `--gap=1500` | Milliseconds between the first logins. |

Each bot has its login, server and gateway from `bots/<bot>/bot.env`. The variables `BOT_<NAME>_USERNAME` and
`BOT_<NAME>_PASSWORD` can stand in for the login, with the name in capitals, letters and digits only. The
file has to name the `SERVER`.

- A bot whose program fails ends alone. The process ends once all are over, with 1 if any went badly.
- A client that loses the game logs in again, and its program goes on. Give a program that must not wait
  its own rule in `sdk.RunOptions`.
- `Ctrl-C` or `SIGTERM` ends everybody, and the server saves the characters.
- Once a minute a line tells how many are at work, the memory, the processor time and how late the clients
  are. If more than 1% are late by 50 ms or more, the process has too much to do and clicks come late.
- Never give a crew a bot that has a client or a script somewhere else.

## Your own programs

Blood compiles programs, so a crew knows only those that it was built with. Add yours to `Programs` and
`play` in `bots/crew.blood`. A program is a function that takes a `mut sdk.Bot`, so the same one can also
have a `main` of its own.

## Inbox

With `--inbox=folder` the crew stays and looks into the folder every two seconds. The list may then be `-`,
for nobody yet.

- `<anything>.go`, with lines like those of the list, starts these bots. One that is still at work starts when
  its round is over. Write the file under another name and rename it, or half of it may be read.
- A file that makes no sense becomes `<anything>.go.bad`, and nobody in it starts.
- `<bot>.done` appears when a bot is out of the game, client and all, with its program's exit code. Then
  the bot may be used elsewhere.
- `end` ends the crew after the running rounds.
