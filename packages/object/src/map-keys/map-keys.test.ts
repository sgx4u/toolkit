import { describe, expect, expectTypeOf, it } from "vitest";
import { mapKeys } from "./map-keys.js";

describe("mapKeys", () => {
    it("replaces each key", () => {
        const object = Object.freeze({ a: 1, b: 2 });

        expect(
            mapKeys({ object, mapper: (value, key) => `${key}${value}` }),
        ).toEqual({ a1: 1, b2: 2 });
    });

    it("keeps the later value of two keys that get one name", () => {
        expect(mapKeys({ object: { a: 1, b: 2 }, mapper: () => "x" })).toEqual({
            x: 2,
        });
    });

    it("gives the callback the items of an array", () => {
        const result = mapKeys({
            object: [1, 2],
            mapper: (value) => {
                expectTypeOf(value).toEqualTypeOf<number>();
                return `k${value}`;
            },
        });

        expectTypeOf(result).toEqualTypeOf<Record<string, number>>();
        expect(result).toEqual({ k1: 1, k2: 2 });
    });
});
