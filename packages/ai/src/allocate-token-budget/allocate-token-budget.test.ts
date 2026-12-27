import { describe, expect, it } from "vitest";
import { allocateTokenBudget } from "./allocate-token-budget.js";

describe("allocateTokenBudget", () => {
    it("serves the highest priority first", () => {
        expect(
            allocateTokenBudget({
                maxTokens: 1000,
                sections: {
                    system: { tokens: 200, priority: 2 },
                    history: { tokens: 5000 },
                    documents: { tokens: 300, priority: 1 },
                },
            }),
        ).toEqual({ system: 200, history: 500, documents: 300 });
    });

    it("applies the limits and drops what gets too little", () => {
        expect(
            allocateTokenBudget({
                maxTokens: 100,
                sections: {
                    a: { tokens: 500, maxTokens: 60 },
                    b: { tokens: 100, minTokens: 50 },
                    c: { tokens: 30 },
                    d: { tokens: 20, minTokens: 40 },
                },
            }),
        ).toEqual({ a: 60, b: 0, c: 30, d: 0 });
        expect(
            allocateTokenBudget({
                maxTokens: 30,
                sections: { a: { tokens: 20, minTokens: 40 } },
            }),
        ).toEqual({ a: 20 });
        expect(
            allocateTokenBudget({
                maxTokens: 0,
                sections: { a: { tokens: 1 } },
            }),
        ).toEqual({ a: 0 });
    });

    it.each([
        [{ maxTokens: -1, sections: {} }, "maxTokens"],
        [{ maxTokens: 1, sections: { a: { tokens: NaN } } }, "a.tokens"],
        [
            { maxTokens: 1, sections: { a: { tokens: 1, priority: NaN } } },
            "a.priority",
        ],
        [
            { maxTokens: 1, sections: { a: { tokens: 1, maxTokens: 1.5 } } },
            "a.maxTokens",
        ],
    ])("throws for %j", (input, argument) => {
        expect(() => allocateTokenBudget(input as never)).toThrow(argument);
    });
});

describe("allocateTokenBudget with a minimum above the maximum", () => {
    it("throws", () => {
        expect(() =>
            allocateTokenBudget({
                maxTokens: 500,
                sections: { a: { tokens: 200, minTokens: 100, maxTokens: 50 } },
            }),
        ).toThrow("sections.a.minTokens");
    });
});
