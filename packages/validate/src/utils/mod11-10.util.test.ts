import { describe, expect, it } from "vitest";
import { passesMod1110 } from "./mod11-10.util.js";

describe("passesMod1110", () => {
    it("accepts a valid digit string and rejects a bad one", () => {
        expect(passesMod1110("36574261809")).toBe(true);
        expect(passesMod1110("36574261808")).toBe(false);
        expect(passesMod1110("12A")).toBe(false);
    });
});
