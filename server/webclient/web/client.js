// The `Client` class of the game pages: it starts the WebAssembly module and passes calls on to it.
import settings from './settings.js';
import { start } from './host.js';

const sleep = ms => new Promise(done => setTimeout(done, ms));

export class Client {
    #call;
    #ready;

    constructor(node, lowMem, members, maxMessageLength, profanityFilter) {
        const args = { ...settings, node, low_mem: !!lowMem, members: !!members, max_message: maxMessageLength ?? 0, filter: profanityFilter !== false };
        const { href, search } = new URL('./client.wasm', import.meta.url), version = new URL(import.meta.url).search;
        this.#ready = start(href + (search || version), JSON.stringify(args)).then(call => (this.#call = call));
    }

    #state() { return this.#call?.('state') ?? { percent: 0, ingame: false, busy: false }; }

    get lastProgressPercent() { return this.#state().percent; }
    get ingame() { return this.#state().ingame; }

    setTargetedFramerate(fps) { this.#ready.then(call => call('set_fps', fps)); }

    /** Logs in once the game has loaded, and resolves when the server has answered. */
    async autoLogin(user, pass) {
        const call = await this.#ready;
        call('login', user, pass);
        while (this.#state().busy) await sleep(100);
    }
}
