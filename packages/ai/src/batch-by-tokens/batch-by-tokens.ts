import { chunkByWeight } from "@sgx4u/array";
import { estimateTokenCount } from "../estimate-token-count/estimate-token-count.js";
import { assertPositiveInteger } from "../utils/assert.util.js";
import { assertMaxTokens } from "../utils/chunk-options.util.js";
import type { BatchByTokensArgumentsType } from "./batch-by-tokens.type.js";

/**
 * Groups items into batches that each fit a token limit, and an optional
 * item-count limit, in order.
 *
 * The items are walked in the order they are given. An item goes into the
 * current batch when that batch's token total and item count stay within the
 * limits; otherwise a new batch starts. The tokens of a batch are the sum of
 * its items' counts: each item is a separate input, with no separator. Each
 * item is counted once. The result holds the same item objects, every item
 * once, in the input order. An empty list gives `[]`. The input is not
 * changed.
 *
 * @returns The batches, each a list of the same item objects, in order.
 * @throws {@link RangeError} When `maxTokens` is not a positive integer.
 * @throws {@link RangeError} When `maxItems` is passed and is not a positive integer.
 * @throws {@link RangeError} When an item's own count is above `maxTokens`.
 * @example
 * const countTokens = (text: string) => text.length;
 * batchByTokens({
 *     items: ["alpha", "b", "gamma"],
 *     maxTokens: 6,
 *     countTokens,
 *     toText: (item) => item,
 * })
 * // [["alpha", "b"], ["gamma"]]
 * @example
 * const countTokens = (text: string) => text.length;
 * batchByTokens({
 *     items: ["aa", "bb", "cc"],
 *     maxTokens: 10,
 *     maxItems: 2,
 *     countTokens,
 *     toText: (item) => item,
 * })
 * // [["aa", "bb"], ["cc"]]
 * @see {@link selectWithinTokenBudget} Picks ranked items that fit a token budget.
 * @see {@link chunkMessages} Splits a chat history into chunks that fit a token limit.
 */
export function batchByTokens<ItemType>({
    items,
    maxTokens,
    countTokens = estimateTokenCount,
    toText,
    maxItems,
}: BatchByTokensArgumentsType<ItemType>): ItemType[][] {
    assertMaxTokens("batchByTokens", maxTokens);
    if (maxItems !== undefined) {
        assertPositiveInteger({
            functionName: "batchByTokens",
            name: "maxItems",
            value: maxItems,
        });
    }

    return chunkByWeight({
        array: items,
        weight: (item, index) => {
            const tokenCount = countTokens(toText(item));
            if (tokenCount > maxTokens) {
                throw new RangeError(
                    `batchByTokens: maxTokens must be at least the token count of the item at index ${index}, received ${maxTokens}`,
                );
            }

            return tokenCount;
        },
        maximumWeight: maxTokens,
        ...(maxItems !== undefined && { maximumSize: maxItems }),
    });
}
