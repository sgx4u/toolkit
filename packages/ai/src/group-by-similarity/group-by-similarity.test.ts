import { getCosineSimilarity } from "@sgx4u/search";
import { describe, expect, it } from "vitest";
import { randomVectors } from "../utils/random-vectors.util.js";
import { groupBySimilarity } from "./group-by-similarity.js";

const getVector = (vector: number[]) => vector;

describe("groupBySimilarity", () => {
    it("groups the alike and keeps the rest apart", () => {
        expect(
            groupBySimilarity({
                items: [
                    [1, 0],
                    [0, 1],
                    [1, 0.1],
                ],
                getVector,
                minimumScore: 0.9,
            }),
        ).toEqual({
            groups: [
                [
                    [1, 0],
                    [1, 0.1],
                ],
            ],
            ungrouped: [[0, 1]],
        });
    });

    it("puts the central item first and the largest group first", () => {
        const { groups } = groupBySimilarity({
            items: [
                [0, 1],
                [0, 1],
                [1, -0.3],
                [1, 0],
                [1, 0.3],
            ],
            getVector,
            minimumScore: 0.95,
        });
        expect(groups).toEqual([
            [
                [1, 0],
                [1, -0.3],
                [1, 0.3],
            ],
            [
                [0, 1],
                [0, 1],
            ],
        ]);
    });

    it("keeps its promises on random vectors", () => {
        const items = randomVectors(40, 200, 3);
        const options = {
            items,
            getVector,
            minimumScore: 0.8,
            minimumSize: 3,
        };
        const { groups, ungrouped } = groupBySimilarity(options);
        expect(groupBySimilarity(options)).toEqual({ groups, ungrouped });
        expect(groups.flat().length + ungrouped.length).toBe(200);
        expect(new Set([...groups.flat(), ...ungrouped]).size).toBe(200);
        for (const [centre, ...rest] of groups) {
            expect(rest.length).toBeGreaterThanOrEqual(2);
            for (const member of rest) {
                expect(
                    getCosineSimilarity({ first: centre!, second: member }),
                ).toBeGreaterThanOrEqual(0.8 - 1e-9);
            }
        }
    });

    it("takes groups of one and no items", () => {
        expect(
            groupBySimilarity({
                items: [[0]],
                getVector,
                minimumScore: 0.5,
                minimumSize: 1,
            }),
        ).toEqual({ groups: [[[0]]], ungrouped: [] });
        expect(
            groupBySimilarity({ items: [], getVector, minimumScore: 0.5 }),
        ).toEqual({ groups: [], ungrouped: [] });
    });

    it.each([
        [{ minimumScore: Number.NaN }],
        [{ minimumScore: 0.5, minimumSize: 0 }],
        [{ minimumScore: 0.5, items: [[1], [1, 2]] }],
    ])("throws for %o", (options) => {
        expect(() =>
            groupBySimilarity({ items: [[1]], getVector, ...options }),
        ).toThrow(RangeError);
    });

    it("groups every exact copy at a minimumScore of 1", () => {
        const vectors = randomVectors(384, 200, 7);
        const { groups, ungrouped } = groupBySimilarity({
            items: [...vectors, ...vectors.map((vector) => [...vector])],
            getVector: (vector) => vector,
            minimumScore: 1,
        });
        expect(groups).toHaveLength(200);
        expect(ungrouped).toEqual([]);
    });
});
