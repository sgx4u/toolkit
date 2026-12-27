import { describe, expect, it, expectTypeOf } from "vitest";
import { omit } from "./omit.js";

describe("omit", () => {
    it("leaves out the listed keys", () => {
        const object = Object.freeze({ id: 1, password: "x" });

        expect(omit({ object, keys: ["password"] })).toEqual({ id: 1 });
        expect(omit({ object, keys: [] })).toEqual(object);
    });

    it("types the copy of an array as an object keyed by index", () => {
        expectTypeOf(omit({ object: [1, 2], keys: [0] })).toEqualTypeOf<
            Record<string, number>
        >();
    });
});
