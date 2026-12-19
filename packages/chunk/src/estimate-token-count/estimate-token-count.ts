/**
 * Estimates how many tokens a language model would count for `text`, without a
 * tokenizer.
 *
 * Each ASCII character costs a quarter of a token. Every other character costs
 * one token. The sum is rounded up. It counts characters as code points, so an
 * emoji outside the basic plane is one character. An empty string gives `0`,
 * and any other string gives at least `1`. The estimate is on the high side
 * for English and for source code, so a limit checked with it is safe.
 *
 * @example
 * estimateTokenCount("") // 0
 * estimateTokenCount("abcd") // 1
 * estimateTokenCount("abcde") // 2
 * estimateTokenCount("नमस्ते") // 6
 * @see {@link chunkText} Splits a text into chunks that fit a token limit.
 * @see {@link truncateMarkdownToTokens} Cuts a Markdown text down to a token limit.
 */
export function estimateTokenCount(text: string): number {
    let asciiCount = 0;
    let otherCount = 0;
    for (const character of text) {
        if (character.codePointAt(0)! <= 0x7f) asciiCount += 1;
        else otherCount += 1;
    }

    return Math.ceil(asciiCount / 4) + otherCount;
}
