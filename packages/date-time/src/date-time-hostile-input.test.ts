import { describe, expect, it } from "vitest";
import {
    findDatesInText,
    parseCronExpression,
    parseDateWithPattern,
    parseDurationText,
    parseHttpDate,
    parseIsoDate,
    parseIsoDateTime,
    parseIsoDuration,
    parseLocaleDate,
    parseNaturalDate,
    parseNaturalDateRange,
    parseRecurrenceRule,
    parseRfc2822Date,
    parseTimeOfDay,
    parseUtcOffset,
    toDate,
} from "./index.js";

const hostileLength = 50_000;
const timeLimitMs = 1_000;

function timed<T>(run: () => T): T {
    const started = performance.now();
    const result = run();
    expect(performance.now() - started).toBeLessThan(timeLimitMs);
    return result;
}

describe("hostile parser input", () => {
    it("finishes parseHttpDate on long almost-matching text", () => {
        const value = `Thu, 26 Nov 2026 12:00:00 GMT${" ".repeat(hostileLength)}x`;
        expect(timed(() => parseHttpDate(value))).toBeUndefined();
    });

    it("finishes parseRfc2822Date on long comment-like text", () => {
        const value = `Thu, 26 Nov 2026 12:00:00 +0000 ${"(comment)".repeat(5_000)}!`;
        expect(timed(() => parseRfc2822Date(value))).toBeUndefined();
    });

    it("finishes parseIsoDuration on a long digit run", () => {
        const value = `P${"9".repeat(hostileLength)}Y`;
        expect(timed(() => parseIsoDuration(value))).toBeUndefined();
    });

    it("finishes parseDurationText on a long digit and unit run", () => {
        const value = `${"1h ".repeat(16_000)}!`;
        expect(timed(() => parseDurationText(value))).toBeUndefined();
    });

    it("finishes parseCronExpression on a long field list", () => {
        const value = `${"1,".repeat(25_000)}1 * * * *`;
        expect(timed(() => parseCronExpression(value))?.minutes).toEqual([1]);
    });

    it("finishes parseRecurrenceRule on long folded text", () => {
        const value = `DTSTART:20261126T090000Z\nRRULE:FREQ=DAILY;${"X".repeat(hostileLength)}`;
        expect(timed(() => parseRecurrenceRule(value))).toBeUndefined();
    });

    it("finishes parseNaturalDate on long word text", () => {
        const value = `${"from here to there ".repeat(2_500)}tomorrow`;
        expect(
            timed(() =>
                parseNaturalDate({
                    text: value,
                    now: "2026-11-26T12:00:00Z",
                    timeZone: "UTC",
                }),
            ),
        ).toBeUndefined();
    });

    it("finishes parseNaturalDateRange on long word text", () => {
        const value = `${"next monday ".repeat(4_000)}x`;
        expect(
            timed(() =>
                parseNaturalDateRange({
                    text: value,
                    now: "2026-11-26T12:00:00Z",
                    timeZone: "UTC",
                }),
            ),
        ).toBeUndefined();
    });

    it("finishes findDatesInText on long word text", () => {
        const value = `${"word ".repeat(10_000)}tomorrow`;
        expect(
            timed(() =>
                findDatesInText({
                    text: value,
                    now: "2026-11-26T12:00:00Z",
                    timeZone: "UTC",
                }),
            ).length,
        ).toBeGreaterThan(0);
    });

    it("finishes parseDateWithPattern on long unmatched text", () => {
        expect(
            timed(() =>
                parseDateWithPattern({
                    value: "a".repeat(hostileLength),
                    pattern: "yyyy-MM-dd HH:mm:ss",
                    timeZone: "UTC",
                }),
            ),
        ).toBeUndefined();
    });

    it("finishes parseLocaleDate on long unmatched text", () => {
        expect(
            timed(() =>
                parseLocaleDate({
                    value: `${"1/".repeat(25_000)}x`,
                    locale: "en-US",
                    timeZone: "UTC",
                }),
            ),
        ).toBeUndefined();
    });

    it("finishes parseTimeOfDay on long unmatched text", () => {
        expect(
            timed(() => parseTimeOfDay(`${"1".repeat(hostileLength)}:00`)),
        ).toBeUndefined();
    });

    it("finishes parseIsoDate and parseIsoDateTime on long unmatched text", () => {
        const value = `2026-11-26T${"0".repeat(hostileLength)}Z`;
        expect(timed(() => parseIsoDate(value))).toBeUndefined();
        expect(timed(() => parseIsoDateTime(value))).toBeUndefined();
    });

    it("finishes parseUtcOffset and toDate on long unmatched text", () => {
        const value = `+${"0".repeat(hostileLength)}`;
        expect(timed(() => parseUtcOffset(value))).toBeUndefined();
        expect(timed(() => toDate(value))).toBeUndefined();
    });
});
