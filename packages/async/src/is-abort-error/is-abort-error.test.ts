import { describe, expect, it } from "vitest";
import { isAbortError } from "./is-abort-error.js";

describe("isAbortError", () => {
    it("is true for the reason of an abort", () => {
        expect(isAbortError(AbortSignal.abort().reason)).toBe(true);
        expect(isAbortError({ name: "AbortError" })).toBe(true);
    });

    it.each([
        new Error("failed"),
        new DOMException("slow", "TimeoutError"),
        "AbortError",
        null,
        undefined,
    ])("is false for %s", (error) => {
        expect(isAbortError(error)).toBe(false);
    });
});
