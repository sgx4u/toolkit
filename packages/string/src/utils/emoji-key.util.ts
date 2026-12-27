/**
 * Drops every U+FE0F, so the two ways to type an emoji give one lookup key.
 *
 * @example
 * removeVariationSelectors("\u2764\uFE0F") // "\u2764"
 */
export function removeVariationSelectors(emoji: string): string {
    return emoji.replaceAll("\uFE0F", "");
}
