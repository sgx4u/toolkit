import { describe, expect, it } from "vitest";
import { countBy } from "./count-by.js";

describe("countBy", () => {
    it("counts by a function", () => {
        expect(countBy({ array: [6.1, 4.2, 6.3], by: Math.floor })).toEqual({
            4: 1,
            6: 2,
        });
    });

    it("counts by a property key", () => {
        expect(
            countBy({
                array: [{ kind: "x" }, { kind: "y" }, { kind: "x" }],
                by: "kind",
            }),
        ).toEqual({ x: 2, y: 1 });
    });

    it("keeps first-seen key order", () => {
        expect(
            Object.keys(countBy({ array: ["b", "a", "b"], by: (x) => x })),
        ).toEqual(["b", "a"]);
    });

    it("shares a bucket between keys with the same text", () => {
        expect(countBy({ array: [1, "1"], by: (x) => x })).toEqual({ 1: 2 });
        expect(countBy({ array: [{}, {}], by: (x) => x })).toEqual({
            "[object Object]": 2,
        });
        expect(countBy({ array: [Symbol("a")], by: (x) => x })).toEqual({
            "Symbol(a)": 1,
        });
        expect(countBy({ array: [Number.NaN, "NaN"], by: (x) => x })).toEqual({
            NaN: 2,
        });
    });

    it("does not mutate the input", () => {
        const array = Object.freeze(["b", "a", "b"]);

        expect(countBy({ array, by: (x) => x })).toEqual({ b: 2, a: 1 });
    });

    it("passes the item, index and array to the function", () => {
        const array = ["a", "b"];
        const calls: unknown[] = [];

        countBy({
            array,
            by: (item, index, source) => {
                calls.push([item, index, source]);
                return item;
            },
        });

        expect(calls).toEqual([
            ["a", 0, array],
            ["b", 1, array],
        ]);
    });

    it("returns an empty record for an empty array", () => {
        expect(countBy({ array: [], by: (x) => x })).toEqual({});
    });

    it("keeps a __proto__ key as an own key", () => {
        const result = countBy({ array: ["__proto__"], by: (x) => x });

        expect(Object.keys(result)).toEqual(["__proto__"]);
        expect(
            Object.getOwnPropertyDescriptor(result, "__proto__")?.value,
        ).toBe(1);
    });

    it("lists integer-like keys first, in numeric order", () => {
        const result = countBy({ array: ["b", 2, 1], by: (item) => item });

        expect(Object.keys(result)).toEqual(["1", "2", "b"]);
    });
});
