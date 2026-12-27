import { describe, expect, it } from "vitest";
import { selectWithinTokenBudget } from "./select-within-token-budget.js";

const countChars = (text: string): number => text.length;

describe("selectWithinTokenBudget", () => {
    it("keeps ranked items that fit and skips one that does not", () => {
        expect(
            selectWithinTokenBudget({
                items: ["aaaa", "bb", "c", "dddddd"],
                maxTokens: 6,
                countTokens: countChars,
                toText: (item) => item,
            }),
        ).toEqual(["aaaa", "bb"]);
    });

    it("counts a separator between items", () => {
        expect(
            selectWithinTokenBudget({
                items: ["aa", "bb", "c"],
                maxTokens: 5,
                countTokens: countChars,
                toText: (item) => item,
                separator: "|",
            }),
        ).toEqual(["aa", "bb"]);
    });

    it("returns an empty list for no items", () => {
        expect(
            selectWithinTokenBudget({
                items: [],
                maxTokens: 4,
                toText: (item: string) => item,
            }),
        ).toEqual([]);
    });

    it("skips a first item that does not fit and keeps a later one", () => {
        expect(
            selectWithinTokenBudget({
                items: ["abcdef", "xy"],
                maxTokens: 3,
                countTokens: countChars,
                toText: (item) => item,
            }),
        ).toEqual(["xy"]);
    });

    it("throws a RangeError for a bad maxTokens", () => {
        expect(() =>
            selectWithinTokenBudget({
                items: ["a"],
                maxTokens: 0,
                toText: (item) => item,
            }),
        ).toThrow(
            new RangeError(
                "selectWithinTokenBudget: maxTokens must be a positive integer, received 0",
            ),
        );
    });

    it("counts a long list that fits with few calls", () => {
        let calls = 0;
        const items = Array.from({ length: 1000 }, () => "x");

        expect(
            selectWithinTokenBudget({
                items,
                maxTokens: 2000,
                countTokens: (text) => {
                    calls += 1;

                    return text.length;
                },
                toText: (item) => item,
            }),
        ).toEqual(items);
        expect(calls).toBeLessThan(30);
    });

    it("matches a brute-force greedy walk on random lists", () => {
        for (let seed = 1; seed <= 50; seed += 1) {
            const items = randomItems(seed);
            const maxTokens = 4 + (seed % 9);
            const chosen = selectWithinTokenBudget({
                items,
                maxTokens,
                countTokens: countChars,
                toText: (item) => item,
                separator: ",",
            });
            expect(chosen).toEqual(greedy(items, maxTokens));
            const joined = chosen.join(",");
            if (chosen.length > 0) {
                expect(countChars(joined)).toBeLessThanOrEqual(maxTokens);
            }
        }
    });
});

/** Builds a ranked list from a seed. */
function randomItems(seed: number): string[] {
    let state = seed;
    const next = (): number => {
        state = (state * 1103515245 + 12345) >>> 0;

        return state;
    };
    const items: string[] = [];
    const count = 2 + (next() % 6);
    for (let index = 0; index < count; index += 1) {
        items.push("x".repeat(1 + (next() % 6)));
    }

    return items;
}

/** The same greedy choice, written independently. */
function greedy(items: string[], maxTokens: number): string[] {
    const chosen: string[] = [];
    for (const item of items) {
        const candidate = [...chosen, item].join(",");
        if (candidate.length <= maxTokens) chosen.push(item);
    }

    return chosen;
}
