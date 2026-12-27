import { describe, expect, it, expectTypeOf } from "vitest";
import { pick } from "./pick.js";

describe("pick", () => {
    it("keeps the listed keys that exist", () => {
        const object = Object.freeze({ id: 1, name: "Ann", password: "x" });

        expect(pick({ object, keys: ["id", "name"] })).toEqual({
            id: 1,
            name: "Ann",
        });
        expect(
            pick<Record<string, number>, string>({
                object: { a: 1 },
                keys: ["b", "toString"],
            }),
        ).toEqual({});
    });

    it("types the copy of an array as an object keyed by index", () => {
        expectTypeOf(pick({ object: [1, 2], keys: [0] })).toEqualTypeOf<
            Record<string, number>
        >();
    });
});
