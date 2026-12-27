import { describe, expect, it } from "vitest";
import { sortBy } from "../sort-by/sort-by.js";
import { getTopItems } from "./get-top-items.js";

const people = [
    { name: "Cy", age: 30 },
    { name: "Ann", age: 25 },
    { name: "Bo", age: 30 },
    { name: "Di", age: 25 },
];

describe("getTopItems", () => {
    it("returns the highest items first by default", () => {
        expect(
            getTopItems({ array: [4, 1, 3, 2], keys: [(n) => n], count: 2 }),
        ).toEqual([4, 3]);
    });

    it("keeps ties in input order, as sortBy does", () => {
        expect(
            getTopItems({ array: people, keys: ["age"], count: 3 }).map(
                (person) => person.name,
            ),
        ).toEqual(
            sortBy({ array: people, keys: ["age"], direction: "descending" })
                .slice(0, 3)
                .map((person) => person.name),
        );
    });

    it("returns the lowest items for an ascending direction", () => {
        expect(
            getTopItems({
                array: people,
                keys: ["age"],
                count: 2,
                direction: "ascending",
            }).map((person) => person.name),
        ).toEqual(["Ann", "Di"]);
    });

    it("returns every item when count is at least the length", () => {
        expect(
            getTopItems({ array: [3, 1, 2], keys: [(n) => n], count: 10 }),
        ).toEqual([3, 2, 1]);
    });

    it("returns an empty array for an empty array", () => {
        expect(
            getTopItems({ array: [], keys: [(n: number) => n], count: 2 }),
        ).toEqual([]);
    });

    it("throws when count is not a positive integer", () => {
        expect(() =>
            getTopItems({ array: [1, 2], keys: [(n) => n], count: 0 }),
        ).toThrow("getTopItems: count must be a positive integer, received 0");
    });

    it("does not mutate the input", () => {
        const array = [3, 1, 2];
        getTopItems({ array, keys: [(n) => n], count: 2 });

        expect(array).toEqual([3, 1, 2]);
    });

    it("keeps the input order when there is no key", () => {
        expect(getTopItems({ array: [3, 1, 2], keys: [], count: 2 })).toEqual([
            3, 1,
        ]);
    });

    it("throws for an invalid locale, even for an empty array", () => {
        expect(() =>
            getTopItems({
                array: [] as string[],
                keys: [(text) => text],
                count: 1,
                locale: "not a locale",
            }),
        ).toThrow(RangeError);
    });

    it("calls each key function once per item", () => {
        let calls = 0;
        getTopItems({
            array: [3, 1, 2, 4],
            keys: [
                (n) => {
                    calls += 1;
                    return n;
                },
            ],
            count: 2,
        });

        expect(calls).toBe(4);
    });

    it("gives the start of a full sort, for every count of a shuffled list", () => {
        // A prime step shuffles the numbers, and 97 makes them repeat.
        const array = Array.from({ length: 211 }, (_, index) => ({
            id: index,
            n: (index * 7919) % 97,
        }));
        const sorted = [...array].sort(
            (left, right) => right.n - left.n || left.id - right.id,
        );

        for (const count of [1, 2, 3, 10, 100, 211, 500]) {
            expect(getTopItems({ array, keys: ["n"], count })).toEqual(
                sorted.slice(0, count),
            );
        }
    });
});
