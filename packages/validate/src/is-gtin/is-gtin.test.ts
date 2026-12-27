import { describe, expect, it } from "vitest";
import { isGtin } from "./is-gtin.js";

describe("isGtin", () => {
    it("checks GTIN-8, GTIN-12, GTIN-13 and GTIN-14", () => {
        expect(isGtin("96385074")).toBe(true);
        expect(isGtin("036000291452")).toBe(true);
        expect(isGtin("4006381333931")).toBe(true);
        expect(isGtin("00012345678905")).toBe(true);
        expect(isGtin("96385075")).toBe(false);
        expect(isGtin("4006381333932")).toBe(false);
        expect(isGtin("4006381 333931")).toBe(true);
        expect(isGtin("")).toBe(false);
    });

    it("keeps only the lengths the caller names", () => {
        expect(isGtin({ text: "96385074", lengths: [8] })).toBe(true);
        expect(isGtin({ text: "4006381333931", lengths: [8] })).toBe(false);
        expect(isGtin({ text: "036000291452", lengths: [12, 13] })).toBe(true);
        expect(isGtin({ text: "96385074", lengths: [] })).toBe(false);
    });
});
