import { describe, expect, it } from "vitest";
import { getRankingQuality } from "./get-ranking-quality.js";

/** The discounted gain of one hit of grade 1 at `rank`. */
function discounted(rank: number): number {
    return 1 / Math.log2(rank + 1);
}

describe("getRankingQuality", () => {
    it("measures a hand-computed ranking cut at k", () => {
        const quality = getRankingQuality({
            ranking: ["a", "b", "c", "d"],
            relevant: ["b", "d", "e"],
            k: 3,
        });
        expect(quality?.precision).toBeCloseTo(1 / 3, 10);
        expect(quality?.recall).toBeCloseTo(1 / 3, 10);
        expect(quality?.reciprocalRank).toBe(0.5);
        expect(quality?.ndcg).toBeCloseTo(
            discounted(2) / (discounted(1) + discounted(2) + discounted(3)),
            10,
        );
    });

    it("measures the whole ranking without k", () => {
        const quality = getRankingQuality({
            ranking: ["a", "b", "c", "d"],
            relevant: ["b", "d"],
        });
        expect(quality?.precision).toBe(0.5);
        expect(quality?.recall).toBe(1);
        expect(quality?.ndcg).toBeCloseTo(
            (discounted(2) + discounted(4)) / (discounted(1) + discounted(2)),
            10,
        );
    });

    it("gives exactly 1 for the best order, with grades", () => {
        expect(
            getRankingQuality({
                ranking: ["a", "b", "c"],
                relevant: new Map([
                    ["c", 1],
                    ["a", 3],
                    ["b", 2],
                ]),
            }),
        ).toEqual({ precision: 1, recall: 1, reciprocalRank: 1, ndcg: 1 });
    });

    it("weighs a higher grade more and skips a grade of 0 or less", () => {
        const relevant = new Map([
            ["good", 3],
            ["fair", 1],
            ["bad", 0],
            ["worse", -1],
            ["odd", Number.NaN],
            ["huge", Infinity],
        ]);
        const quality = getRankingQuality({
            ranking: ["fair", "good", "bad", "odd"],
            relevant,
        });
        expect(quality?.precision).toBe(0.5);
        expect(quality?.recall).toBe(1);
        expect(quality?.ndcg).toBeCloseTo(
            (discounted(1) + 3 * discounted(2)) /
                (3 * discounted(1) + discounted(2)),
            10,
        );
    });

    it("cuts the best order to k", () => {
        expect(
            getRankingQuality({
                ranking: ["a"],
                relevant: ["a", "b"],
                k: 1,
            }),
        ).toEqual({
            precision: 1,
            recall: 0.5,
            reciprocalRank: 1,
            ndcg: 1,
        });
    });

    it("divides precision by k when the ranking is shorter", () => {
        expect(
            getRankingQuality({ ranking: ["a"], relevant: ["a"], k: 4 })
                ?.precision,
        ).toBe(0.25);
    });

    it("counts a repeated key once and keeps its place", () => {
        const quality = getRankingQuality({
            ranking: ["a", "a", "b"],
            relevant: ["a", "b", "b"],
        });
        expect(quality?.precision).toBeCloseTo(2 / 3, 10);
        expect(quality?.recall).toBe(1);
        expect(quality?.ndcg).toBeCloseTo(
            (discounted(1) + discounted(3)) / (discounted(1) + discounted(2)),
            10,
        );
    });

    it("reads keys with a property or a function", () => {
        const ranking = [{ id: 7 }, { id: 8 }];
        expect(
            getRankingQuality({ ranking, relevant: [8], by: "id" })
                ?.reciprocalRank,
        ).toBe(0.5);
        expect(
            getRankingQuality({
                ranking,
                relevant: ["8"],
                by: (item) => String(item.id),
            })?.reciprocalRank,
        ).toBe(0.5);
        expect(
            getRankingQuality({ ranking, relevant: ["8"], by: "id" })?.recall,
        ).toBe(0);
    });

    it("gives zeros when nothing relevant is returned", () => {
        const zeros = {
            precision: 0,
            recall: 0,
            reciprocalRank: 0,
            ndcg: 0,
        };
        expect(getRankingQuality({ ranking: [], relevant: ["a"] })).toEqual(
            zeros,
        );
        expect(getRankingQuality({ ranking: ["b"], relevant: ["a"] })).toEqual(
            zeros,
        );
    });

    it("cuts a fraction of k and takes an infinite k as the whole", () => {
        const measure = (k: number) =>
            getRankingQuality({ ranking: ["a", "b"], relevant: ["b"], k });
        expect(measure(1.9)?.recall).toBe(0);
        expect(measure(Infinity)?.recall).toBe(1);
        expect(measure(Infinity)?.precision).toBe(0.5);
    });

    it.each([[["a", "x"]], [["a"]], [[]]])(
        "measures %j with an infinite k as without k",
        (ranking) => {
            const relevant = ["a", "b", "c"];
            expect(
                getRankingQuality({ ranking, relevant, k: Infinity }),
            ).toStrictEqual(getRankingQuality({ ranking, relevant }));
        },
    );

    it("has no answer without a relevant key or a place to measure", () => {
        const ranking = ["a"];
        expect(getRankingQuality({ ranking, relevant: [] })).toBeUndefined();
        expect(
            getRankingQuality({ ranking, relevant: new Map([["a", 0]]) }),
        ).toBeUndefined();
        for (const k of [0, -1, 0.5, Number.NaN]) {
            expect(
                getRankingQuality({ ranking, relevant: ["a"], k }),
            ).toBeUndefined();
        }
    });
});
