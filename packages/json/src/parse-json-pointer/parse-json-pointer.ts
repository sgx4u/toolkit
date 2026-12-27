/**
 * Splits an RFC 6901 JSON Pointer into its keys and indexes, as strings.
 *
 * `""` is the whole document and gives `[]`. A pointer that does not start with
 * `/`, or has a `~` not followed by `0` or `1`, returns `undefined`.
 *
 * @example
 * parseJsonPointer("/a~1b/0"); // ["a/b", "0"]
 * parseJsonPointer("a"); // undefined
 * @see {@link formatJsonPointer}
 */
export function parseJsonPointer(pointer: string): string[] | undefined {
    if (pointer === "") return [];
    if (!pointer.startsWith("/") || /~(?![01])/.test(pointer)) return undefined;

    return pointer
        .slice(1)
        .split("/")
        .map((token) => token.replaceAll("~1", "/").replaceAll("~0", "~"));
}
