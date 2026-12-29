import type { PlaceType } from "./parse-hash.type.js";

/**
 * Reads a place from the part of the page's address after `#`, such as
 * `#dir:src/bookmarks` or `#dir:src/search&from=dir:src/bookmarks`.
 */
export function parseHash(hash: string): PlaceType | undefined {
    const [layer = "", ...settings] = hash.replace(/^#/u, "").split("&");
    if (layer === "") {
        return undefined;
    }

    const read = (
        name: "from" | "node",
    ): { [Name in typeof name]?: string } => {
        const setting = settings.find((text) => text.startsWith(`${name}=`));

        return setting === undefined
            ? {}
            : { [name]: decode(setting.slice(name.length + 1)) };
    };

    return { layer: decode(layer), ...read("from"), ...read("node") };
}

/** Writes a place as the address `parseHash` reads. */
export function formatHash(place: PlaceType): string {
    const from = place.from === undefined ? "" : `&from=${encode(place.from)}`;
    const node = place.node === undefined ? "" : `&node=${encode(place.node)}`;

    return `#${encode(place.layer)}${from}${node}`;
}

/** Percent-encodes an id, but keeps `/` and `:` readable. */
function encode(id: string): string {
    return encodeURIComponent(id.toWellFormed())
        .replaceAll("%2F", "/")
        .replaceAll("%3A", ":");
}

/** A `%` somebody typed by hand may not be an escape, so then the text stays as it is. */
function decode(text: string): string {
    try {
        return decodeURIComponent(text);
    } catch {
        return text;
    }
}
