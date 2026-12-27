import { describe, expect, it } from "vitest";
import { parseDateWithPattern } from "../parse-date-with-pattern/parse-date-with-pattern.js";
import { detectDatePattern } from "./detect-date-pattern.js";

describe("detectDatePattern", () => {
    it("finds ISO dates and tells day-first from month-first", () => {
        expect(
            detectDatePattern({
                texts: ["2026-11-26", "2026-11-27", ""],
                timeZone: "UTC",
            }),
        ).toEqual(["yyyy-MM-dd", "yyyy-M-d"]);
        expect(
            detectDatePattern({
                texts: ["13/02/2026", "14/02/2026"],
                timeZone: "UTC",
            }),
        ).toEqual(["dd/MM/yyyy", "d/M/yyyy"]);
        expect(
            detectDatePattern({
                texts: ["02/13/2026", "02/14/2026"],
                timeZone: "UTC",
            }),
        ).toEqual(["MM/dd/yyyy", "M/d/yyyy"]);
    });

    it("returns both orders when the list is ambiguous", () => {
        const patterns = detectDatePattern({
            texts: ["03/04/2026"],
            locale: "en-US",
            timeZone: "UTC",
        });
        expect(patterns).toContain("MM/dd/yyyy");
        expect(patterns).toContain("dd/MM/yyyy");
        expect(patterns?.[0]).toBe("MM/dd/yyyy");
    });

    it("reads month names and times, and every pattern parses every text", () => {
        const texts = ["November 26, 2026", "November 27, 2026"];
        const patterns = detectDatePattern({
            texts,
            locale: "en-US",
            timeZone: "UTC",
        });
        expect(patterns?.[0]).toBe("MMMM d, yyyy");
        for (const pattern of patterns ?? []) {
            for (const value of texts) {
                expect(
                    parseDateWithPattern({
                        value,
                        pattern,
                        timeZone: "UTC",
                        locale: "en-US",
                    }),
                ).toBeDefined();
            }
        }
        expect(
            detectDatePattern({
                texts: ["2026-11-26 09:30", "2026-11-27 10:00"],
                timeZone: "UTC",
            }),
        ).toContain("yyyy-MM-dd HH:mm");
    });

    it("returns undefined when no pattern reads every text", () => {
        expect(
            detectDatePattern({
                texts: ["2026-11-26", "not a date"],
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });

    it.each([
        ["13/2/2026 9:05", "d/M/yyyy H:mm"],
        ["2/13/2026 9:05:30 PM", "M/d/yyyy h:mm:ss a"],
        ["13.02.2026 09:05", "dd.MM.yyyy HH:mm"],
        ["2026-02-13T09:05:30.120", "yyyy-MM-dd'T'HH:mm:ss.SSS"],
        ["2026.02.13", "yyyy.MM.dd"],
        ["13-Feb-2026", "dd-MMM-yyyy"],
        ["Friday, 13 February 2026", "EEEE, d MMMM yyyy"],
    ])("puts the closest pattern of %s first", (text, pattern) => {
        expect(
            detectDatePattern({
                texts: [text],
                locale: "en-US",
                timeZone: "UTC",
            })?.[0],
        ).toBe(pattern);
    });

    it("puts the order the locale writes first", () => {
        const first = (locale: string) =>
            detectDatePattern({
                texts: ["03/04/2026 10:15"],
                locale,
                timeZone: "UTC",
            })?.[0];

        expect(first("en-GB")).toBe("dd/MM/yyyy HH:mm");
        expect(first("en-US")).toBe("MM/dd/yyyy HH:mm");
    });

    it("reads a leap day whatever the current year is", () => {
        expect(
            detectDatePattern({ texts: ["29/02/2024"], timeZone: "UTC" })?.[0],
        ).toBe("dd/MM/yyyy");
    });

    it.each([
        { texts: [] },
        { texts: ["", "  "] },
        { texts: ["2026-02-13T09:05:30Z"] },
        { texts: ["13/02/26"] },
        { texts: ["2026-02-13"], locale: "not a locale" },
        { texts: ["2026-02-13"], timeZone: "Mars/Base" },
    ])("returns undefined for %j", (input) => {
        expect(
            detectDatePattern({ timeZone: "UTC", ...input }),
        ).toBeUndefined();
    });

    it("takes the texts themselves", () => {
        expect(detectDatePattern(["13/02/2026"])).toEqual([
            "dd/MM/yyyy",
            "d/M/yyyy",
        ]);
        expect(detectDatePattern([])).toBeUndefined();
    });
});
