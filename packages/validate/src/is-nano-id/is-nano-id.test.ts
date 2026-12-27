import { describe, expect, it } from "vitest";
import { isNanoId } from "./is-nano-id.js";

describe("isNanoId", () => {
    it("accepts 21 characters of the default alphabet", () => {
        expect(isNanoId("V1StGXR8_Z5jdHi6B-myT")).toBe(true);
        expect(isNanoId("A".repeat(21))).toBe(true);
    });

    it("rejects another length or alphabet", () => {
        expect(isNanoId("short")).toBe(false);
        expect(isNanoId("A".repeat(20))).toBe(false);
        expect(isNanoId("A".repeat(22))).toBe(false);
        expect(isNanoId(`${"A".repeat(20)}+`)).toBe(false);
        expect(isNanoId("")).toBe(false);
    });
});
