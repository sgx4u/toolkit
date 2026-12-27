/** Characters that could move the cursor or reorder a terminal line. */
const unprintablePattern = /[\p{Cc}\u2028\u2029\u202A-\u202E\u2066-\u2069]/gu;

/** The most characters of a word that a message repeats. */
export const echoLimit = 100;

/**
 * A word cut to the echo limit, without characters that change a terminal.
 *
 * @example
 * cleanEchoedWord("a\nb") // "a\uFFFDb"
 */
export function cleanEchoedWord(text: string): string {
    // Twice the limit holds that many characters even when each takes two units.
    const characters = Array.from(text.slice(0, echoLimit * 2 + 2));
    const kept = characters.slice(0, echoLimit).join("");
    const ellipsis = kept.length < text.length ? "…" : "";

    return kept.replace(unprintablePattern, "\uFFFD") + ellipsis;
}
