import { describe, expect, it } from "vitest";
import { chunkByWeight } from "./chunk-by-weight.js";

/** The weight of a text: its number of characters. */
const readLength = (text: string): number => text.length;

describe("chunkByWeight", () => {
    it("starts a new group when the next item would pass the limit", () => {
        expect(
            chunkByWeight({
                array: ["aa", "bbb", "c", "dddd"],
                weight: readLength,
                maximumWeight: 5,
            }),
        ).toEqual([
            ["aa", "bbb"],
            ["c", "dddd"],
        ]);
    });

    it("reads the weight from a property", () => {
        const array = [{ bytes: 60 }, { bytes: 50 }, { bytes: 40 }];

        expect(
            chunkByWeight({ array, weight: "bytes", maximumWeight: 100 }),
        ).toEqual([[{ bytes: 60 }], [{ bytes: 50 }, { bytes: 40 }]]);
    });

    it("also limits the number of items", () => {
        expect(
            chunkByWeight({
                array: [1, 1, 1, 1, 1],
                weight: (item) => item,
                maximumWeight: 100,
                maximumSize: 2,
            }),
        ).toEqual([[1, 1], [1, 1], [1]]);
    });

    it("keeps an item that weighs exactly the limit", () => {
        expect(
            chunkByWeight({
                array: [5, 5, 0],
                weight: (item) => item,
                maximumWeight: 5,
            }),
        ).toEqual([[5], [5, 0]]);
    });

    it("keeps the order and every item, with no group over the limit", () => {
        const array = Array.from({ length: 200 }, (_, index) => index % 17);
        const groups = chunkByWeight({
            array,
            weight: (item) => item,
            maximumWeight: 40,
            maximumSize: 6,
        });

        expect(groups.flat()).toEqual(array);
        for (const group of groups) {
            expect(group.length).toBeLessThanOrEqual(6);
            expect(
                group.reduce((sum, item) => sum + item, 0),
            ).toBeLessThanOrEqual(40);
        }
    });

    it("returns no groups for an empty array and does not mutate the input", () => {
        const array: number[] = [3, 4];

        expect(
            chunkByWeight({ array: [], weight: readLength, maximumWeight: 1 }),
        ).toEqual([]);
        chunkByWeight({ array, weight: (item) => item, maximumWeight: 9 });
        expect(array).toEqual([3, 4]);
    });

    it("throws for an item that is heavier than the limit", () => {
        expect(() =>
            chunkByWeight({
                array: ["a", "abcdef"],
                weight: readLength,
                maximumWeight: 5,
            }),
        ).toThrow(
            new RangeError(
                "chunkByWeight: weight of item 1 must be a number from 0 to 5, received 6",
            ),
        );
    });

    it.each([-1, Number.NaN])("throws for an item that weighs %s", (value) => {
        expect(() =>
            chunkByWeight({
                array: [value],
                weight: (item) => item,
                maximumWeight: 5,
            }),
        ).toThrow(RangeError);
    });

    it.each([0, -1, Number.NaN])(
        "throws for a maximumWeight of %s",
        (maximumWeight) => {
            expect(() =>
                chunkByWeight({
                    array: ["a"],
                    weight: readLength,
                    maximumWeight,
                }),
            ).toThrow(
                new RangeError(
                    `chunkByWeight: maximumWeight must be a number above 0, received ${maximumWeight}`,
                ),
            );
        },
    );

    it.each([0, 1.5])("throws for a maximumSize of %s", (maximumSize) => {
        expect(() =>
            chunkByWeight({
                array: ["a"],
                weight: readLength,
                maximumWeight: 5,
                maximumSize,
            }),
        ).toThrow(
            new RangeError(
                `chunkByWeight: maximumSize must be a positive integer, received ${maximumSize}`,
            ),
        );
    });
});
