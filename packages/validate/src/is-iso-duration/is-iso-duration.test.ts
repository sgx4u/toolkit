import { describe, expect, it } from "vitest";
import { isIsoDuration } from "./is-iso-duration.js";

describe("isIsoDuration", () => {
    it("accepts the Zod duration forms", () => {
        expect(isIsoDuration("P1Y")).toBe(true);
        expect(isIsoDuration("P1Y2M3DT4H5M6S")).toBe(true);
        expect(isIsoDuration("PT1S")).toBe(true);
        expect(isIsoDuration("P1W")).toBe(true);
        expect(isIsoDuration("PT0.5S")).toBe(true);
    });

    it("rejects mixed weeks, a sign and empty text", () => {
        expect(isIsoDuration("P1Y2W")).toBe(false);
        expect(isIsoDuration("P")).toBe(false);
        expect(isIsoDuration("PT")).toBe(false);
        expect(isIsoDuration("-P1Y")).toBe(false);
        expect(isIsoDuration("P1.5Y")).toBe(false);
        expect(isIsoDuration("")).toBe(false);
    });
});
