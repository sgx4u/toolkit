import type { HeadersInputType } from "./headers-to-object.type.js";

/**
 * Turns headers into a plain object, keeping repeated values.
 *
 * Names are lowercased. A name with one value holds text, and a name with
 * several holds a list, in order. `set-cookie` is always a list, because its
 * values cannot be joined with a comma. A `Headers` object has joined the
 * other repeated headers already. A record, such as Node's request headers,
 * is copied. The input is not changed, and nothing throws.
 *
 * @example
 * headersToObject([["Set-Cookie", "a=1"], ["Set-Cookie", "b=2"], ["Age", "1"]])
 * // { "set-cookie": ["a=1", "b=2"], age: "1" }
 * headersToObject(new Headers({ "Content-Type": "text/plain" })) // { "content-type": "text/plain" }
 * @see {@link getProxyHeaders} Keeps the headers that may be passed on.
 */
export function headersToObject(
    headers: HeadersInputType,
): Record<string, string | string[]> {
    const entries =
        Symbol.iterator in headers
            ? (headers as Iterable<readonly [string, string]>)
            : Object.entries(headers);
    const values = new Map<string, string[]>();
    for (const [name, value] of entries) {
        if (value === undefined) continue;
        const key = name.toLowerCase();
        const list = values.get(key) ?? [];
        values.set(key, list);
        for (const item of typeof value === "string" ? [value] : value) {
            list.push(item);
        }
    }

    return Object.fromEntries(
        Array.from(values, ([name, list]) => [
            name,
            list.length === 1 && name !== "set-cookie" ? list[0]! : list,
        ]),
    );
}
