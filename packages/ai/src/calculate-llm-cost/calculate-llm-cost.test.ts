import { describe, expect, it } from "vitest";
import { calculateLlmCost } from "./calculate-llm-cost.js";
import type { LlmUsageType } from "../read-llm-response/read-llm-response.type.js";

const usage = (fields: Partial<LlmUsageType> = {}): LlmUsageType => ({
    inputTokens: 10_000,
    cachedInputTokens: 0,
    cacheWriteTokens: 0,
    outputTokens: 500,
    reasoningTokens: 0,
    ...fields,
});
const prices = { input: 2, output: 8 };

describe("calculateLlmCost", () => {
    it("prices input and output per million tokens", () => {
        expect(calculateLlmCost({ usage: usage(), prices })).toBeCloseTo(0.024);
    });

    it("prices each input token once", () => {
        const cost = calculateLlmCost({
            usage: usage({ cachedInputTokens: 6000, cacheWriteTokens: 3000 }),
            prices: { ...prices, cachedInput: 0.5, cacheWrite: 2.5 },
        });

        expect(cost).toBeCloseTo((1000 * 2 + 3000 + 7500 + 4000) / 1e6, 12);
    });

    it("does not add the reasoning tokens to the output ones", () => {
        const reasoning = usage({ reasoningTokens: 400 });

        expect(calculateLlmCost({ usage: reasoning, prices })).toBe(
            calculateLlmCost({ usage: usage(), prices }),
        );
    });

    it("does not round a cost below one cent", () => {
        const small = usage({ inputTokens: 3, outputTokens: 1 });

        expect(calculateLlmCost({ usage: small, prices })).toBeCloseTo(
            0.000014,
            12,
        );
    });

    it.each(["cachedInputTokens", "cacheWriteTokens"] as const)(
        "gives undefined when %s have no price",
        (field) => {
            const cached = usage({ [field]: 1 });

            expect(calculateLlmCost({ usage: cached, prices })).toBeUndefined();
        },
    );

    it("takes a price of 0 as free", () => {
        const cost = calculateLlmCost({
            usage: usage({ cachedInputTokens: 10_000, outputTokens: 0 }),
            prices: { ...prices, cachedInput: 0 },
        });

        expect(cost).toBe(0);
    });
});
