/**
 * Reads one `name=value` pair of a cookie header: quotes around the value are
 * removed and `%XX` is decoded when it is valid. A pair with no name or no
 * `=` gives `undefined`.
 */
export function readCookiePair(
    pair: string,
): { name: string; value: string } | undefined {
    const equals = pair.indexOf("=");
    if (equals === -1) return undefined;
    const name = pair.slice(0, equals).trim();
    if (name === "") return undefined;

    let value = pair.slice(equals + 1).trim();
    if (value.length > 1 && value.startsWith('"') && value.endsWith('"')) {
        value = value.slice(1, -1);
    }

    return { name, value: decodeCookieValue(value) };
}

/** Decodes `%XX`, or keeps the text when the encoding is bad. */
function decodeCookieValue(value: string): string {
    try {
        return decodeURIComponent(value);
    } catch {
        return value;
    }
}
