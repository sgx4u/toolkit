import { describe, expect, it } from "vitest";
import { isErrorWithCode } from "./is-error-with-code.js";

describe("isErrorWithCode", () => {
    it("accepts a text or number code on an error", () => {
        expect(
            isErrorWithCode(Object.assign(new Error("x"), { code: "ENOENT" })),
        ).toBe(true);
        expect(
            isErrorWithCode(Object.assign(new Error("x"), { code: 0 })),
        ).toBe(true);
        expect(isErrorWithCode(new DOMException("x", "AbortError"))).toBe(true);
    });

    it("refuses everything else", () => {
        expect(isErrorWithCode(new Error("x"))).toBe(false);
        expect(
            isErrorWithCode(Object.assign(new Error("x"), { code: {} })),
        ).toBe(false);
        expect(isErrorWithCode({ code: "ENOENT" })).toBe(false);
        expect(isErrorWithCode(undefined)).toBe(false);
    });
});
