import type { CountTokensType } from "../types/chunk.type.js";

/** The arguments of `selectWithinTokenBudget`. */
export type SelectWithinTokenBudgetArgumentsType<ItemType> = {
    /** The items, best first. */
    items: readonly ItemType[];
    /**
     * The most tokens the chosen items may hold together. A positive integer.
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
     * The text written between two chosen items before they are counted
     * together. Pass `"\n\n"` when the items will be joined that way.
     *
     * @defaultValue ""
     */
    separator?: string;
};
