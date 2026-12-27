import { describe, expect, it } from "vitest";
import { getLongestCommonSuffix } from "./get-longest-common-suffix.js";

describe("getLongestCommonSuffix", () => {
    it("returns the shared trailing items in order", () => {
        expect(
            getLongestCommonSuffix({ first: [1, 2, 3], second: [9, 2, 3] }),
        ).toEqual([2, 3]);
    });

    it("returns an empty array when the last items differ", () => {
        expect(
            getLongestCommonSuffix({ first: [1, 2], second: [2, 1] }),
        ).toEqual([]);
    });

    it("returns an empty array when either side is empty", () => {
        expect(getLongestCommonSuffix({ first: [], second: [1] })).toEqual([]);
        expect(getLongestCommonSuffix({ first: [1], second: [] })).toEqual([]);
        expect(getLongestCommonSuffix({ first: [], second: [] })).toEqual([]);
    });

    it("returns the whole shorter array when it ends the longer one", () => {
        expect(
            getLongestCommonSuffix({ first: [2, 3], second: [1, 2, 3] }),
        ).toEqual([2, 3]);
        expect(
            getLongestCommonSuffix({ first: [1, 2, 3], second: [2, 3] }),
        ).toEqual([2, 3]);
    });

    it("returns everything for equal arrays, as a new array", () => {
        const first = [1, 2, 3];
        const suffix = getLongestCommonSuffix({ first, second: [1, 2, 3] });

        expect(suffix).toEqual([1, 2, 3]);
        expect(suffix).not.toBe(first);
    });

    it("does not match different objects with equal fields by default", () => {
        expect(
            getLongestCommonSuffix({ first: [{ id: 1 }], second: [{ id: 1 }] }),
        ).toEqual([]);
    });

    it("uses a custom equals and returns items from first", () => {
        const first = [{ id: 0 }, { id: 2, name: "b" }, { id: 3, name: "c" }];
        const second = [{ id: 9 }, { id: 2, name: "y" }, { id: 3, name: "z" }];

        expect(
            getLongestCommonSuffix({
                first,
                second,
                equals: ({ left, right }) => left.id === right.id,
            }),
        ).toEqual([
            { id: 2, name: "b" },
            { id: 3, name: "c" },
        ]);
    });

    it("passes the first item as left and the second as right", () => {
        const calls: [string, string][] = [];
        getLongestCommonSuffix({
            first: ["a"],
            second: ["b"],
            equals: ({ left, right }) => {
                calls.push([left, right]);
                return false;
            },
        });

        expect(calls).toEqual([["a", "b"]]);
    });

    it("does not mutate the inputs", () => {
        const first = [1, 2];
        const second = [3, 2];
        getLongestCommonSuffix({ first, second });

        expect(first).toEqual([1, 2]);
        expect(second).toEqual([3, 2]);
    });
});
