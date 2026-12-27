/**
 * A grapheme shown as an emoji: a character that is one by default, or one
 * that U+FE0F turns into one. `©`, `™` and `✔` alone are text.
 */
export const emojiExpression: RegExp =
    /\p{Emoji_Presentation}|\p{Emoji}\uFE0F/u;
