import { readCookiePair } from "../utils/cookie.util.js";

/**
 * Reads the cookies of a request `Cookie` header as an object.
 *
 * `%XX` in a value is decoded, as most servers write cookies, and a bad
 * encoding keeps the text. Quotes around a value are removed. The first of a
 * repeated name is kept, which browsers send for the longest path. A pair with
 * no name or no `=` is left out. Nothing throws.
 *
 * @example
 * parseCookieHeader('theme=dark; name="J%C3%BCrgen"; theme=light') // { theme: "dark", name: "Jürgen" }
 * parseCookieHeader("") // {}
 * @see {@link parseSetCookieHeader} Reads a `Set-Cookie` value.
 */
export function parseCookieHeader(header: string): Record<string, string> {
    const cookies = new Map<string, string>();
    for (const pair of header.split(";")) {
        const cookie = readCookiePair(pair);
        if (cookie !== undefined && !cookies.has(cookie.name)) {
            cookies.set(cookie.name, cookie.value);
        }
    }

    return Object.fromEntries(cookies);
}
