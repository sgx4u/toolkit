const emojiPresentationExpression = /\p{Emoji_Presentation}/u;
const keycapExpression = /^[0-9#*]\uFE0F?\u20E3$/u;
const pictographExpression =
    /^(?=\p{Emoji})[\u23ED-\u23FA\u2600-\u27BF\u{1F000}-\u{1FAFF}]/u;
// Sex signs, card suits, ticks, crosses, sparkles and the right arrow.
const textSymbolExpression =
    /^[\u2640\u2642\u2660\u2663\u2665\u2666\u2714\u2716\u2733\u2734\u2747\u27A1]/u;

/**
 * Whether `grapheme` is an emoji, the one rule of the emoji functions.
 *
 * Keycaps, flags, skin tones and ZWJ sequences are one grapheme and count.
 * An emoji typed without U+FE0F, such as `❤` or `✈`, counts too, unless it
 * is ordinary text, such as digits, `#`, `*`, `©`, `®`, `™`, arrows, `‼`, card
 * suits, ticks and crosses, and sex signs. With U+FE0E, which asks for the
 * text form, such a character does not count, and one that is a picture by
 * default, such as `⌚`, does.
 */
export function isEmojiGrapheme(grapheme: string): boolean {
    if (keycapExpression.test(grapheme)) return true;
    if (emojiPresentationExpression.test(grapheme)) return true;
    if (grapheme.includes("\uFE0F") && /\p{Emoji}/u.test(grapheme)) {
        return true;
    }

    return isBarePictographGrapheme(grapheme);
}

/**
 * Whether `grapheme` starts with a picture that was typed without U+FE0F.
 *
 * Only the symbol and pictograph blocks count, so letters-like symbols and
 * arrows stay text.
 */
function isBarePictographGrapheme(grapheme: string): boolean {
    if (grapheme.includes("\uFE0E")) return false;
    if (textSymbolExpression.test(grapheme)) return false;

    return pictographExpression.test(grapheme);
}
