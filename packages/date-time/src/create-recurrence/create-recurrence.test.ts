import { describe, expect, it } from "vitest";
import { createRecurrence } from "../recurrence.js";

const rule = {
    start: new Date("2026-06-15T09:00:00Z"),
    frequency: "daily" as const,
};

describe("createRecurrence", () => {
    const recurrence = createRecurrence({
        now: () => new Date("2026-06-18T12:00:00Z"),
        timeZone: "Asia/Kolkata",
    });

    it("gives the clock to the next and previous searches", () => {
        expect(recurrence.getNextRecurrenceOccurrence({ rule })).toEqual(
            new Date("2026-06-19T09:00:00Z"),
        );
        expect(recurrence.getPreviousRecurrenceOccurrence({ rule })).toEqual(
            new Date("2026-06-18T09:00:00Z"),
        );
    });

    it.each([
        {
            scenario: "the next occurrence",
            read: () =>
                recurrence
                    .getNextRecurrenceOccurrence({
                        rule,
                        now: "2026-06-15T09:00:00Z",
                    })
                    ?.toISOString(),
            expected: "2026-06-16T09:00:00.000Z",
        },
        {
            scenario: "the previous occurrence",
            read: () =>
                recurrence
                    .getPreviousRecurrenceOccurrence({
                        rule,
                        now: "2026-06-17T10:00:00Z",
                    })
                    ?.toISOString(),
            expected: "2026-06-17T09:00:00.000Z",
        },
        {
            scenario: "the frequency of a parsed rule",
            read: () =>
                recurrence.parseRecurrenceRule(
                    "DTSTART:20260615T090000Z\nRRULE:FREQ=DAILY",
                )?.frequency,
            expected: "daily",
        },
    ])(
        "reads a rule without a zone in UTC for $scenario",
        ({ read, expected }) => {
            expect(read()).toBe(expected);
        },
    );

    it("describes a rule with a non-empty sentence", () => {
        expect(recurrence.describeRecurrenceRule(rule)?.length).toBeGreaterThan(
            0,
        );
    });

    it("lists the occurrences inside a range", () => {
        expect(
            recurrence
                .listRecurrenceOccurrences({
                    rule,
                    start: "2026-06-15T00:00:00Z",
                    end: "2026-06-17T00:00:00Z",
                })
                ?.map((occurrence) => occurrence.toISOString()),
        ).toEqual(["2026-06-15T09:00:00.000Z", "2026-06-16T09:00:00.000Z"]);
    });

    it("formats a rule and reports whether RFC 5545 text is valid", () => {
        expect(recurrence.formatRecurrenceRule(rule)).toContain("FREQ=DAILY");
        expect(
            recurrence.isValidRecurrenceRule(
                "DTSTART:20260615T090000Z\nRRULE:FREQ=DAILY",
            ),
        ).toBe(true);
        expect(recurrence.isValidRecurrenceRule("not a rule")).toBe(false);
    });

    it("throws a RangeError for an invalid time zone", () => {
        expect(() => createRecurrence({ timeZone: "Not/AZone" })).toThrow(
            RangeError,
        );
    });
});
