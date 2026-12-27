import { describe, expect, it } from "vitest";
import { isIsoDate } from "./is-iso-date.js";

describe("isIsoDate", () => {
    it("accepts a calendar date Zod accepts", () => {
        expect(isIsoDate("2020-01-01")).toBe(true);
        expect(isIsoDate("2020-02-29")).toBe(true);
        expect(isIsoDate("0000-01-01")).toBe(true);
    });

    it("rejects a missing day, a short month and empty text", () => {
        expect(isIsoDate("2021-02-29")).toBe(false);
        expect(isIsoDate("2020-01-32")).toBe(false);
        expect(isIsoDate("2020-1-1")).toBe(false);
        expect(isIsoDate("2020-00-01")).toBe(false);
        expect(isIsoDate("2020-13-01")).toBe(false);
        expect(isIsoDate("")).toBe(false);
    });
});
