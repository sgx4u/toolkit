import { describe, expect, it } from "vitest";
import { getMin } from "./get-min.js";

describe("getMin", () => {
    it("returns undefined for an empty array or a non-array", () => {
        expect(getMin([])).toBeUndefined();
        expect(getMin({ array: [] })).toBeUndefined();
        expect(getMin("no" as never)).toBeUndefined();
    });

    it("keeps the first item on a tie", () => {
        const first = { n: 1, id: "a" };
        const second = { n: 1, id: "b" };
        const third = { n: 2, id: "c" };
        expect(getMin([3, 1, 2, 1])).toBe(1);
        expect(getMin({ array: [first, second, third], by: "n" })).toBe(first);
    });

    it("compares non-numbers with < and does not throw", () => {
        const values = Object.freeze(["b", "a", "c"]);
        expect(getMin(values)).toBe("a");
        expect(values).toEqual(["b", "a", "c"]);
    });

    it("throws when by is set and a value is not finite", () => {
        expect(() => getMin({ array: ["a"], by: "n" })).toThrow(TypeError);
    });
});

describe("getMin by iteratee with a later smaller value", () => {
    it("returns the item with the smallest read number", () => {
        expect(
            getMin({ array: [{ n: 4 }, { n: 1 }, { n: 3 }], by: "n" }),
        ).toEqual({ n: 1 });
    });
});

describe("getMin option order", () => {
    it.each([
        { scenario: "a null array", array: null },
        { scenario: "an empty array", array: [] },
        { scenario: "one item", array: [1] },
    ])(
        "throws for a by that is not an iteratee with $scenario",
        ({ array }) => {
            expect(() => getMin({ array, by: {} } as never)).toThrow(TypeError);
        },
    );
});

describe("getMin items that are not ordered against themselves", () => {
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
        expect(() => getMin(array)).toThrow(
            /^getMin: expected "items" to be values ordered by < when `by` is omitted/,
        );
    });

    it("still compares strings and valid dates", () => {
        expect(getMin(["b", "a", "c"])).toEqual("a");
        expect(getMin([new Date(2), new Date(1)])).toEqual(new Date(1));
    });
});

describe("getMin with one item that cannot be compared", () => {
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
        expect(() => getMin([symbol])).toThrow(engineError as TypeError);
    });
});
