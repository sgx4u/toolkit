import { describe, expect, it } from "vitest";
import { getLongestCommonPrefix } from "./get-longest-common-prefix.js";

describe("getLongestCommonPrefix", () => {
    it("returns the shared leading items", () => {
        expect(
            getLongestCommonPrefix({ first: [1, 2, 3], second: [1, 2, 9] }),
        ).toEqual([1, 2]);
    });

    it("returns an empty array when the first items differ", () => {
        expect(
            getLongestCommonPrefix({ first: [1, 2], second: [2, 1] }),
        ).toEqual([]);
    });

    it("returns an empty array when either side is empty", () => {
        expect(getLongestCommonPrefix({ first: [], second: [1] })).toEqual([]);
        expect(getLongestCommonPrefix({ first: [1], second: [] })).toEqual([]);
        expect(getLongestCommonPrefix({ first: [], second: [] })).toEqual([]);
    });

    it("returns the whole shorter array when it leads the longer one", () => {
        expect(
            getLongestCommonPrefix({ first: [1, 2], second: [1, 2, 3] }),
        ).toEqual([1, 2]);
        expect(
            getLongestCommonPrefix({ first: [1, 2, 3], second: [1, 2] }),
        ).toEqual([1, 2]);
    });

    it("returns everything for equal arrays, as a new array", () => {
        const first = [1, 2, 3];
        const prefix = getLongestCommonPrefix({ first, second: [1, 2, 3] });

        expect(prefix).toEqual([1, 2, 3]);
        expect(prefix).not.toBe(first);
    });

    it("does not match different objects with equal fields by default", () => {
        expect(
            getLongestCommonPrefix({ first: [{ id: 1 }], second: [{ id: 1 }] }),
        ).toEqual([]);
    });

    it("uses a custom equals and returns items from first", () => {
        const first = [{ id: 1, name: "a" }, { id: 2, name: "b" }, { id: 3 }];
        const second = [{ id: 1, name: "x" }, { id: 2, name: "y" }, { id: 4 }];

        expect(
            getLongestCommonPrefix({
                first,
                second,
                equals: ({ left, right }) => left.id === right.id,
            }),
        ).toEqual([
            { id: 1, name: "a" },
            { id: 2, name: "b" },
        ]);
    });

    it("passes the first item as left and the second as right", () => {
        const calls: [string, string][] = [];
        getLongestCommonPrefix({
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
        const second = [1, 3];
        getLongestCommonPrefix({ first, second });

        expect(first).toEqual([1, 2]);
        expect(second).toEqual([1, 3]);
    });
});
