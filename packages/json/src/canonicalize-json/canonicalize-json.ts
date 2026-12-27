import { writeSortedJson } from "../utils/write-sorted-json.util.js";

/**
 * Writes a value as canonical JSON (RFC 8785): sorted keys and no white space.
 *
 * Equal data gives equal text, whatever order its keys were set in. Like
 * `JSON.stringify`, it calls `toJSON` and leaves out `undefined` properties.
 * `NaN`, an infinity, a cycle, a `BigInt`, a value with no JSON form, nesting too
 * deep for the engine, and a text or key with half of a surrogate pair return
 * `undefined`.
 *
 * @example
 * canonicalizeJson({ b: [2, 1], a: 1.0 }); // '{"a":1,"b":[2,1]}'
 * canonicalizeJson(Number.NaN); // undefined
 * @see {@link hashJson}
 */
export function canonicalizeJson(value: unknown): string | undefined {
    try {
        const text = JSON.stringify(value, (key, item: unknown) => {
            if (typeof item === "number" && !Number.isFinite(item)) {
                throw new RangeError("not a JSON number");
            }

            if (hasHalfPair(key) || hasHalfPair(item)) {
                throw new RangeError("not a JSON text");
            }

            return item;
        }) as string | undefined;

        return text === undefined
            ? undefined
            : writeSortedJson(JSON.parse(text), "");
    } catch {
        return undefined;
    }
}

/** Reports whether a text holds half of a surrogate pair, which RFC 8785 bans. */
function hasHalfPair(value: unknown): boolean {
    return typeof value === "string" && /\p{Surrogate}/u.test(value);
}
