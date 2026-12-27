import type { CountTokensType } from "../types/chunk.type.js";

/** The arguments of `expandChunk`. */
export type ExpandChunkArgumentsType = {
    /** The whole document the chunk was cut from, not the chunk's own text. */
    text: string;
    /**
     * The offset in `text` where the chunk starts, as `String#slice` counts
     * it. A non-negative integer.
     */
    start: number;
    /**
     * The offset in `text` where the chunk ends. Exclusive. An integer from
     * `start` to `text.length`.
     */
    end: number;
    /**
     * The most tokens the wider chunk may hold, the chunk itself included. A
     * positive integer.
     */
    maxTokens: number;
    /**
     * Counts the tokens of a text. Pass the tokenizer of your model for exact
     * sizes.
     *
     * @defaultValue `estimateTokenCount`
     */
    countTokens?: CountTokensType;
    /**
     * A language tag such as `"en"` or `"ja"`, used to find sentences and
     * words.
     *
     * @defaultValue "en"
     */
    locale?: string;
};
