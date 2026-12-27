/**
 * Returns the scheme of an address in lowercase, such as `"https"`, as a
 * browser reads it.
 *
 * Leading control characters and spaces are skipped, and tabs and line breaks
 * are removed, so an address that hides `javascript:` in them is seen for what
 * it is. A relative address, such as `"/a:b"`, has no scheme and gives
 * `undefined`. Nothing throws.
 *
 * @example
 * getUrlScheme("https://example.com") // "https"
 * getUrlScheme(" Java\tScript:alert(1)") // "javascript"
 * getUrlScheme("/a:b") // undefined
 * @see {@link sanitizeHtml} Removes the addresses that can run code from HTML.
 */
export function getUrlScheme(url: string): string | undefined {
    let start = 0;
    while (start < url.length && url.charCodeAt(start) <= 0x20) start += 1;
    const text = url.slice(start).replaceAll(/[\t\n\r]/g, "");

    return /^([a-z][a-z0-9+.-]*):/i.exec(text)?.[1]?.toLowerCase();
}
