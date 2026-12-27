import { describe, expect, it, vi } from "vitest";
import { hashJson } from "./hash-json.js";

describe("hashJson", () => {
    it("gives the same digest for any key order", async () => {
        const digest =
            "43258cff783fe7036d8a43033f830adfc60ec037382473548ac742b888292777";
        expect(await hashJson({ value: { b: 2, a: 1 } })).toBe(digest);
        expect(await hashJson({ value: { a: 1, b: 2 } })).toBe(digest);
    });

    it.each([
        ["SHA-384" as const, 96],
        ["SHA-512" as const, 128],
    ])("uses %s", async (algorithm, length) => {
        expect(await hashJson({ value: 1, algorithm })).toHaveLength(length);
    });

    it("gives undefined for a value with no JSON form", async () => {
        expect(await hashJson({ value: undefined })).toBeUndefined();
    });

    it("gives undefined without crypto.subtle", async () => {
        vi.stubGlobal("crypto", {});

        expect(await hashJson({ value: 1 })).toBeUndefined();
        vi.unstubAllGlobals();
    });
});
