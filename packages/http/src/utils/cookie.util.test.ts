import { describe, expect, it } from "vitest";
import { readCookiePair } from "./cookie.util.js";

describe("readCookiePair", () => {
    it("removes quotes and decodes", () => {
        expect(readCookiePair(' a = "x%20y" ')).toEqual({
            name: "a",
            value: "x y",
        });
        expect(readCookiePair("a=100%")).toEqual({ name: "a", value: "100%" });
    });

    it("gives undefined with no name or no =", () => {
        expect(readCookiePair("=1")).toBeUndefined();
        expect(readCookiePair("flag")).toBeUndefined();
    });
});
