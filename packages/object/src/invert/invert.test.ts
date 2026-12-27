import { describe, expect, it } from "vitest";
import { invert } from "./invert.js";

describe("invert", () => {
    it("swaps keys and values", () => {
        expect(invert(Object.freeze({ a: "x", b: "y" }))).toEqual({
            x: "a",
            y: "b",
        });
        expect(invert({ a: 1, b: 1 })).toEqual({ "1": "b" });
        expect(invert({})).toEqual({});
    });

    it("takes a value typed as an interface", () => {
        // An interface is what this test is about.
        // eslint-disable-next-line @typescript-eslint/consistent-type-definitions
        interface Roles {
            ann: string;
        }
        const roles: Roles = { ann: "admin" };

        expect(invert(roles)).toEqual({ admin: "ann" });
    });
});
