import type { LlmUsageType } from "../read-llm-response/read-llm-response.type.js";

/** The prices of one model, each for a million tokens, in one currency. */
export type LlmPricesType = {
    /** The price of input tokens that are neither read from nor written to a cache. */
    input: number;
    /** The price of output tokens, reasoning included. */
    output: number;
    /**
     * The price of input tokens read from a cache. Needed when the usage has
     * any.
     */
    cachedInput?: number;
    /**
     * The price of input tokens written to a cache. Needed when the usage has
     * any.
     */
    cacheWrite?: number;
};

/** Arguments of `calculateLlmCost`. */
export type CalculateLlmCostArgumentsType = {
    /**
     * The token counts of one reply, as `usage` of `readLlmResponse`:
     * `inputTokens` includes the cached and the cache-writing ones.
     */
    usage: LlmUsageType;
    /** The prices of the model that gave the reply. */
    prices: LlmPricesType;
};
