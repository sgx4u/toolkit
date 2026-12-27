import { describe, expect, it } from "vitest";
import { findValue } from "./find-value.js";

describe("findValue", () => {
    it("returns the first value", () => {
        const object = Object.freeze({ a: [{ id: 7 }] });

        expect(
            findValue({
                object,
                predicate: (_value, path) => path.at(-1) === "id",
            }),
        ).toBe(7);
        expect(findValue({ object, predicate: () => false })).toBeUndefined();
    });

    it("reads a class instance given whole by its own properties", () => {
        class User {
            auth = { token: "t" };
        }

        expect(
            findValue({
                object: new User(),
                predicate: (value) => value === "t",
            }),
        ).toBe("t");
    });
});
