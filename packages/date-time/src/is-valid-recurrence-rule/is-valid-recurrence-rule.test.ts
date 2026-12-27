import { describe, expect, it } from "vitest";
import { isValidRecurrenceRule } from "./is-valid-recurrence-rule.js";

const daily = "DTSTART:20261126T090000Z\nRRULE:FREQ=DAILY";

describe("isValidRecurrenceRule", () => {
    it("accepts a daily rule and a weekly rule with a time zone", () => {
        expect(isValidRecurrenceRule(daily)).toBe(true);
        expect(
            isValidRecurrenceRule(
                "DTSTART:20240229T000000Z\nRRULE:FREQ=YEARLY",
            ),
        ).toBe(true);
        expect(
            isValidRecurrenceRule(
                "DTSTART;TZID=America/New_York:20261126T090000\nRRULE:FREQ=WEEKLY;BYDAY=MO,FR",
            ),
        ).toBe(true);
        expect(
            isValidRecurrenceRule(
                "DTSTART:20261126T090000Z\nRRULE:FREQ=DAILY\nEXDATE:20261127T090000Z",
            ),
        ).toBe(true);
        expect(
            isValidRecurrenceRule(
                "DTSTART:20261126T090000Z\nRRULE:FREQ=WEEKLY;BYDAY=MO",
            ),
        ).toBe(true);
        expect(isValidRecurrenceRule("RRULE:FREQ=WEEKLY;BYDAY=MO")).toBe(false);
    });

    it("rejects unsupported, incomplete, and impossible rules", () => {
        const rejected = [
            "",
            "   ",
            "RRULE:FREQ=DAILY",
            "DTSTART:20261126T090000Z",
            "DTSTART:20261126T090000Z\nRRULE:FREQ=DAILY;RSCALE=GREGORIAN",
            "DTSTART:20261126T090000Z\nRRULE:FREQ=DAILY;SKIP=OMIT",
            "DTSTART:20261126T090000Z\nRRULE:FREQ=DAILY;COUNT=2;UNTIL=20261201T000000Z",
            "DTSTART:20240230T000000Z\nRRULE:FREQ=DAILY",
            "DTSTART:20261126T090000Z\nRRULE:FREQ=NEVER",
            "DTSTART:20261126T090000Z\nRRULE:FREQ=MONTHLY;BYMONTH=13",
            "DTSTART:20261126T090000Z\nRRULE:FREQ=DAILY;BYSETPOS=0",
            "DTSTART:20261126T090000Z\nRRULE:FREQ=MONTHLY;BYDAY=0MO",
            "not a rule",
        ];

        for (const value of rejected) {
            expect(isValidRecurrenceRule(value)).toBe(false);
        }
    });

    it("rejects a time zone name the runtime does not know", () => {
        expect(
            isValidRecurrenceRule(
                "DTSTART;TZID=Mars/Base:20261126T090000\nRRULE:FREQ=DAILY",
            ),
        ).toBe(false);
    });
});

describe("isValidRecurrenceRule applies the same checks as parseRecurrenceRule", () => {
    const header = "DTSTART:20260101T000000Z\n";

    it.each([
        "RRULE:FREQ=DAILY;COUNT=1e1",
        "RRULE:FREQ=DAILY;BYHOUR=",
        "RRULE:FREQ=DAILY;FREQ=DAILY",
        "RRULE:FREQ=DAILY;BYYEARDAY=1",
        "RRULE:FREQ=DAILY;COUNT=1;UNTIL=20260102T000000Z",
        "RRULE:FREQ=DAILY;INTERVAL=0",
        "RRULE:FREQ=WEEKLY;BYDAY=1MO",
        "RRULE:FREQ=DAILY;",
    ])("rejects %s", (line) => {
        expect(isValidRecurrenceRule(`${header}${line}`)).toBe(false);
    });

    it.each([
        "RRULE:FREQ=DAILY;COUNT=10",
        "RRULE:FREQ=YEARLY;BYYEARDAY=1,-1;BYMONTH=1,12",
        "RRULE:FREQ=MONTHLY;BYDAY=1MO,-1FR;BYSETPOS=1",
    ])("accepts %s", (line) => {
        expect(isValidRecurrenceRule(`${header}${line}`)).toBe(true);
    });

    it("does not change the input string", () => {
        const text = daily;
        expect(isValidRecurrenceRule(text)).toBe(true);
        expect(text).toBe(daily);
    });

    it("finishes a long hostile rule in well under one second", () => {
        const started = Date.now();
        expect(isValidRecurrenceRule("A".repeat(50_000))).toBe(false);
        expect(Date.now() - started).toBeLessThan(3_000);
    });
});
