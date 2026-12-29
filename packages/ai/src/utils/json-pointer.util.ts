/**
 * The value a `#` or `#/…` pointer names in `root`, or `undefined`.
 *
 * A segment written with percent escapes, as some schema generators write
 * names with `<` or a space, is also looked up decoded.
 */
export function resolvePointer(reference: string, root: unknown): unknown {
    if (reference !== "#" && !reference.startsWith("#/")) return undefined;
    let value = root;
    for (const segment of reference.split("/").slice(1)) {
        if (typeof value !== "object" || value === null) return undefined;
        const node = value as Record<string, unknown>;
        const names = [segment, decodePercent(segment)].map(unescapeSegment);
        // Own names only: `__proto__` would give the prototype of every object.
        const name = names.find((one) => Object.hasOwn(node, one));
        value = name === undefined ? undefined : node[name];
    }

    return value;
}

/** Escapes a name for use in a JSON Pointer. */
export function escapeSegment(name: string): string {
    return name.replaceAll("~", "~0").replaceAll("/", "~1");
}

/** Reads percent escapes; text with a broken one stays as it is. */
function decodePercent(segment: string): string {
    try {
        return decodeURIComponent(segment);
    } catch {
        return segment;
    }
}

/** Reads the `~1` and `~0` escapes of a JSON Pointer segment. */
function unescapeSegment(segment: string): string {
    return segment.replaceAll("~1", "/").replaceAll("~0", "~");
}
