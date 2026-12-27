import { describe, expect, expectTypeOf, it } from "vitest";
import { mapEntries } from "./map-entries.js";

describe("mapEntries", () => {
    it("maps and drops entries", () => {
        const object = Object.freeze({ a: 1, b: 2 });

        expect(
            mapEntries({
                object,
                mapper: (value, key) =>
                    value > 1 ? [key.toUpperCase(), value] : undefined,
            }),
        ).toEqual({ B: 2 });
    });

    it("keeps the later value of two entries that get one key", () => {
        expect(
            mapEntries({
                object: { a: 1, b: 2 },
                mapper: (value) => ["x", value],
            }),
        ).toEqual({ x: 2 });
    });

    it("gives the callback the items of an array", () => {
        const result = mapEntries({
            object: [1, 2],
            mapper: (value) => {
                expectTypeOf(value).toEqualTypeOf<number>();
                return [`k${value}`, value];
            },
        });

        expect(result).toEqual({ k1: 1, k2: 2 });
    });
});
