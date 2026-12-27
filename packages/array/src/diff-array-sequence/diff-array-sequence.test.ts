import { describe, expect, it } from "vitest";
import { applyArrayPatch } from "../apply-array-patch/apply-array-patch.js";
import { diffArraySequence } from "./diff-array-sequence.js";

describe("diffArraySequence", () => {
    it("returns keep, remove and insert runs", () => {
        expect(
            diffArraySequence({ first: [1, 2, 3], second: [1, 3, 4] }),
        ).toEqual([
            { type: "keep", items: [1] },
            { type: "remove", items: [2] },
            { type: "keep", items: [3] },
            { type: "insert", items: [4] },
        ]);
    });

    it("returns one keep run for equal arrays", () => {
        expect(diffArraySequence({ first: [1, 2], second: [1, 2] })).toEqual([
            { type: "keep", items: [1, 2] },
        ]);
    });

    it("returns an empty patch for two empty arrays", () => {
        expect(diffArraySequence({ first: [], second: [] })).toEqual([]);
    });

    it("returns one insert run when first is empty", () => {
        expect(diffArraySequence({ first: [], second: [1, 2] })).toEqual([
            { type: "insert", items: [1, 2] },
        ]);
    });

    it("returns one remove run when second is empty", () => {
        expect(diffArraySequence({ first: [1, 2], second: [] })).toEqual([
            { type: "remove", items: [1, 2] },
        ]);
    });

    it("removes before it inserts in a changed stretch", () => {
        expect(
            diffArraySequence({ first: [1, 2, 5], second: [1, 3, 5] }),
        ).toEqual([
            { type: "keep", items: [1] },
            { type: "remove", items: [2] },
            { type: "insert", items: [3] },
            { type: "keep", items: [5] },
        ]);
    });

    it("never makes an empty run or two runs of one type in a row", () => {
        const sequences = allSequences(4, "abc");
        const faultyPatches = sequences.flatMap((first) =>
            sequences
                .map((second) => diffArraySequence({ first, second }))
                .filter((patch) =>
                    patch.some(
                        (run, index) =>
                            run.items.length === 0 ||
                            run.type === patch[index - 1]?.type,
                    ),
                ),
        );

        expect(sequences.length).toBeGreaterThan(100);
        expect(faultyPatches).toEqual([]);
    });

    it("stores second's items in keep runs and first's in remove runs", () => {
        const first = [{ id: 1, name: "a" }, { id: 2 }];
        const second = [{ id: 1, name: "b" }, { id: 3 }];
        const patch = diffArraySequence({
            first,
            second,
            equals: ({ left, right }) => left.id === right.id,
        });

        expect(patch[0]?.items[0]).toBe(second[0]);
        expect(patch[1]?.items[0]).toBe(first[1]);
        expect(patch[2]?.items[0]).toBe(second[1]);
    });

    it("treats NaN as equal to NaN by default", () => {
        expect(
            diffArraySequence({ first: [Number.NaN], second: [Number.NaN] }),
        ).toEqual([{ type: "keep", items: [Number.NaN] }]);
    });

    it("applies back to second on every short input", () => {
        for (const [maximumLength, alphabet] of [
            [4, "abc"],
            [6, "ab"],
        ] as const) {
            const sequences = allSequences(maximumLength, alphabet);
            const failingPairs = sequences.flatMap((first) =>
                sequences
                    .filter((second) => {
                        const patch = diffArraySequence({ first, second });
                        const applied = applyArrayPatch({
                            array: first,
                            patch,
                        });

                        return applied?.join() !== second.join();
                    })
                    .map((second) => ({ first, second })),
            );

            expect(failingPairs).toEqual([]);
        }
    });

    it("applies back to second with a custom equals, copying first's items", () => {
        const equals = ({
            left,
            right,
        }: {
            left: { id: number; label: string };
            right: { id: number; label: string };
        }): boolean => left.id === right.id;
        const first = [1, 2, 3, 4].map((id) => ({ id, label: `first${id}` }));
        const second = [2, 5, 4, 6].map((id) => ({ id, label: `second${id}` }));
        const patch = diffArraySequence({ first, second, equals });
        const result = applyArrayPatch({ array: first, patch, equals });

        expect(result?.map((item) => item.id)).toEqual([2, 5, 4, 6]);
        expect(result?.[0]).toBe(first[1]);
        expect(result?.[2]).toBe(first[3]);
        expect(result?.[1]).toBe(second[1]);
    });

    it("round-trips long arrays that differ in many places", () => {
        const first = Array.from({ length: 2000 }, (_, index) => index % 11);
        const second = Array.from({ length: 2500 }, (_, index) => index % 13);
        const patch = diffArraySequence({ first, second });

        expect(applyArrayPatch({ array: first, patch })).toEqual(second);
    });

    it("does not mutate the inputs", () => {
        const first = [1, 2, 3];
        const second = [3, 2, 1];
        diffArraySequence({ first, second });

        expect(first).toEqual([1, 2, 3]);
        expect(second).toEqual([3, 2, 1]);
    });

    it("diffs unrelated arrays of 20,000 items as one removal and one insertion", () => {
        const first = Array.from({ length: 20_000 }, (_, index) => index);
        const second = first.map((item) => item + 20_000);

        expect(diffArraySequence({ first, second })).toEqual([
            { type: "remove", items: first },
            { type: "insert", items: second },
        ]);
    });

    it("diffs 100,000 items against one unrelated item", () => {
        const first = Array.from({ length: 100_000 }, (_, index) => index);
        const second = [-1];

        expect(diffArraySequence({ first, second })).toEqual([
            { type: "remove", items: first },
            { type: "insert", items: second },
        ]);
    });

    it("round-trips arrays that mix shared and unshared items", () => {
        const first = [9, 1, 8, 2, 7, 3, 6, 3, NaN, 5];
        const second = [1, 4, 2, 4, 3, NaN, 0, 3, 4];
        const patch = diffArraySequence({ first, second });

        expect(applyArrayPatch({ array: first, patch })).toEqual(second);
        expect(
            patch
                .filter((run) => run.type === "keep")
                .flatMap((run) => run.items),
        ).toHaveLength(4);
    });
});

/** Lists every sequence over `alphabet` up to `maximumLength` items. */
function allSequences(maximumLength: number, alphabet: string): string[][] {
    let level: string[][] = [[]];
    const all: string[][] = [[]];
    for (let length = 1; length <= maximumLength; length += 1) {
        level = level.flatMap((sequence) =>
            [...alphabet].map((letter) => [...sequence, letter]),
        );
        all.push(...level);
    }

    return all;
}
