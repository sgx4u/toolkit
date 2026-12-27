import { describe, expect, it } from "vitest";
import { getUlidTimestamp } from "./get-ulid-timestamp.js";

describe("getUlidTimestamp", () => {
    it("reads the time in either case", () => {
        const id = "01ARYZ6S41TSV4RRFFQ69G5FAV";

        expect(getUlidTimestamp(id)?.getTime()).toBe(1469918176385);
        expect(getUlidTimestamp(id.toLowerCase())?.getTime()).toBe(
            1469918176385,
        );
    });

    it("reads the largest time", () => {
        expect(getUlidTimestamp("7ZZZZZZZZZZZZZZZZZZZZZZZZZ")?.getTime()).toBe(
            2 ** 48 - 1,
        );
    });

    it.each([
        "",
        "01ARYZ6S41",
        "81ARYZ6S41TSV4RRFFQ69G5FAV",
        "01ARYZ6S41TSV4RRFFQ69G5FAO",
    ])("gives undefined for %j", (text) => {
        expect(getUlidTimestamp(text)).toBeUndefined();
    });
});
