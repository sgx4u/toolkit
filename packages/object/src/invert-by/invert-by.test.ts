import { describe, expect, expectTypeOf, it } from "vitest";
import { invertBy } from "./invert-by.js";

describe("invertBy", () => {
    it("groups keys by value", () => {
        const object = Object.freeze({
            ann: "admin",
            bob: "user",
            cy: "admin",
        });

        expect(invertBy({ object })).toEqual({
            admin: ["ann", "cy"],
            user: ["bob"],
        });
    });

    it("groups by toKey", () => {
        expect(
            invertBy({
                object: { a: 1, b: 2, c: 3 },
                toKey: (value) => (value % 2 ? "odd" : "even"),
            }),
        ).toEqual({ odd: ["a", "c"], even: ["b"] });
    });

    it("takes a value typed as an interface", () => {
        // An interface is what this test is about.
        // eslint-disable-next-line @typescript-eslint/consistent-type-definitions
        interface Roles {
            ann: string;
        }
        const roles: Roles = { ann: "admin" };

        expect(invertBy({ object: roles })).toEqual({ admin: ["ann"] });
    });

    it("groups a value with no text form instead of throwing", () => {
        const object = {
            a: Object.create(null) as object,
            b: JSON.parse('{ "toString": 1 }') as object,
        };

        expect(invertBy({ object })).toEqual({
            "[object Object]": ["a", "b"],
        });
    });

    it("gives the callback the items of an array", () => {
        const result = invertBy({
            object: [1, 2],
            toKey: (value) => {
                expectTypeOf(value).toEqualTypeOf<number>();
                return value > 1 ? "high" : "low";
            },
        });

        expect(result).toEqual({ low: ["0"], high: ["1"] });
    });
});
