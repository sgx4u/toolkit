/**
 * Whether an origin is in a list, compared without case and without the last
 * `/` of a listed one.
 *
 * @example
 * isListedOrigin("https://a.com", ["https://A.com/"]) // true
 */
export function isListedOrigin(
    origin: string,
    list: readonly string[],
): boolean {
    const wanted = origin.toLowerCase();

    return list.some(
        (listed) => listed.replace(/\/$/, "").toLowerCase() === wanted,
    );
}
