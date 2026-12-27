import { describe, expect, it } from "vitest";
import { batchByTokens } from "./batch-by-tokens.js";

const countChars = (text: string): number => text.length;

describe("batchByTokens", () => {
    it("groups items that fit and starts a new batch when the next does not", () => {
        expect(
            batchByTokens({
                items: ["alpha", "b", "gamma"],
                maxTokens: 6,
                countTokens: countChars,
                toText: (item) => item,
            }),
        ).toEqual([["alpha", "b"], ["gamma"]]);
    });

    it("returns one batch when every item fits together", () => {
        expect(
            batchByTokens({
                items: ["aa", "bb"],
                maxTokens: 4,
                countTokens: countChars,
                toText: (item) => item,
            }),
        ).toEqual([["aa", "bb"]]);
    });

    it("returns an empty list for no items", () => {
        expect(
            batchByTokens({
                items: [],
                maxTokens: 4,
                toText: (item: string) => item,
            }),
        ).toEqual([]);
    });

    it("keeps an item whose count equals maxTokens as its own batch", () => {
        expect(
            batchByTokens({
                items: ["aa", "bbbb", "c"],
                maxTokens: 4,
                countTokens: countChars,
                toText: (item) => item,
            }),
        ).toEqual([["aa"], ["bbbb"], ["c"]]);
    });

    it("starts a new batch when maxItems is reached", () => {
        expect(
            batchByTokens({
                items: ["aa", "bb", "cc"],
                maxTokens: 10,
                maxItems: 2,
                countTokens: countChars,
                toText: (item) => item,
            }),
        ).toEqual([["aa", "bb"], ["cc"]]);
    });

    it("returns the same item objects", () => {
        const items = [{ text: "aa" }, { text: "bb" }, { text: "cccc" }];
        const batches = batchByTokens({
            items,
            maxTokens: 4,
            countTokens: countChars,
            toText: (item) => item.text,
        });

        expect(batches[0]![0]).toBe(items[0]);
        expect(batches[0]![1]).toBe(items[1]);
        expect(batches[1]![0]).toBe(items[2]);
    });

    it("counts each item once", () => {
        let calls = 0;
        const countTokens = (text: string): number => {
            calls += 1;

            return text.length;
        };

        batchByTokens({
            items: ["aa", "bb", "cccc"],
            maxTokens: 4,
            countTokens,
            toText: (item) => item,
        });

        expect(calls).toBe(3);
    });

    it("uses toText for objects", () => {
        const items = [{ body: "aa" }, { body: "bbb" }, { body: "c" }];

        expect(
            batchByTokens({
                items,
                maxTokens: 5,
                countTokens: countChars,
                toText: (item) => item.body,
            }),
        ).toEqual([[items[0], items[1]], [items[2]]]);
    });

    it("throws a RangeError for a bad maxTokens", () => {
        expect(() =>
            batchByTokens({
                items: ["a"],
                maxTokens: 0,
                toText: (item) => item,
            }),
        ).toThrow(
            new RangeError(
                "batchByTokens: maxTokens must be a positive integer, received 0",
            ),
        );
    });

    it("throws a RangeError for a bad maxItems", () => {
        expect(() =>
            batchByTokens({
                items: ["a"],
                maxTokens: 4,
                maxItems: 0,
                toText: (item) => item,
            }),
        ).toThrow(
            new RangeError(
                "batchByTokens: maxItems must be a positive integer, received 0",
            ),
        );
    });

    it("throws when one item counts more than maxTokens, naming its index", () => {
        expect(() =>
            batchByTokens({
                items: ["aa", "bbbbb", "c"],
                maxTokens: 4,
                countTokens: countChars,
                toText: (item) => item,
            }),
        ).toThrow(
            new RangeError(
                "batchByTokens: maxTokens must be at least the token count of the item at index 1, received 4",
            ),
        );
    });

    it("does not change its arguments", () => {
        const items = Object.freeze(["aa", "bb"]);
        const options = Object.freeze({
            items,
            maxTokens: 4,
            countTokens: countChars,
            toText: (item: string) => item,
        });

        expect(batchByTokens(options)).toEqual([["aa", "bb"]]);
        expect(items).toEqual(["aa", "bb"]);
    });

    it("matches a brute-force pack on random lists", () => {
        for (let seed = 1; seed <= 50; seed += 1) {
            const items = randomItems(seed);
            const maxTokens = 4 + (seed % 7);
            const maxItems = 1 + (seed % 4);
            let batches: string[][];
            try {
                batches = batchByTokens({
                    items,
                    maxTokens,
                    maxItems,
                    countTokens: countChars,
                    toText: (item) => item,
                });
            } catch (error) {
                expect(error).toBeInstanceOf(RangeError);
                expect(items.some((item) => item.length > maxTokens)).toBe(
                    true,
                );
                continue;
            }

            expect(batches).toEqual(pack(items, maxTokens, maxItems));
            expect(batches.flat()).toEqual(items);
            for (const batch of batches) {
                expect(batch.length).toBeGreaterThan(0);
                expect(batch.length).toBeLessThanOrEqual(maxItems);
                expect(
                    batch.reduce((sum, item) => sum + item.length, 0),
                ).toBeLessThanOrEqual(maxTokens);
            }
        }
    });

    it("packs a long list in reasonable time", () => {
        const items = Array.from({ length: 20_000 }, (_, index) =>
            "x".repeat(1 + (index % 5)),
        );
        const started = Date.now();
        const batches = batchByTokens({
            items,
            maxTokens: 20,
            maxItems: 8,
            countTokens: countChars,
            toText: (item) => item,
        });
        expect(batches.flat()).toHaveLength(20_000);
        expect(Date.now() - started).toBeLessThan(2000);
    });
});

/** Builds a list of short strings from a seed. */
function randomItems(seed: number): string[] {
    let state = seed >>> 0;
    const next = (): number => {
        state = (state * 1664525 + 1013904223) >>> 0;

        return state;
    };
    const items: string[] = [];
    const count = 2 + (next() % 8);
    for (let index = 0; index < count; index += 1) {
        items.push("x".repeat(1 + (next() % 6)));
    }

    return items;
}

/** Packs items greedily, counting each string's length. */
function pack(
    items: string[],
    maxTokens: number,
    maxItems: number,
): string[][] {
    const batches: string[][] = [];
    let current: string[] = [];
    let tokens = 0;
    for (const item of items) {
        if (item.length > maxTokens) {
            throw new RangeError("too big");
        }
        if (
            current.length > 0 &&
            (tokens + item.length > maxTokens || current.length >= maxItems)
        ) {
            batches.push(current);
            current = [];
            tokens = 0;
        }
        current.push(item);
        tokens += item.length;
    }
    if (current.length > 0) batches.push(current);

    return batches;
}
