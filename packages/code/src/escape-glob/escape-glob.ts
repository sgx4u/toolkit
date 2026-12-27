/**
 * Escapes the glob characters of `text`, so the pattern matches only that
 * text.
 *
 * A `\` goes in front of each `*`, `?`, `[`, `]`, `{`, `}`, `(`, `)`, `|`,
 * `,` and `\`, and in front of a `!` at the start. `/` stays. Use it to put a
 * real file or folder name into a pattern, such as a folder named `[id]`.
 * On a Windows path, turn each `\` into `/` first.
 *
 * @example
 * escapeGlob("app/[id]") // "app/\\[id\\]"
 * `${escapeGlob("app/(shop)")}/**` // "app/\\(shop\\)/**"
 * @see {@link matchesGlob} Tests a path against the pattern.
 */
export function escapeGlob(text: string): string {
    return text.replace(/[*?[\]{}()|,\\]|^!/g, "\\$&");
}
