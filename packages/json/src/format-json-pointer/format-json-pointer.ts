/**
 * Joins keys and indexes into an RFC 6901 JSON Pointer.
 *
 * `~` is written as `~0` and `/` as `~1`. An empty list gives `""`, the whole
 * document.
 *
 * @example
 * formatJsonPointer(["a/b", 0]); // "/a~1b/0"
 * @see {@link parseJsonPointer}
 */
export function formatJsonPointer(
    tokens: readonly (string | number)[],
): string {
    return tokens
        .map(
            (token) =>
                `/${String(token).replaceAll("~", "~0").replaceAll("/", "~1")}`,
        )
        .join("");
}
