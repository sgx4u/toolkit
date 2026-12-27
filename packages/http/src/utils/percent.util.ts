/**
 * Percent-encodes one part of a URL, as `encodeURIComponent` does, without
 * its error for half of a surrogate pair, which is written as `�`.
 *
 * @example
 * encodePercent("a b/c") // "a%20b%2Fc"
 */
export function encodePercent(text: string): string {
    return encodeURIComponent(text.replaceAll(/\p{Cs}/gu, "\uFFFD"));
}

/**
 * Decodes the percent escapes of a text, and keeps a run of escapes that is
 * not valid UTF-8 as it is.
 *
 * @example
 * decodePercent("caf%C3%A9%") // "café%"
 */
export function decodePercent(text: string): string {
    return text.replaceAll(/(?:%[\da-f]{2})+/gi, (run) => {
        try {
            return decodeURIComponent(run);
        } catch {
            return run;
        }
    });
}

/**
 * Decodes a name or a value of a query string as `URLSearchParams` does:
 * `+` is a space and a broken escape stays.
 *
 * The text must hold no `&`.
 *
 * @example
 * decodeQueryText("a+b%26c") // "a b&c"
 */
export function decodeQueryText(text: string): string {
    return new URLSearchParams(`v=${text}`).get("v")!;
}
