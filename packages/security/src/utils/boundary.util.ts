// An escape ends in a letter or a digit that is not part of a word: `\n`,
// `\xHH` and `\uHHHH` of escaped text, and `%XX` of an encoded one.
const escapeEnd = /* @__PURE__ */ (() =>
    String.raw`\\[0bfnrtv]|\\x[\dA-Fa-f]{2}|\\u[\dA-Fa-f]{4}|%[\dA-Fa-f]{2}`)();

/**
 * Makes `shape` match only where no character of `characters` stands before
 * it. The letter or digit that ends an escape, as in `\n` or `%3D`, does not
 * count, so a value right after an escape is found.
 *
 * @example
 * atStart(/key/g).test("a\\nkey") // true
 * atStart(/key/g).test("monkey") // false
 */
export function atStart(shape: RegExp, characters = "A-Za-z0-9"): RegExp {
    return new RegExp(
        `(?<![${characters}](?<!${escapeEnd}))${shape.source}`,
        shape.flags,
    );
}

/**
 * The number of characters at the start of `value` that belong to an escape
 * begun by `before`, the character in front of it.
 *
 * @example
 * countEscapeCharacters("\\", "njane") // 1
 * countEscapeCharacters("%", "3Djane") // 2
 * countEscapeCharacters(" ", "nina") // 0
 */
export function countEscapeCharacters(before: string, value: string): number {
    const head = `${before}${value.slice(0, 5)}`;
    const escape = new RegExp(`^(?:${escapeEnd})`).exec(head);

    return escape === null ? 0 : escape[0].length - 1;
}

/**
 * Whether an escape, such as `\n` or `%3D`, ends right before `index`.
 *
 * @example
 * endsEscape("a\\nJane", 3) // true
 */
export function endsEscape(text: string, index: number): boolean {
    const head = text.slice(Math.max(0, index - 6), index);

    return new RegExp(`(?:${escapeEnd})$`).test(head);
}
