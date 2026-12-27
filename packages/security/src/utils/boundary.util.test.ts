import { describe, expect, it } from "vitest";
import { atStart } from "./boundary.util.js";

describe("atStart", () => {
    it("matches at the start and after an escape, not inside a word", () => {
        const shape = atStart(/key/);
        for (const text of [
            "key",
            "a key",
            "\\nkey",
            "\\tkey",
            "\\u0022key",
            "\\x3dkey",
            "a%3Dkey",
            "a%20key",
        ]) {
            expect(shape.test(text)).toBe(true);
        }
        for (const text of ["monkey", "nkey", "3Dkey", "%3key", "\\qkey"]) {
            expect(shape.test(text)).toBe(false);
        }
    });

    it("takes the characters that may not stand before the shape", () => {
        const shape = atStart(/1/, String.raw`\d`);

        expect(shape.test("a1")).toBe(true);
        expect(shape.test("21")).toBe(false);
        expect(shape.test("%201")).toBe(true);
    });
});
