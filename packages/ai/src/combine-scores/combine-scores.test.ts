import { describe, expect, it } from "vitest";
import { combineScores } from "./combine-scores.js";

const by = (entry: { id: string }) => entry.id;

describe("combineScores", () => {
    it("scales each list and takes the weighted mean", () => {
        const meaning = [
            { id: "a", score: 0.9 },
            { id: "b", score: 0.1 },
        ];
        const words = [
            { id: "b", score: 12 },
            { id: "c", score: 2 },
        ];
        expect(
            combineScores({ lists: [meaning, words], by, weights: [3, 1] }),
        ).toEqual([
            { item: meaning[0], score: 0.75 },
            { item: meaning[1], score: 0.25 },
            { item: words[1], score: 0 },
        ]);
        expect(
            combineScores({ lists: [meaning, words], by }).map(
                ({ item, score }) => [item.id, score],
            ),
        ).toEqual([
            ["a", 0.5],
            ["b", 0.5],
            ["c", 0],
        ]);
    });

    it("counts equal scores as 1 and the best of a repeated key", () => {
        expect(
            combineScores({
                lists: [
                    [
                        { id: "a", score: 5 },
                        { id: "b", score: 5 },
                    ],
                ],
                by,
            }).map((entry) => entry.score),
        ).toEqual([1, 1]);
        expect(
            combineScores({
                lists: [
                    [
                        { id: "a", score: 1 },
                        { id: "b", score: 2 },
                        { id: "a", score: 3 },
                    ],
                ],
                by,
            }).map((entry) => [entry.item.id, entry.score]),
        ).toEqual([
            ["a", 1],
            ["b", 0],
        ]);
    });

    it("returns nothing for nothing", () => {
        expect(
            combineScores({
                lists: [] as { id: string; score: number }[][],
                by,
            }),
        ).toEqual([]);
        expect(
            combineScores({
                lists: [[] as { id: string; score: number }[]],
                by,
            }),
        ).toEqual([]);
    });

    it("does not change the entries", () => {
        const list = [
            { id: "a", score: 1 },
            { id: "a", score: 3 },
        ];
        combineScores({ lists: [list], by });
        expect(list.map((entry) => entry.score)).toEqual([1, 3]);
    });

    it("throws for a bad score or weights", () => {
        expect(() =>
            combineScores({ lists: [[{ id: "a", score: Number.NaN }]], by }),
        ).toThrow(
            new RangeError(
                "combineScores: score must be a finite number, received NaN",
            ),
        );
        expect(() =>
            combineScores({
                lists: [[] as { id: string; score: number }[]],
                by,
                weights: [1, 1],
            }),
        ).toThrow(RangeError);
    });

    it("never scores above 1 after rounding", () => {
        const list = [{ id: "a", score: 1 }];
        const [best] = combineScores({
            lists: [list, list, list],
            by,
            weights: [0.1, 0.4, 0.1],
        });
        expect(best!.score).toBe(1);
    });
});
