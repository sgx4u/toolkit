/** The cost of one token. Costs are whole hundredths, so their sum is exact. */
const TOKEN_COST = 100;

/**
 * Estimates how many tokens a language model would count for `text`, without a
 * tokenizer.
 *
 * Each character costs a part of a token, and the sum is rounded up:
 *
 * - a small ASCII letter, a space or a tab: 0.25
 * - a capital letter: 0.35, and 1.2 right after a small letter or a digit
 * - a small letter right after a digit: 1.2
 * - a digit: 1.2 for the first of a number and 0.35 for each one after it
 * - a digit right after a space or a tab: 1.95, which includes the token that
 *   the space or tab is on its own
 * - an ASCII mark, symbol or control character: 0.8, and 0.2 right after a
 *   mark or symbol
 * - a line feed: 0.5
 * - a carriage return: 0.25, also when repeated
 * - the same mark, symbol or control character again: 0.05, the same space or
 *   tab again: 0.02, another line feed: 0.3
 * - a character outside ASCII: 1, or 2 outside the basic plane (most emoji)
 *
 * An empty string gives `0`, and any other string gives at least `1`. A text
 * never counts fewer than a text it starts or ends with.
 *
 * The costs are fitted to {@link countTokens} on short samples, which are in
 * the test file. On those samples of English, French, German and Spanish prose,
 * pretty and compact JSON, CSV, UUIDs, ISO dates, URLs, Base64, logs, Markdown
 * tables, TypeScript, Python, CSS and HTML, the estimate is from the exact
 * count to 35% over it. It is about 30% over on the Chinese and Japanese
 * samples, and about 2.3 to 3.3 times the count on the samples of Russian,
 * Hindi, Arabic, Thai, Greek, Hebrew, Bengali and Tamil.
 *
 * Other text of the same kinds can fall outside these ranges. Short sentences,
 * text in capitals and single TypeScript files can be well over. Single
 * TypeScript files, columns of numbers padded with spaces and indented JSON
 * arrays of numbers can be under. Some Latin-script languages and minified
 * code can be a little under, and random letters, long runs of different
 * symbols and some scripts, such as Ethiopic, far under. Other models count
 * differently, so keep a margin below a hard limit.
 *
 * @example
 * estimateTokenCount("") // 0
 * estimateTokenCount("abcd") // 1
 * estimateTokenCount("2026-12-23") // 7
 * estimateTokenCount("नमस्ते") // 6
 * @see {@link countTokens} Counts the exact tokens of OpenAI's `o200k_base` encoding.
 */
export function estimateTokenCount(text: string): number {
    let cost = 0;
    // No code point, so the first character never counts as a repeat.
    let previous = -1;
    // Code units, not an iterator: chunking calls this on very many pieces.
    for (let index = 0; index < text.length; index += 1) {
        const code = text.codePointAt(index)!;
        if (code > 0xffff) index += 1;
        cost += characterCost(code, previous);
        previous = code;
    }

    return Math.ceil(cost / TOKEN_COST);
}

/** Gives the cost of one code point, which depends on the one before it. */
function characterCost(code: number, previous: number): number {
    if (code > 0x7f) return code > 0xffff ? 2 * TOKEN_COST : TOKEN_COST;
    if (isSmallLetter(code)) return isDigit(previous) ? 120 : 25;
    if (isCapital(code)) {
        return isSmallLetter(previous) || isDigit(previous) ? 120 : 35;
    }
    if (isDigit(code)) return digitCost(previous);
    if (isSpaceOrTab(code)) return code === previous ? 2 : 25;
    // Line feed.
    if (code === 0x0a) return code === previous ? 30 : 50;
    // A carriage return costs the same as a space, so CRLF is not two lines.
    if (code === 0x0d) return 25;
    if (code === previous) return 5;

    return isMark(previous) ? 20 : 80;
}

/** Says whether `code` is one of `a` to `z`. */
function isSmallLetter(code: number): boolean {
    return code >= 0x61 && code <= 0x7a;
}

/** Says whether `code` is one of `0` to `9`. */
function isDigit(code: number): boolean {
    return code >= 0x30 && code <= 0x39;
}

/** Says whether `code` is one of `A` to `Z`. */
function isCapital(code: number): boolean {
    return code >= 0x41 && code <= 0x5a;
}

/**
 * Gives the cost of a digit. A digit never shares a token with the space or
 * tab before it, so after one it also pays for the rest of that token.
 */
function digitCost(previous: number): number {
    if (isDigit(previous)) return 35;

    return isSpaceOrTab(previous) ? 195 : 120;
}

/** Says whether `code` is a space or a tab. */
function isSpaceOrTab(code: number): boolean {
    return code === 0x20 || code === 0x09;
}

/** Says whether `code` is an ASCII mark or symbol, such as `,` or `{`. */
function isMark(code: number): boolean {
    const isVisible = code > 0x20 && code < 0x7f;

    return (
        isVisible && !isSmallLetter(code) && !isCapital(code) && !isDigit(code)
    );
}
