/**
 * Counts the tokens of a text.
 *
 * It returns a number of at least 0, and a longer text counts at least as many
 * tokens as a text it starts or ends with. A model's tokenizer, `countTokens`
 * included, can count one fewer inside a word or a run of punctuation:
 * `"interna"` is two tokens and `"international"` is one. The limit still
 * holds with such a counter, and a cut can fall a few characters earlier than
 * it had to.
 */
export type CountTokensType = (text: string) => number;

/** One chunk of a text. */
export type ChunkType = {
    /** The chunk's text, without blank lines at its start or whitespace at its end. */
    text: string;
    /**
     * The offset in the input where the chunk starts, as `String#slice` counts
     * it.
     */
    start: number;
    /** The offset in the input where the chunk ends. Exclusive. */
    end: number;
    /** `countTokens(text)`. Never more than `maxTokens`. */
    tokenCount: number;
};

/** The options the functions that split a text into chunks share. */
export type ChunkOptionsType = {
    /**
     * The most tokens one chunk may hold. A positive integer.
     *
     * @defaultValue 800
     */
    maxTokens?: number;
    /**
     * The most tokens a chunk may repeat from the end of the chunk before it.
     * A non-negative integer below `maxTokens`. The repeated part starts at
     * the start of a sentence, so it can be shorter, and it is shortened when
     * the chunk would not fit otherwise.
     *
     * @defaultValue 15% of `maxTokens`, rounded down (120 at 800)
     */
    overlapTokens?: number;
    /**
     * Counts the tokens of a text. Pass the tokenizer of your model for exact
     * sizes.
     *
     * @defaultValue `estimateTokenCount`
     */
    countTokens?: CountTokensType;
    /**
     * A language tag such as `"en"` or `"ja"`, used to find sentences, words
     * and characters.
     *
     * @defaultValue "en"
     */
    locale?: string;
};
