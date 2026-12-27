/**
 * A set with the words of `base` and of `added`, a text of words with one
 * space between. A bundler drops a pure call of this whose result is unused,
 * which it does not do for a spread written in place.
 *
 * @example
 * extendWordSet(new Set(["a"]), "b c") // Set { "a", "b", "c" }
 */
export function extendWordSet(
    base: ReadonlySet<string>,
    added: string,
): ReadonlySet<string> {
    return new Set([...base, ...added.split(" ")]);
}
