/**
 * Chinese, Japanese and Korean at the end of a text. Their words may touch an
 * address after them. The extensions take in the long vowel mark `ー`.
 *
 * The `+` is needed: V8 misses a character above U+FFFF in a class right before
 * `$`.
 */
export const unspacedWordExpression: RegExp =
    /[\p{scx=Han}\p{scx=Hiragana}\p{scx=Katakana}\p{scx=Hangul}\p{scx=Bopomofo}]+$/u;
