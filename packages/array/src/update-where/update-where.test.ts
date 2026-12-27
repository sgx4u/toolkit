import { describe, expect, it, vi } from "vitest";
import { updateWhere } from "./update-where.js";

/** Whether a number is even. */
const isEven = (item: number): boolean => item % 2 === 0;

/** Multiplies a number by ten. */
const timesTen = (item: number): number => item * 10;

describe("updateWhere", () => {
    it("updates only the first match by default", () => {
        expect(
            updateWhere({
                array: [1, 2, 3, 4],
                predicate: isEven,
                updater: timesTen,
            }),
        ).toEqual([1, 20, 3, 4]);
    });

    it("updates every match when all is true", () => {
        expect(
            updateWhere({
                array: [1, 2, 3, 4],
                predicate: isEven,
                updater: timesTen,
                all: true,
            }),
        ).toEqual([1, 20, 3, 40]);
    });

    it("updates only the first match when all is false", () => {
        expect(
            updateWhere({
                array: [2, 4],
                predicate: isEven,
                updater: timesTen,
                all: false,
            }),
        ).toEqual([20, 4]);
    });

    it("passes the item, index and source array", () => {
        const predicate = vi.fn((item: number) => item === 2);
        const updater = vi.fn((item: number) => item + 1);
        const array = [1, 2];

        updateWhere({ array, predicate, updater });

        expect(predicate).toHaveBeenNthCalledWith(1, 1, 0, array);
        expect(predicate).toHaveBeenNthCalledWith(2, 2, 1, array);
        expect(updater).toHaveBeenCalledExactlyOnceWith(2, 1);
    });

    it("stops calling the predicate after the first match", () => {
        const predicate = vi.fn(isEven);

        updateWhere({ array: [2, 4, 6], predicate, updater: timesTen });

        expect(predicate).toHaveBeenCalledTimes(1);
    });

    it("returns an equal copy when nothing matches", () => {
        const array = [1, 3];
        const result = updateWhere({
            array,
            predicate: isEven,
            updater: timesTen,
            all: true,
        });

        expect(result).toEqual([1, 3]);
        expect(result).not.toBe(array);
    });

    it("returns an empty array for an empty array", () => {
        expect(
            updateWhere({ array: [], predicate: isEven, updater: timesTen }),
        ).toEqual([]);
    });

    it("does not mutate the input", () => {
        const array = [1, 2, 3, 4];
        updateWhere({ array, predicate: isEven, updater: timesTen, all: true });

        expect(array).toEqual([1, 2, 3, 4]);
    });

    it("shows the original array and items to every call when all is true", () => {
        const array = [{ value: 2 }, { value: 4 }];
        const seen: number[] = [];
        const result = updateWhere({
            array,
            predicate: (item, _index, source) => {
                seen.push(item.value);
                return source === array;
            },
            updater: (item) => {
                const updated = { value: item.value * 10 };
                item.value += 1;
                return updated;
            },
            all: true,
        });

        expect(seen).toEqual([2, 4]);
        expect(result).toEqual([{ value: 20 }, { value: 40 }]);
    });
});
