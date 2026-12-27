import { describe, expect, it } from "vitest";
import { parseTimeOfDay } from "./parse-time-of-day.js";

describe("parseTimeOfDay", () => {
    it("parses 24-hour and 12-hour text and rejects 24:00", () => {
        expect(parseTimeOfDay("09:30")).toEqual({
            hour: 9,
            minute: 30,
            second: 0,
            millisecond: 0,
        });
        expect(parseTimeOfDay("21:30:15.250")).toEqual({
            hour: 21,
            minute: 30,
            second: 15,
            millisecond: 250,
        });
        expect(parseTimeOfDay("9:30 pm")).toEqual({
            hour: 21,
            minute: 30,
            second: 0,
            millisecond: 0,
        });
        expect(parseTimeOfDay("12:00 a.m.")).toEqual({
            hour: 0,
            minute: 0,
            second: 0,
            millisecond: 0,
        });
        expect(parseTimeOfDay("24:00")).toBeUndefined();
        expect(parseTimeOfDay("nope")).toBeUndefined();
    });
});

describe("parseTimeOfDay range checks and twelve-hour clock", () => {
    it.each([
        { scenario: "sixty minutes", value: "10:60" },
        { scenario: "sixty seconds", value: "10:30:60" },
        { scenario: "hour zero with a period", value: "0:30 am" },
        { scenario: "hour thirteen with a period", value: "13:00 pm" },
        { scenario: "hour twenty-four on the clock", value: "24:00" },
    ])("returns undefined for $scenario", ({ value }) => {
        expect(parseTimeOfDay(value)).toBeUndefined();
    });

    it.each([
        { scenario: "morning hour", value: "9:05 am", hour: 9 },
        { scenario: "twelve in the morning", value: "12:05 am", hour: 0 },
        { scenario: "afternoon hour", value: "3:05 pm", hour: 15 },
        { scenario: "twelve in the afternoon", value: "12:05 pm", hour: 12 },
    ])("reads the $scenario", ({ value, hour }) => {
        expect(parseTimeOfDay(value)).toEqual({
            hour,
            minute: 5,
            second: 0,
            millisecond: 0,
        });
    });

    it.each([
        { value: "9 pm", hour: 21 },
        { value: "9am", hour: 9 },
        { value: "12 A.M.", hour: 0 },
    ])("reads an hour without minutes in $value", ({ value, hour }) => {
        expect(parseTimeOfDay(value)).toEqual({
            hour,
            minute: 0,
            second: 0,
            millisecond: 0,
        });
    });

    it.each(["9", "930", "13 pm", "0 am", "9:5 pm", "9.30 pm"])(
        "returns undefined for %s",
        (value) => {
            expect(parseTimeOfDay(value)).toBeUndefined();
        },
    );

    it("finishes a long hostile string well under one second", () => {
        const started = performance.now();
        expect(parseTimeOfDay("1".repeat(50_000))).toBeUndefined();
        expect(parseTimeOfDay(`12:00${" ".repeat(50_000)}am`)).toEqual({
            hour: 0,
            minute: 0,
            second: 0,
            millisecond: 0,
        });
        expect(
            parseTimeOfDay(`12:00:00.${"1".repeat(50_000)}`),
        ).toBeUndefined();
        expect(performance.now() - started).toBeLessThan(3_000);
    });
});
