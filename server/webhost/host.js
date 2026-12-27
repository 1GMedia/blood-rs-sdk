// The browser's half of `webhost`: it starts a WebAssembly module, lends it the page, and passes
// events in. Everything the program decides, it decides in Blood.

const text = new TextDecoder();
const utf8 = new TextEncoder();
// EventKind, in order.
const [MOUSE_DOWN, MOUSE_UP, POINTER_DOWN, POINTER_UP, POINTER_ENTER, POINTER_LEAVE, POINTER_MOVE,
    WINDOW_UP, WINDOW_MOVE, KEY_DOWN, KEY_UP, FOCUS, BLUR, RESIZE, WHEEL, SOCKET_OPEN, SOCKET_DATA,
    SOCKET_CLOSE, FETCHED, STORED, PICTURE, DOM, TOUCH] = Array(23).keys();

/** A timer in a worker, because browsers slow a hidden page's own timers to one a second. */
function makeTimer(wake) {
    let later = ms => setTimeout(wake, ms);
    try {
        const source = 'onmessage=e=>setTimeout(()=>postMessage(0),e.data)';
        const worker = new Worker(URL.createObjectURL(new Blob([source], { type: 'text/javascript' })));
        const plain = later;
        worker.onmessage = wake;
        worker.onerror = () => { later = plain; wake(); };
        later = ms => worker.postMessage(ms);
    } catch (err) {
        console.warn(err);
    }
    return ms => later(ms);
}

/** Starts the module at `url`. Resolves to `call(name, ...args)`, which reaches `app_call`. */
export async function start(url, args = '', canvas = document.getElementById('canvas')) {
    const sockets = new Map(), buses = [];
    let e, app, ctx, next = 1, pending = new Uint8Array(), answer, busy = false, dead = false, db, sound;

    const bytes = (p, n) => new Uint8Array(e.memory.buffer, p >>> 0, n);
    const str = (p, n) => text.decode(bytes(p, n));
    const keep = b => (pending = b, b.length);
    const byId = (p, n) => n ? document.getElementById(str(p, n)) : document;
    const attempt = (run, otherwise) => { try { return run(); } catch (err) { console.warn(err); return otherwise; } };

    /** The code of the last trap and where it was. The place is missing for traps that do not record one. */
    function trapText() {
        const at = new DataView(e.memory.buffer, e.__blood_last_trap_ptr(), 16), code = at.getUint32(0, true);
        const p = at.getUint32(8, true), n = at.getUint32(12, true);
        return n && n < 1000 && p + n <= e.memory.buffer.byteLength ? `${code} in ${str(p, n)}` : `${code}`;
    }

    function enter(run) {
        if (dead) return 0;
        busy = true;
        try {
            return run();
        } catch (err) {
            dead = true;
            console.error(`trap ${trapText()}`, err);
            throw err;
        } finally {
            busy = false;
        }
    }

    function lend(data, run) {
        if (!data?.length) return run(0, 0);
        const p = e.blood_alloc(data.length, 16) >>> 0;
        if (!p) throw Error(`out of memory for ${data.length} bytes`);
        bytes(p, data.length).set(data);
        try { return run(p, data.length); } finally { if (!dead) e.blood_free(p, data.length); }
    }

    // A browser call can raise an event before it returns. The program is still running then, so the
    // event waits.
    function send(kind, id = 0, a = 0, b = 0, data) {
        if (busy || !app) return void setTimeout(() => dead || send(kind, id, a, b, data));
        return enter(() => lend(data, (p, n) => e.app_event(app, kind, id, a, b, p, n)));
    }

    function bus(i) {
        if (!sound) {
            if (!globalThis.AudioContext) return;
            sound = new AudioContext({ sampleRate: 22050 });
            // Browsers keep sound off until the user touches the page.
            for (const name of ['touchstart', 'touchend', 'click', 'keydown']) {
                document.addEventListener(name, () => sound.resume(), { once: true });
            }
            document.addEventListener('visibilitychange', () => document.hidden || sound.resume());
        }
        if (!buses[i]) {
            const gain = sound.createGain();
            gain.connect(sound.destination);
            buses[i] = { gain, playing: new Set() };
        }
        return buses[i];
    }

    function store(mode, run) {
        db ??= new Promise((ok, no) => {
            const open = indexedDB.open('lostcity', 1);
            open.onupgradeneeded = () => open.result.createObjectStore('cache');
            open.onsuccess = () => ok(open.result);
            open.onerror = no;
        });
        return db.then(d => new Promise((ok, no) => {
            const request = run(d.transaction('cache', mode).objectStore('cache'));
            request.onsuccess = () => ok(request.result);
            request.onerror = no;
        }));
    }

    function write(id, data) {
        const ws = sockets.get(id);
        if (ws?.readyState !== 1) return 0;
        ws.send(data);
        return 1;
    }

    function request(url, options) {
        const id = next++;
        fetch(url, options)
            .then(async r => [r.status, new Uint8Array(await r.arrayBuffer())])
            .catch(err => (console.warn(err), [0]))
            .then(([status, body]) => send(FETCHED, id, status, 0, body));
        return id;
    }

    const key = kind => ev => {
        const bits = ev.ctrlKey | (!ev.code && !ev.isTrusted) << 2;
        if (send(kind, bits, 0, 0, utf8.encode(ev.key))) ev.preventDefault();
    };

    const env = {
        host_log: (level, p, n) => (level ? console.warn : console.log)(str(p, n)),
        host_info(p, n) {
            const name = str(p, n);
            const touch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
            if (name === 'zone') return keep(utf8.encode(String(new Date().getTimezoneOffset())));
            if (name === 'memory') return keep(utf8.encode(String(e.memory.buffer.byteLength)));
            const flags = { touch, hidden: document.hidden, fullscreen: document.fullscreenElement };
            return keep(utf8.encode(name === 'agent' ? navigator.userAgent : name in flags ? flags[name] ? '1' : '' : location[name] ?? window[name]));
        },
        host_take: (p, n) => bytes(p, n).set(pending),
        host_reply: (p, n) => { answer = JSON.parse(str(p, n)); },
        host_random: () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32,
        host_now: () => performance.now(),
        host_url_replace: (p, n) => attempt(() => history.replaceState({}, '', str(p, n))),
        host_open_url: (p, n) => { window.open(str(p, n), '_blank'); },
        host_copy_text: (p, n) => { navigator.clipboard?.writeText(str(p, n)).catch(console.warn); },

        host_canvas_width: () => canvas.width,
        host_canvas_height: () => canvas.height,
        host_canvas_resize: (w, h) => { canvas.width = w; canvas.height = h; },
        host_canvas_put: (p, _n, w, h, x, y) =>
            ctx.putImageData(new ImageData(new Uint8ClampedArray(e.memory.buffer, p >>> 0, w * h * 4), w, h), x, y),
        host_canvas_fill: (p, n, x, y, w, h) => { ctx.fillStyle = str(p, n); ctx.fillRect(x, y, w, h); },
        host_canvas_stroke: (p, n, x, y, w, h) => { ctx.lineWidth = 1; ctx.strokeStyle = str(p, n); ctx.strokeRect(x, y, w, h); },
        host_canvas_round(p, n, x, y, w, h, r) {
            ctx.fillStyle = str(p, n);
            ctx.beginPath();
            ctx.roundRect(x, y, w, h, r);
            ctx.fill();
        },
        host_canvas_text(fp, fn, cp, cn, p, n, x, y) {
            ctx.font = str(fp, fn);
            ctx.fillStyle = str(cp, cn);
            ctx.textAlign = 'left';
            ctx.textBaseline = 'alphabetic';
            ctx.fillText(str(p, n), x, y);
        },
        host_canvas_label(fp, fn, cp, cn, p, n, x, y) {
            ctx.font = str(fp, fn);
            ctx.fillStyle = str(cp, cn);
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(str(p, n), x, y);
        },
        host_canvas_measure: (fp, fn, p, n) => { ctx.font = str(fp, fn); return ctx.measureText(str(p, n)).width; },
        host_canvas_cursor: (p, n) => { canvas.style.cursor = str(p, n); },
        host_canvas_png: () => keep(utf8.encode(canvas.toDataURL('image/png'))),
        host_picture_save(np, nn, p, _n, w, h) {
            const c = document.createElement('canvas'), link = document.createElement('a');
            c.width = w;
            c.height = h;
            c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(e.memory.buffer, p >>> 0, w * h * 4), w, h), 0, 0);
            link.download = str(np, nn);
            c.toBlob(blob => {
                link.href = URL.createObjectURL(blob);
                link.click();
                setTimeout(() => URL.revokeObjectURL(link.href), 60000);
            });
        },

        host_socket_open(up, un, pp, pn) {
            const id = next++, protocol = str(pp, pn);
            try {
                const ws = protocol ? new WebSocket(str(up, un), protocol) : new WebSocket(str(up, un));
                ws.binaryType = 'arraybuffer';
                ws.onopen = () => send(SOCKET_OPEN, id);
                ws.onmessage = m => typeof m.data === 'string'
                    ? send(SOCKET_DATA, id, 1, 0, utf8.encode(m.data))
                    : send(SOCKET_DATA, id, 0, 0, new Uint8Array(m.data));
                ws.onclose = () => { sockets.delete(id); send(SOCKET_CLOSE, id); };
                sockets.set(id, ws);
            } catch (err) {
                console.warn(err);
                send(SOCKET_CLOSE, id);
            }
            return id;
        },
        host_socket_send: (id, p, n) => write(id, bytes(p, n).slice()),
        host_socket_send_text: (id, p, n) => write(id, str(p, n)),
        host_socket_buffered: id => sockets.get(id)?.bufferedAmount ?? 0,
        host_socket_close: id => { sockets.get(id)?.close(); },

        host_fetch: (p, n, ap, an) => request(str(p, n), an ? { headers: { accept: str(ap, an) } } : undefined),
        host_post: (p, n, tp, tn) => request(str(p, n), { method: 'POST', body: str(tp, tn) }),
        host_db_get(p, n) {
            const id = next++, key = str(p, n);
            store('readonly', s => s.get(key))
                .catch(() => undefined)
                .then(v => send(STORED, id, v ? 1 : 0, 0, v && (v.buffer ? new Uint8Array(v.buffer, v.byteOffset, v.byteLength) : new Uint8Array(v))));
            return id;
        },
        host_db_put(kp, kn, p, n) {
            const key = str(kp, kn), value = bytes(p, n).slice();
            store('readwrite', s => s.put(value, key)).catch(console.warn);
        },
        host_local_get(p, n) {
            const value = attempt(() => localStorage.getItem(str(p, n)), null);
            return value === null ? -1 : keep(utf8.encode(value));
        },
        host_local_set: (kp, kn, p, n) => attempt(() => localStorage.setItem(str(kp, kn), str(p, n))),
        host_local_remove: (p, n) => attempt(() => localStorage.removeItem(str(p, n))),
        host_image_decode(mp, mn, p, n) {
            const id = next++, img = new Image();
            img.onload = () => {
                const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true });
                c.width = img.naturalWidth;
                c.height = img.naturalHeight;
                g.drawImage(img, 0, 0);
                URL.revokeObjectURL(img.src);
                send(PICTURE, id, c.width, c.height, new Uint8Array(g.getImageData(0, 0, c.width, c.height).data.buffer));
            };
            img.onerror = () => send(PICTURE, id);
            img.src = URL.createObjectURL(new Blob([bytes(p, n).slice()], { type: str(mp, mn) }));
            return id;
        },

        host_audio_play(i, p, n, channels, rate, at) {
            const b = bus(i), frames = n / channels | 0;
            if (!b || !frames) return false;
            try {
                const samples = new Float32Array(e.memory.buffer, p >>> 0, n);
                const buffer = sound.createBuffer(channels, frames, rate), source = sound.createBufferSource();
                for (let c = 0; c < channels; c++) {
                    const out = buffer.getChannelData(c);
                    for (let f = 0; f < frames; f++) out[f] = samples[f * channels + c];
                }
                source.buffer = buffer;
                source.connect(b.gain);
                source.onended = () => b.playing.delete(source);
                source.start(at);
                b.playing.add(source);
                return true;
            } catch (error) {
                console.error(error);
                return false;
            }
        },
        host_audio_time: () => (bus(0), sound?.currentTime ?? 0),
        host_audio_gain(i, value) {
            const gain = bus(i)?.gain.gain;
            gain?.cancelScheduledValues(0);
            gain?.setValueAtTime(value, sound.currentTime);
        },
        host_audio_stop(i) {
            for (const s of bus(i)?.playing ?? []) s.stop();
            buses[i]?.playing.clear();
        },

        host_dom_append: (ip, il, p, n) => (il && byId(ip, il) || document.body).insertAdjacentHTML('beforeend', str(p, n)),
        host_dom_call(ip, il, np, nn) {
            const el = byId(ip, il), name = str(np, nn);
            if (typeof el?.[name] !== 'function') return 0;
            el[name]();
            return 1;
        },
        host_dom_text: (ip, il, p, n) => { const el = byId(ip, il); if (el) el.textContent = str(p, n); },
        host_dom_style: (ip, il, np, nn, p, n) => { byId(ip, il)?.style.setProperty(str(np, nn), str(p, n)); },
        host_dom_number: (ip, il, np, nn) => Number(byId(ip, il)?.[str(np, nn)]) || 0,
        host_dom_set: (ip, il, np, nn, p, n) => { const el = byId(ip, il); if (el) el[str(np, nn)] = str(p, n); },
        host_dom_get: (ip, il, np, nn) => keep(utf8.encode(String(byId(ip, il)?.[str(np, nn)] ?? ''))),
        host_dom_listen(p, n, np, nn, tag) {
            byId(p, n)?.addEventListener(str(np, nn), ev => {
                const typed = ev.code && ((ev.ctrlKey || ev.metaKey ? 'Ctrl+' : '') + (ev.altKey ? 'Alt+' : '') + ev.code);
                if (send(DOM, tag, ev.clientX, ev.clientY, utf8.encode(typed || (ev.target.value ?? '')))) ev.preventDefault();
            });
        },
        host_dom_keys(p, n) {
            // Android names few keys while typing; it reports the text instead.
            const el = byId(p, n), android = navigator.userAgent.includes('Android');
            for (const [name, kind] of [['keydown', KEY_DOWN], ['keyup', KEY_UP]]) {
                el?.addEventListener(name, ev => { if (!android || ev.key === 'Enter' || ev.key === 'Backspace') send(kind, 0, 0, 0, utf8.encode(ev.key)); });
            }
            if (android) el?.addEventListener('input', ev => {
                if (ev.inputType === 'insertText' && ev.data) for (const kind of [KEY_DOWN, KEY_UP]) send(kind, 0, 0, 0, utf8.encode(ev.data));
            });
        },
        host_page_call: (np, nn, p, n) => { window[str(np, nn)]?.(str(p, n)); },
    };

    const wasm = await fetch(url).then(r => r.arrayBuffer());
    e = (await WebAssembly.instantiate(wasm, { env })).instance.exports;
    e.__wasm_call_ctors?.();
    // What the page shows behind an empty canvas stays until here.
    ctx = canvas?.getContext('2d', { desynchronized: false, alpha: false });
    app = enter(() => lend(utf8.encode(args), (p, n) => e.app_start(p, n)));

    if (canvas) {
        canvas.tabIndex = -1;
        const bounds = () => {
            const r = canvas.getBoundingClientRect();
            return new Uint8Array(new Float64Array([r.left, r.top, r.width, r.height, innerWidth, innerHeight, document.fullscreenElement ? 1 : 0]).buffer);
        };
        const mouse = kind => ev => { if (send(kind, ev.button & 255 | (ev.pointerType && ev.pointerType !== 'mouse') << 8, ev.clientX, ev.clientY, bounds())) ev.preventDefault(); };
        const on = (target, kinds) => { for (const [name, run] of Object.entries(kinds)) target.addEventListener(name, run, { passive: false }); };
        on(canvas, {
            mousedown: mouse(MOUSE_DOWN), mouseup: mouse(MOUSE_UP),
            pointerdown: mouse(POINTER_DOWN), pointerup: mouse(POINTER_UP),
            pointerenter: mouse(POINTER_ENTER), pointerleave: mouse(POINTER_LEAVE), pointermove: mouse(POINTER_MOVE),
            keydown: key(KEY_DOWN), keyup: key(KEY_UP),
            focus: () => send(FOCUS), blur: () => send(BLUR),
            wheel: ev => { if (send(WHEEL, 0, ev.deltaMode === 1 ? ev.deltaY * 33 : ev.deltaY, 0, bounds())) ev.preventDefault(); },
        });
        if ('ontouchstart' in window || navigator.maxTouchPoints > 0) {
            canvas.style.touchAction = 'pinch-zoom';
            const touch = id => ev => {
                const at = new Float64Array([...ev.touches].flatMap(t => [t.clientX, t.clientY]));
                if (send(TOUCH, id, ev.touches.length, 0, new Uint8Array(at.buffer)) || id === 2) ev.preventDefault();
            };
            on(canvas, { touchstart: touch(0), touchmove: touch(1), touchend: touch(2) });
        }
        on(window, {
            mouseup: mouse(WINDOW_UP), mousemove: mouse(WINDOW_MOVE),
            contextmenu: ev => ev.preventDefault(),
            resize: () => send(RESIZE, 0, innerWidth, innerHeight),
        });
    }

    const wait = makeTimer(() => {
        const ms = enter(() => e.app_tick(app, performance.now(), Date.now()));
        if (ms >= 0 && !dead) wait(ms);
    });
    wait(0);

    return (name, ...params) => {
        answer = undefined;
        enter(() => lend(utf8.encode(name), (np, nn) => lend(utf8.encode(JSON.stringify(params)), (p, n) => e.app_call(app, np, nn, p, n))));
        return answer;
    };
}

/** The class with which a page runs the module at `url`: `new` passes `settings` and what it is given to
 *  `app_start`. Members named in `fields` and `methods` reach `app_call`, and until the module runs they
 *  give the value listed there. Those in `waits` resolve once the program is not `busy`. The names in
 *  `globals` become functions of the page. */
export const pageClass = (url, settings, fields, methods, waits = [], globals = []) => class {
    constructor(...given) {
        let call = name => fields[name] ?? methods[name];
        const ready = start(url, JSON.stringify({ ...settings, given })).then(running => (call = running));
        for (const name in fields) Object.defineProperty(this, name, { get: () => call(name) });
        for (const name in methods) this[name] = (...params) => call(name, ...params);
        for (const name of waits) this[name] = async (...params) => {
            await ready;
            call(name, ...params);
            while (call('busy')) await new Promise(done => setTimeout(done, 100));
        };
        for (const name of globals) window[name] = this[name] ?? ((...params) => call(name, ...params));
    }
};
