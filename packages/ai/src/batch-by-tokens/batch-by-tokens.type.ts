import type { CountTokensType } from "../types/chunk.type.js";

/** The arguments of `batchByTokens`. */
export type BatchByTokensArgumentsType<ItemType> = {
    /** The items, in the order they should be sent. */
    items: readonly ItemType[];
    /**
     * The most tokens one batch may hold, counted as the sum of its items.
     * A positive integer.
     */
    maxTokens: number;
    /**
     * Counts the tokens of a text. Pass the tokenizer of your model for exact
     * sizes.
     *
     * @defaultValue `estimateTokenCount`
     */
    countTokens?: CountTokensType;
    /** Turns one item into the text that is counted. */
    toText: (item: ItemType) => string;
    /**
     * The most items one batch may hold. A positive integer. Leave it out for
     * no limit on the number of items.
     */
    maxItems?: number;
};
