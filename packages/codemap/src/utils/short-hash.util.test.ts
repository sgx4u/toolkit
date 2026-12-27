import { describe, expect, it } from "vitest";
import { shortHash } from "./short-hash.util.js";

describe("shortHash", () => {
    it("keeps the first 12 hex characters of SHA-256", () => {
        expect(shortHash("")).toBe("e3b0c44298fc");
        expect(shortHash("abc")).toBe("ba7816bf8f01");
    });

    it("reads text as UTF-8", () => {
        expect(shortHash("é")).not.toBe(shortHash("e"));
        expect(shortHash("é")).toMatch(/^[0-9a-f]{12}$/);
    });
});
