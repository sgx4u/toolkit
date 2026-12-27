import { describe, expect, it } from "vitest";
import { fuseRankings } from "./fuse-rankings.js";

describe("fuseRankings", () => {
    it("takes the item as its own key without by", () => {
        const rankings = [
            ["a", "b"],
            ["b", "c"],
        ];
        const fused = fuseRankings({ rankings });
        expect(fused.map(({ item }) => item)).toEqual(["b", "a", "c"]);
        expect(fused).toEqual(fuseRankings({ rankings, by: (id) => id }));
    });

    it("ranks an item that appears high in several lists first", () => {
        const result = fuseRankings({
            rankings: [
                [{ id: "a" }, { id: "b" }],
                [{ id: "b" }, { id: "c" }],
            ],
            by: "id",
        });

        expect(result.map((entry) => entry.item.id)).toEqual(["b", "a", "c"]);
        expect(result[0]?.score).toBeCloseTo(1 / 62 + 1 / 61);
        expect(result[1]?.score).toBeCloseTo(1 / 61);
        expect(result[2]?.score).toBeCloseTo(1 / 62);
    });

    it("counts a repeat inside one list once at its first rank", () => {
        const result = fuseRankings({
            rankings: [[{ id: "a" }, { id: "a" }, { id: "b" }]],
            by: "id",
        });

        expect(result.map((entry) => entry.item.id)).toEqual(["a", "b"]);
        expect(result[0]?.score).toBeCloseTo(1 / 61);
        expect(result[1]?.score).toBeCloseTo(1 / 63);
    });

    it("applies a weight per list", () => {
        const result = fuseRankings({
            rankings: [[{ id: "a" }], [{ id: "b" }]],
            by: "id",
            weights: [1, 3],
        });

        expect(result.map((entry) => entry.item.id)).toEqual(["b", "a"]);
        expect(result[0]?.score).toBeCloseTo(3 / 61);
    });

    it("adds the constant to the rank", () => {
        expect(
            fuseRankings({
                rankings: [["a", "b"]],
                by: (item) => item,
                constant: 0,
            }),
        ).toEqual([
            { item: "a", score: 1 },
            { item: "b", score: 0.5 },
        ]);
    });

    it.each([-1, -2, Number.NaN, Infinity])(
        "throws for a constant of %s",
        (constant) => {
            expect(() =>
                fuseRankings({
                    rankings: [["a", "b"]],
                    by: (item) => item,
                    constant,
                }),
            ).toThrow(
                new RangeError(
                    `fuseRankings: constant must be a finite number of at least 0, received ${constant}`,
                ),
            );
        },
    );

    it.each([Number.NaN, Infinity, -Infinity])(
        "throws for a weight of %s",
        (weight) => {
            expect(() =>
                fuseRankings({
                    rankings: [["a"], ["b"]],
                    by: (item) => item,
                    weights: [1, weight],
                }),
            ).toThrow(
                new RangeError(
                    `fuseRankings: weights must be finite numbers, received ${weight}`,
                ),
            );
        },
    );

    it("lowers the score of what a list with a negative weight holds", () => {
        expect(
            fuseRankings({
                rankings: [["a", "b"], ["a"]],
                by: (item) => item,
                weights: [1, -1],
            }),
        ).toEqual([
            { item: "b", score: 1 / 62 },
            { item: "a", score: 0 },
        ]);
    });

    it("keeps first-seen order when scores tie", () => {
        const result = fuseRankings({
            rankings: [[{ id: "a" }], [{ id: "b" }]],
            by: "id",
        });

        expect(result.map((entry) => entry.item.id)).toEqual(["a", "b"]);
    });

    it("returns an empty array when there is nothing to fuse", () => {
        expect(fuseRankings({ rankings: [], by: "id" })).toEqual([]);
        expect(fuseRankings({ rankings: [[]], by: "id" })).toEqual([]);
    });

    it("does not mutate the inputs", () => {
        const rankings = [[{ id: "a" }, { id: "b" }]];
        const copy = structuredClone(rankings);
        fuseRankings({ rankings, by: "id" });

        expect(rankings).toEqual(copy);
    });

    it("weighs a ranking without a weight as 1", () => {
        const rankings = [[{ id: "a" }], [{ id: "b" }]];

        expect(fuseRankings({ rankings, by: "id", weights: [3] })).toEqual(
            fuseRankings({ rankings, by: "id", weights: [3, 1] }),
        );
    });

    it("keeps first-seen order when the same ranks come in another order", () => {
        // a has ranks 1, 7, 2 and b has ranks 2, 1, 7.
        const fill = (name: string): string => `fill-${name}`;
        const result = fuseRankings({
            rankings: [
                ["a", "b"],
                ["b", ...["1", "2", "3", "4", "5"].map(fill), "a"],
                [fill("6"), "a", ...["7", "8", "9", "10"].map(fill), "b"],
            ],
            by: (word) => word,
        });

        expect(result.slice(0, 2).map((entry) => entry.item)).toEqual([
            "a",
            "b",
        ]);
        expect(result[0]?.score).toBe(result[1]?.score);
    });
});
