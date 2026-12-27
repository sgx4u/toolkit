import { describe, expect, it } from "vitest";
import { ensure } from "./ensure.js";

describe("ensure", () => {
    it("returns a defined value", () => {
        for (const value of [0, "", false, Number.NaN, "x"]) {
            expect(ensure(value, "missing")).toBe(value);
        }
    });

    it("throws on null and undefined", () => {
        expect(() => ensure(null, "No user")).toThrow("No user");
        expect(() => ensure(undefined, "No user")).toThrow("No user");
    });
});
