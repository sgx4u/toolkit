/**
 * Reports whether every code unit of the text is in the range 0 through 127.
 *
 * Empty text is `true`, because it holds no code unit outside that range.
 * A character such as `é` or an emoji gives `false`. Nothing throws and no
 * input is mutated.
 *
 * @example
 * isAscii("abc\n") // true
 * isAscii("") // true
 * isAscii("é") // false
 * @see {@link isAlpha} Checks letters, which may sit outside ASCII.
 * @see {@link isEmoji} Checks emoji, by the rules of Zod's `emoji`.
 */
export function isAscii(text: string): boolean {
    return !/[\u0080-\uffff]/.test(text);
}
