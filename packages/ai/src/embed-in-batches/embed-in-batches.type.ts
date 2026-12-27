import type { EmbedType } from "../types/embed.type.js";
import type { VectorType } from "../types/vector.type.js";

/** Arguments for {@link embedInBatches}. */
export type EmbedInBatchesArgumentsType<Vector extends VectorType> = {
    /** The texts to embed. */
    texts: readonly string[];
    /** Called once for each batch. */
    embed: EmbedType<Vector>;
    /**
     * The most texts in one batch. A positive integer or `Infinity`.
     *
     * @defaultValue 96
     */
    maxItems?: number;
    /**
     * The most tokens in one batch, counted as the sum of its texts. A positive
     * integer.
     *
     * @defaultValue no limit
     */
    maxTokens?: number;
    /**
     * Counts the tokens of a text, used with `maxTokens`. Pass the tokenizer of
     * your model for exact sizes.
     *
     * @defaultValue an estimate, as in `batchByTokens`
     */
    countTokens?: (text: string) => number;
    /**
     * How many calls of `embed` run at once. A positive integer or `Infinity`.
     *
     * @defaultValue 4
     */
    concurrency?: number;
    /**
     * How many times a batch is tried, the first call included, with a growing
     * wait between tries, as `retry` of `@sgx4u/async`.
     *
     * @defaultValue 1
     */
    maximumAttempts?: number;
    /** Stops the work: the call rejects with the abort reason. */
    signal?: AbortSignal;
};
