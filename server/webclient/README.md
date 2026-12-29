<div align="center">
    <h1>Lost City - November 23, 2004</h1>
</div>

> [!NOTE]
> Learn about our history and ethos on our forum: https://lostcity.rs/t/faq-what-is-lost-city/16

The game client, compiled to WebAssembly. It needs [Blood](https://github.com/anomalyco/blood) 0.0.26.

## Building

```sh
blood run client.build.main         # optimised
blood run client.build.main -- dev  # quicker to build, slower to run
```

Run it in this folder. It writes `out/standard`, the plain client, `out/bot`, the client that the SDK can play, and
`out/viewer`, a page with every object in the game. The game server serves the first two from here, so nothing has to be copied. Reload the
page after a build.

These settings come from the environment or from `.env` in this folder:

| Setting | Meaning |
|---|---|
| `BUILD_MODE` | `standard`, `bot` or `both` (default) |
| `LOGIN_RSAE`, `LOGIN_RSAN` | The server's public login key, in decimal. `blood run packer.admin.main -- new-keys` in `server/engine` makes a new pair and writes them here |
| `SECURE_ORIGIN` | The only host name the client may run on |

## Layout

| Folder | Holds |
|---|---|
| `src` | The client. It builds natively too, so `blood test server/webclient` needs no browser |
| `web` | What the page calls |
| `build` | The build program |

The browser side - canvas, input, sockets, storage and sound - is in `server/webhost`. Its `host.js` is JavaScript,
because a browser starts WebAssembly only from there. The tools and the login form around the game are in
`src/client/tools.blood` and `src/bot/form.blood`; the pages themselves are in `server/engine/view`.

## License

This project is licensed under the [MIT License](https://opensource.org/licenses/MIT). See the [LICENSE](LICENSE) file for details.
