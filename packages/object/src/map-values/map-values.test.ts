import { describe, expect, expectTypeOf, it } from "vitest";
import { mapValues } from "./map-values.js";

describe("mapValues", () => {
    it("replaces each value", () => {
        const object = Object.freeze({ a: 1, b: 2 });

        expect(mapValues({ object, mapper: (value) => value * 10 })).toEqual({
            a: 10,
            b: 20,
        });
    });

    it("keeps an optional key optional in the type", () => {
        const result = mapValues({
            object: {} as { readonly a?: number },
            mapper: String,
        });

        expectTypeOf(result).toEqualTypeOf<{ a?: string }>();
    });

    it("gives the callback the items of an array", () => {
        const result = mapValues({
            object: [1, 2],
            mapper: (value) => {
                expectTypeOf(value).toEqualTypeOf<number>();
                return value * 10;
            },
        });

        expect(result).toEqual({ "0": 10, "1": 20 });
    });
});
