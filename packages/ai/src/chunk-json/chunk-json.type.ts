import type { CountTokensType } from "../types/chunk.type.js";

/**
 * A value `JSON.stringify` can write, and that `chunkJson` can split: a
 * string, a number, a boolean, `null`, or an object or array, such as one
 * typed as an `interface`. It is read as `JSON.stringify` writes it.
 */
export type JsonValueType = string | number | boolean | null | object;

export type ChunkJsonArgumentsType = {
    /** The JSON value to split. */
    value: JsonValueType;
    /**
     * The most tokens one chunk may hold. A positive integer.
     *
     * @defaultValue 800
     */
    maxTokens?: number;
    /**
     * Counts the tokens of a text. Pass the tokenizer of your model for exact
     * sizes.
     *
     * @defaultValue `estimateTokenCount`
     */
    countTokens?: CountTokensType;
    /**
     * A language tag such as `"en"` or `"ja"`, used when a string has to be
     * cut into sentences, words or characters.
     *
     * @defaultValue "en"
     */
    locale?: string;
};
