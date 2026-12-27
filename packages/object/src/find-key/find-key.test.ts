import { describe, expect, expectTypeOf, it } from "vitest";
import { findKey } from "./find-key.js";

describe("findKey", () => {
    it("returns the first matching key", () => {
        const object = Object.freeze({ a: 1, b: 2 });

        expect(findKey({ object, predicate: (value) => value === 2 })).toBe(
            "b",
        );
        expect(findKey({ object, predicate: () => false })).toBeUndefined();
    });

    it("gives the callback the items of an array", () => {
        const result = findKey({
            object: [1, 2],
            predicate: (value) => {
                expectTypeOf(value).toEqualTypeOf<number>();
                return value > 1;
            },
        });

        expect(result).toBe("1");
    });
});
