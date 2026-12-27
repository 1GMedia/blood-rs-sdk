// The `MapView` class of the world map's page.
import { start } from './host.js';

export class MapView {
    constructor() {
        const { href, search } = new URL('./mapview.wasm', import.meta.url), version = new URL(import.meta.url).search;
        start(href + (search || version));
    }
}
