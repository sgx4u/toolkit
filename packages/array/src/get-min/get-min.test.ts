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
