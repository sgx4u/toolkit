import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { getMax } from "./get-max.js";

describe("getMax", () => {
    it("returns undefined for an empty array or a non-array", () => {
        expect(getMax([])).toBeUndefined();
        expect(getMax({ array: [] })).toBeUndefined();
        expect(getMax(null as never)).toBeUndefined();
    });

    it("keeps the first item on a tie", () => {
        const first = { n: 2, id: "a" };
        const second = { n: 2, id: "b" };
        expect(getMax([1, 3, 2, 3])).toBe(3);
        expect(
            getMax({ array: [first, second, { n: 1, id: "c" }], by: "n" }),
        ).toBe(first);
    });

    it("compares non-numbers with >", () => {
        expect(getMax(["b", "a", "c"])).toBe("c");
    });

    it("does not mutate a frozen array", () => {
        const values = Object.freeze([1, 3, 2]);
        expect(getMax(values)).toBe(3);
        expect(values).toEqual([1, 3, 2]);
    });

    it("returns the first strictly largest item", () => {
        fc.assert(
            fc.property(
                fc.array(fc.integer(), { minLength: 1, maxLength: 20 }),
                (values) => {
                    expect(getMax(values)).toBe(Math.max(...values));
                },
            ),
            { numRuns: 25, seed: 1 },
        );
    });
});

describe("getMax by iteratee with a later larger value", () => {
    it("returns the item with the largest read number", () => {
        expect(
            getMax({ array: [{ n: 1 }, { n: 5 }, { n: 3 }], by: "n" }),
        ).toEqual({ n: 5 });
    });
});

describe("getMax option order", () => {
    it.each([
        { scenario: "a null array", array: null },
        { scenario: "an empty array", array: [] },
        { scenario: "one item", array: [1] },
    ])(
        "throws for a by that is not an iteratee with $scenario",
        ({ array }) => {
            expect(() => getMax({ array, by: {} } as never)).toThrow(TypeError);
        },
    );
});

describe("getMax items that are not ordered against themselves", () => {
    it.each([
        { scenario: "NaN first", array: [Number.NaN, 1, 2] },
        { scenario: "NaN in the middle", array: [3, Number.NaN, 1] },
        { scenario: "NaN last", array: [1, 2, Number.NaN] },
        { scenario: "a lone NaN", array: [Number.NaN] },
        {
            scenario: "an invalid Date",
            array: [new Date(1), new Date(Number.NaN)],
        },
        { scenario: "undefined", array: [1, undefined] },
        // eslint-disable-next-line no-sparse-arrays
        { scenario: "a hole", array: [1, , 2] },
    ])("throws TypeError for $scenario wherever it sits", ({ array }) => {
        expect(() => getMax(array)).toThrow(
            /^getMax: expected "items" to be values ordered by < when `by` is omitted/,
        );
    });

    it("still compares strings and valid dates", () => {
        expect(getMax(["b", "a", "c"])).toEqual("c");
        expect(getMax([new Date(2), new Date(1)])).toEqual(new Date(2));
    });
});

describe("getMax with one item that cannot be compared", () => {
    it("throws the engine's TypeError even for a one-item array", () => {
        // The engine words this error itself, so read its message first.
        const symbol = Symbol("s");
        let engineError: unknown;
        try {
            void ((symbol as unknown as number) <= 0);
        } catch (error) {
            engineError = error;
        }
        expect(engineError).toBeInstanceOf(TypeError);
        expect(() => getMax([symbol])).toThrow(engineError as TypeError);
    });
});
