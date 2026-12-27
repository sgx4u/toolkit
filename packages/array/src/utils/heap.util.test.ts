import { describe, expect, it } from "vitest";
import { pushHeapEntry, replaceFirstHeapEntry } from "./heap.util.js";

/** Orders numbers from smallest to largest. */
const ascending = (left: number, right: number): number => left - right;

describe("pushHeapEntry", () => {
    it("keeps the smallest entry first", () => {
        const heap: number[] = [];
        const firstEntries = [5, 3, 8, 3, 1, 9].map((entry) => {
            pushHeapEntry(heap, entry, ascending);

            return heap[0];
        });

        expect(firstEntries).toEqual([5, 3, 3, 3, 1, 1]);
        expect([...heap].sort(ascending)).toEqual([1, 3, 3, 5, 8, 9]);
    });
});

describe("replaceFirstHeapEntry", () => {
    it("brings the next smallest entry first, at every size", () => {
        for (let size = 1; size <= 9; size += 1) {
            const heap = Array.from({ length: size }, (_, index) => index);
            const taken = heap.map(() => {
                const first = heap[0];
                replaceFirstHeapEntry(heap, 100, ascending);

                return first;
            });

            expect(taken).toEqual(
                Array.from({ length: size }, (_, index) => index),
            );
            expect(heap).toEqual(Array.from({ length: size }, () => 100));
        }
    });

    it("keeps the new entry first when it is the smallest", () => {
        const heap = [2, 5, 4];
        replaceFirstHeapEntry(heap, 1, ascending);

        expect(heap).toEqual([1, 5, 4]);
    });
});
