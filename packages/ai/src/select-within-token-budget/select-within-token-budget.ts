import { estimateTokenCount } from "../estimate-token-count/estimate-token-count.js";
import { assertMaxTokens } from "../utils/chunk-options.util.js";
import { findLastFit } from "../utils/last-fit.util.js";
import type { SelectWithinTokenBudgetArgumentsType } from "./select-within-token-budget.type.js";

/**
 * Picks ranked items that fit in a token budget, best first.
 *
 * The items are tried in the order they are given. An item is kept when the
 * chosen items with it still fit, counting `separator` between them. An item
 * that does not fit is skipped, and a later smaller item can still be kept.
 * The result holds the same item objects, in rank order. An empty list gives
 * `[]`. The input is not changed.
 *
 * @returns The chosen items, in the order they were given.
 * @throws {@link RangeError} When `maxTokens` is not a positive integer.
 * @example
 * const countTokens = (text: string) => text.length;
 * selectWithinTokenBudget({
 *     items: ["alpha", "b", "gamma"],
 *     maxTokens: 6,
 *     countTokens,
 *     toText: (item) => item,
 * })
 * // ["alpha", "b"]
 * @see {@link selectDiverseChunks} Picks items that match a query and differ from each other.
 * @see {@link truncateMessagesToTokens} Fits a chat history to a token limit.
 * @see {@link chunkText} Splits a text into chunks instead of picking items.
 * @see {@link batchByTokens} Groups items into batches that fit a token limit.
 */
export function selectWithinTokenBudget<ItemType>({
    items,
    maxTokens,
    countTokens = estimateTokenCount,
    toText,
    separator = "",
}: SelectWithinTokenBudgetArgumentsType<ItemType>): ItemType[] {
    assertMaxTokens("selectWithinTokenBudget", maxTokens);

    const texts = items.map((item) => toText(item));
    const chosen: ItemType[] = [];
    const chosenTexts: string[] = [];

    let first = 0;
    while (first < items.length) {
        // The items that fit one after another are found together, so a long
        // list is not counted again for every item of it.
        const end = findLastFit(first, items.length, (candidate) => {
            const tried = [...chosenTexts, ...texts.slice(first, candidate)];

            return countTokens(tried.join(separator)) <= maxTokens;
        });
        for (let index = first; index < end; index += 1) {
            chosen.push(items[index]!);
            chosenTexts.push(texts[index]!);
        }

        // The item at `end` does not fit, so it is skipped.
        first = end + 1;
    }

    return chosen;
}
