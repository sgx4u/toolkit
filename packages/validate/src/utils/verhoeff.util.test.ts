import { describe, expect, it } from "vitest";
import { passesVerhoeff } from "./verhoeff.util.js";

describe("passesVerhoeff", () => {
    it("accepts a valid digit string and rejects a bad one", () => {
        expect(passesVerhoeff("234123412346")).toBe(true);
        expect(passesVerhoeff("234123412347")).toBe(false);
        expect(passesVerhoeff("")).toBe(true);
    });
});
