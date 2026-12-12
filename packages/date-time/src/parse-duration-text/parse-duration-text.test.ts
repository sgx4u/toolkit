import { describe, expect, it } from "vitest";
import {
    formatDuration,
    formatDurationAsClock,
    formatDurationCompact,
    formatIsoDuration,
    isValidDuration,
    parseDurationText,
    parseIsoDuration,
} from "../index.js";

describe("duration text", () => {
    it("parses English text and ISO durations and writes them back", () => {
        expect(parseDurationText("1h 30m")).toEqual({ hours: 1, minutes: 30 });
        expect(parseDurationText("-1.5 hours")).toEqual({ hours: -1.5 });
        expect(parseDurationText("1:30:00")).toEqual({
            hours: 1,
            minutes: 30,
            seconds: 0,
        });
        expect(parseDurationText(".5 seconds")).toEqual({ seconds: 0.5 });
        expect(parseDurationText("1h  ")).toEqual({ hours: 1 });
        expect(parseDurationText("1. hours")).toBeUndefined();
        expect(parseDurationText("1 blob")).toBeUndefined();
        expect(parseDurationText(". seconds")).toBeUndefined();
        expect(parseDurationText("nope")).toBeUndefined();
        expect(parseIsoDuration("PT1H30M")).toEqual({ hours: 1, minutes: 30 });
        expect(parseIsoDuration("P")).toBeUndefined();
        expect(formatIsoDuration({ hours: 1, minutes: 30 })).toBe("PT1H30M");
        expect(
            parseIsoDuration(formatIsoDuration({ hours: 1, minutes: 30 })!),
        ).toEqual({
            hours: 1,
            minutes: 30,
        });
        expect(isValidDuration({ hours: 1, minutes: 30 })).toBe(true);
        expect(isValidDuration({})).toBe(true);
        expect(isValidDuration({ hours: 1, days: -1 })).toBe(false);
        expect(
            formatDurationAsClock({
                duration: { hours: 1, minutes: 2, seconds: 3 },
            }),
        ).toBe("01:02:03");
        expect(
            formatDurationCompact({ duration: { hours: 1, minutes: 30 } }),
        ).toBe("1h 30m");
        expect(formatDurationCompact({ duration: 0 })).toBe("0s");
        expect(
            formatDuration({
                duration: { hours: 1, minutes: 30 },
                locale: "en",
            }),
        ).toBe("1 hour, 30 minutes");
    });
});

describe("parseDurationText clock text, blanks, and stray characters", () => {
    it.each([
        {
            scenario: "a negative clock",
            value: "-1:30:15",
            expected: { hours: -1, minutes: -30, seconds: -15 },
        },
        {
            scenario: "a clock without hours",
            value: "05:30",
            expected: { minutes: 5, seconds: 30 },
        },
        { scenario: "a trailing space", value: "1h ", expected: { hours: 1 } },
        {
            scenario: "uppercase units",
            value: "1H 30M",
            expected: { hours: 1, minutes: 30 },
        },
    ])("reads $scenario", ({ value, expected }) => {
        expect(parseDurationText(value)).toEqual(expected);
    });

    it.each([
        { scenario: "an empty string", value: "" },
        { scenario: "only spaces", value: "   " },
        { scenario: "only a minus sign", value: "-" },
        { scenario: "a stray character after the unit", value: "1h_" },
    ])("returns undefined for $scenario", ({ value }) => {
        expect(parseDurationText(value)).toBeUndefined();
    });
});
