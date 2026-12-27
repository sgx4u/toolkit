/**
 * Lower-cases `A` through `Z` and leaves every other character as it is, so
 * that every index stays an index into `text`.
 *
 * `toLowerCase` also turns the Kelvin sign into `k`, so a text checked after
 * it would accept letters that are not in the list.
 *
 * @example
 * toAsciiLowerCase("COM") // "com"
 */
export function toAsciiLowerCase(text: string): string {
    return text.replace(/[A-Z]+/g, (letters) => letters.toLowerCase());
}
