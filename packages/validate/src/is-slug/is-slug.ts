/** Lower-case letters of any script, their marks and digits. */
const slugPartPattern =
    /^[\p{Ll}\p{Lm}\p{Lo}\p{Nd}][\p{Ll}\p{Lm}\p{Lo}\p{M}\p{Nd}]*$/u;

/**
 * Reports whether the text is a slug.
 *
 * A slug is parts joined by single hyphens. Each part starts with a
 * lowercase or caseless letter or a decimal digit of any script, and marks
 * may follow, so `café-au-lait` and `日本-語` pass. Uppercase and titlecase
 * letters, underscores, a leading or trailing hyphen, a double hyphen and
 * a part that starts with a mark give `false`. Empty text gives `false`.
 * Nothing throws and no input is mutated.
 *
 * @example
 * isSlug("hello-world") // true
 * isSlug("café-au-lait") // true
 * isSlug("-a") // false
 * isSlug("A") // false
 * @see {@link isAlpha} Checks that text is letters, with no hyphen rule.
 */
export function isSlug(text: string): boolean {
    return text.split("-").every((part) => slugPartPattern.test(part));
}
