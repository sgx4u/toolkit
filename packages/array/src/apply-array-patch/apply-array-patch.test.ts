import { describe, expect, it } from "vitest";
import { diffArraySequence } from "../diff-array-sequence/diff-array-sequence.js";
import { applyArrayPatch } from "./apply-array-patch.js";

describe("applyArrayPatch", () => {
    it("keeps, inserts and removes in order", () => {
        expect(
            applyArrayPatch({
                array: [1, 2],
                patch: [
                    { type: "keep", items: [1] },
                    { type: "insert", items: [9] },
                    { type: "remove", items: [2] },
                ],
            }),
        ).toEqual([1, 9]);
    });

    it("returns an empty array for an empty patch on an empty array", () => {
        expect(applyArrayPatch({ array: [], patch: [] })).toEqual([]);
    });

    it("inserts into an empty array", () => {
        expect(
            applyArrayPatch({
                array: [],
                patch: [{ type: "insert", items: [1, 2] }],
            }),
        ).toEqual([1, 2]);
    });

    it("inserts a very large run", () => {
        const items = Array.from({ length: 500_000 }, (_, index) => index);

        expect(
            applyArrayPatch({ array: [], patch: [{ type: "insert", items }] }),
        ).toHaveLength(500_000);
    });

    it("returns undefined when a keep run does not match", () => {
        expect(
            applyArrayPatch({
                array: [1, 2],
                patch: [{ type: "keep", items: [1, 3] }],
            }),
        ).toBeUndefined();
    });

    it("returns undefined when a remove run does not match", () => {
        expect(
            applyArrayPatch({
                array: [1],
                patch: [{ type: "remove", items: [2] }],
            }),
        ).toBeUndefined();
    });

    it("returns undefined when a run reads past the end of the array", () => {
        expect(
            applyArrayPatch({
                array: [1],
                patch: [{ type: "keep", items: [1, 2] }],
            }),
        ).toBeUndefined();
        expect(
            applyArrayPatch({
                array: [],
                patch: [{ type: "remove", items: [1] }],
            }),
        ).toBeUndefined();
    });

    it("returns undefined when source items are left over", () => {
        expect(
            applyArrayPatch({
                array: [1, 2],
                patch: [{ type: "keep", items: [1] }],
            }),
        ).toBeUndefined();
        expect(applyArrayPatch({ array: [1], patch: [] })).toBeUndefined();
    });

    it("matches NaN by default", () => {
        expect(
            applyArrayPatch({
                array: [Number.NaN],
                patch: [{ type: "keep", items: [Number.NaN] }],
            }),
        ).toEqual([Number.NaN]);
    });

    it("checks with a custom equals, source item as left, and copies the source item", () => {
        const source = { id: 1, label: "source" };
        const calls: [number, number][] = [];
        const result = applyArrayPatch({
            array: [source],
            patch: [{ type: "keep", items: [{ id: 1, label: "run" }] }],
            equals: ({ left, right }) => {
                calls.push([left.id, right.id]);
                return left.id === right.id;
            },
        });

        expect(calls).toEqual([[1, 1]]);
        expect(result?.[0]).toBe(source);
    });

    it("does not mutate the inputs and returns a new array", () => {
        const array = [1, 2];
        const patch = [{ type: "keep" as const, items: [1, 2] }];
        const result = applyArrayPatch({ array, patch });

        expect(result).toEqual([1, 2]);
        expect(result).not.toBe(array);
        expect(array).toEqual([1, 2]);
        expect(patch).toEqual([{ type: "keep", items: [1, 2] }]);
    });

    it("applies a patch from diffArraySequence", () => {
        const first = [1, 2, 3];
        const second = [0, 1, 3, 4];

        expect(
            applyArrayPatch({
                array: first,
                patch: diffArraySequence({ first, second }),
            }),
        ).toEqual(second);
    });
});
