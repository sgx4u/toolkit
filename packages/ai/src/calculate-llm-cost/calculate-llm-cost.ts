import type { CalculateLlmCostArgumentsType } from "./calculate-llm-cost.type.js";

/** The number of tokens a price is for. */
const tokensPerPrice = 1_000_000;

/**
 * Calculates what one reply of a model cost, from its token usage and the
 * prices you give.
 *
 * Each input token is priced once: the ones read from a cache at
 * `cachedInput`, the ones written to a cache at `cacheWrite` and the rest at
 * `input`. Reasoning tokens are part of the output tokens and are not added
 * again. The result is in the currency of the prices and is not rounded, so it
 * is a floating-point number that can be far below one cent.
 *
 * The result is `undefined` when the usage has cached or cache-writing tokens
 * and their price is missing: no other price is used instead. Give `0` for
 * tokens that are free.
 *
 * No price list is built in. For a model that charges more for a long prompt,
 * choose the prices by `usage.inputTokens`. The usage has one count for all
 * cache writes, so different prices for cache lifetimes, such as Anthropic's
 * 5-minute and 1-hour writes, are not told apart, and neither are prices for
 * audio or image tokens. Anthropic advisor calls and declined fallback attempts
 * run on other models and are not in the usage. Charges that are not for
 * tokens, such as a fee for each web search, are not included.
 *
 * @example
 * calculateLlmCost({
 *     usage: { inputTokens: 10_000, cachedInputTokens: 8_000, cacheWriteTokens: 0, outputTokens: 500, reasoningTokens: 200 },
 *     prices: { input: 2, cachedInput: 0.5, output: 8 },
 * })
 * // 0.012
 * @example
 * calculateLlmCost({
 *     usage: { inputTokens: 100, cachedInputTokens: 100, cacheWriteTokens: 0, outputTokens: 0, reasoningTokens: 0 },
 *     prices: { input: 2, output: 8 },
 * })
 * // undefined
 * @see {@link readLlmResponse} Gives the usage of a reply.
 * @see {@link collectLlmStream} Gives the usage of a streamed reply.
 */
export function calculateLlmCost({
    usage,
    prices,
}: CalculateLlmCostArgumentsType): number | undefined {
    const { inputTokens, cachedInputTokens, cacheWriteTokens, outputTokens } =
        usage;
    const { input, output, cachedInput, cacheWrite } = prices;
    if (cachedInputTokens > 0 && cachedInput === undefined) return undefined;
    if (cacheWriteTokens > 0 && cacheWrite === undefined) return undefined;

    const plainTokens = inputTokens - cachedInputTokens - cacheWriteTokens;

    return (
        (plainTokens * input +
            cachedInputTokens * (cachedInput ?? 0) +
            cacheWriteTokens * (cacheWrite ?? 0) +
            outputTokens * output) /
        tokensPerPrice
    );
}
