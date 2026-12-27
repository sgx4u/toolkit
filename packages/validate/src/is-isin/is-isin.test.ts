import { describe, expect, it } from "vitest";
import { isIsin } from "./is-isin.js";

describe("isIsin", () => {
    it("accepts published ISINs", () => {
        expect(isIsin("US0378331005")).toBe(true);
        expect(isIsin("AU0000XVGZA3")).toBe(true);
        expect(isIsin("US 0378331005")).toBe(true);
        expect(isIsin("us0378331005")).toBe(true);
    });

    it("rejects a failed check digit and a wrong shape", () => {
        expect(isIsin("US0378331004")).toBe(false);
        expect(isIsin("US037833100")).toBe(false);
        expect(isIsin("1S0378331005")).toBe(false);
        expect(isIsin("U10378331005")).toBe(false);
        expect(isIsin("US03783310#5")).toBe(false);
        expect(isIsin("US037833100X")).toBe(false);
        expect(isIsin("")).toBe(false);
    });
});
