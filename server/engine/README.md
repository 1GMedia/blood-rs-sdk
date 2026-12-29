<div align="center">
    <h1>Lost City - November 23, 2004</h1>
</div>

> [!NOTE]
> Learn about our history and ethos on our forum: https://lostcity.rs/t/faq-what-is-lost-city/16

Reverse-engineered engine code designed to accurately simulate the cycle behaviors of early RS2. Contains the necessary data tools and compatible network protocol.

Game data is in [`server/content`](../content), from the [Content](https://github.com/LostCityRS/Content) repository.

The upstream project organizes historical versions into branches. This engine and its content belong to revision 289.

## Getting Started

> [!IMPORTANT]
> If you run into issues, please see our [common issues](#common-issues).

`blood run launcher.main` will simplify setup for most users. It asks for the settings, starts the server and builds the clients.

### Manual Setup

Install [Blood](https://github.com/anomalyco/blood) 0.0.26. This repository has the engine and the content that belong together, in `server/engine` and `server/content`:

```sh
git clone https://git.cafe/rs-sdk/blood-rs-sdk
cd blood-rs-sdk
blood pkg fetch  # once
cd server/engine
blood run app.game.main
```

The first start packs the content. The game is then at [http://localhost:8888/rs2.cgi](http://localhost:8888/rs2.cgi), once the [web client](../webclient/README.md) is built.

Run `blood run setup.main` and open [http://localhost:8898/setup](http://localhost:8898/setup) to configure world settings.
This page reads and writes `data/config/world.json`.

### Client

[Client-Java](https://github.com/LostCityRS/Client-Java) is available for all versions. This is a research project to decompile and understand the original code. It has minor fixes for OS and Java compatibility.

[Client-TS](https://github.com/LostCityRS/Client-TS) may be available depending on the version. This is a human-driven port of the original code to modern browsers. The web client in [`server/webclient`](../webclient) follows it.

You can use the original obfuscated compiled applet from this time period with these arguments: `java -cp runescape.jar client 10 0 highmem members 32`  
Be aware it may have compatibility issues (that are addressed in the Client-Java repository).

## Dependencies

- [Blood 0.0.26](https://github.com/anomalyco/blood)

> [!TIP]
> If you're using VS Code (recommended), [we have an extension to install on the marketplace.](https://marketplace.visualstudio.com/items?itemName=2004scape.runescriptlanguage)

## Workflow

Content developers should run `blood run app.game.main`. The server will watch for changes to scripts and configs, then automatically repack everything.

Engine developers should run `blood run launcher.main` and choose "Start Server (engine dev)" under "Advanced Options". This does the same, but also completely restarts the server when engine code has changed.

## License
This project is licensed under the [MIT License](https://opensource.org/licenses/MIT). See the [LICENSE](LICENSE) file for details.
