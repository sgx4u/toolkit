import { describe, expect, it } from "vitest";
import { isValidDuration } from "./is-valid-duration.js";

describe("isValidDuration", () => {
    it("accepts hours and minutes", () => {
        expect(isValidDuration({ hours: 1, minutes: 30 })).toBe(true);
    });

    it("accepts zero and a fraction on the smallest clock field", () => {
        expect(isValidDuration({ hours: 0 })).toBe(true);
        expect(isValidDuration({ hours: -1 })).toBe(true);
        expect(isValidDuration({ hours: 1.5 })).toBe(true);
        expect(isValidDuration({ hours: 1, minutes: 1.5 })).toBe(true);
        expect(isValidDuration({ milliseconds: 0.5 })).toBe(true);
    });

    it("returns false for a value that is not a duration", () => {
        const rejected = [
            null,
            undefined,
            "P1D",
            1,
            [],
            { hours: 1, minutes: -30 },
            { days: 1.5 },
            { hours: 1.5, minutes: 1 },
            { hours: Number.POSITIVE_INFINITY },
            { weeks: 1.5 },
            { foo: 1 },
        ];
        for (const value of rejected) {
            expect(isValidDuration(value)).toBe(false);
        }
    });

    it("accepts an empty object as a zero duration", () => {
        expect(isValidDuration({})).toBe(true);
        expect(isValidDuration({ years: 0, months: 0, days: 0 })).toBe(true);
    });
});

describe("isValidDuration instances and prototypes", () => {
    class Length {
        hours = 1;
    }

    it.each([
        { scenario: "a Date", value: new Date(0) },
        { scenario: "a Map", value: new Map() },
        { scenario: "an instance of a class", value: new Length() },
        {
            scenario: "an object that inherits its fields",
            value: Object.create({ hours: Number.NaN }) as object,
        },
    ])("rejects $scenario", ({ value }) => {
        expect(isValidDuration(value)).toBe(false);
    });

    it("accepts an object without a prototype", () => {
        const duration = Object.assign(Object.create(null) as object, {
            hours: 1,
        });

        expect(isValidDuration(duration)).toBe(true);
    });
});

describe("isValidDuration getters", () => {
    it("does not catch an error thrown by a getter on the caller's object", () => {
        const duration = {
            get hours(): number {
                throw new Error("getter failed");
            },
        };

        expect(() => isValidDuration(duration)).toThrow("getter failed");
    });

    it("does not change a frozen duration", () => {
        const duration = Object.freeze({ hours: 1, minutes: 30 });

        expect(isValidDuration(duration)).toBe(true);
        expect(duration).toEqual({ hours: 1, minutes: 30 });
    });
});

describe("isValidDuration undefined fields", () => {
    it("treats a field that is undefined as left out", () => {
        expect(isValidDuration({ hours: 1, minutes: undefined })).toBe(true);
        expect(isValidDuration({ hours: 1.5, minutes: undefined })).toBe(true);
        expect(isValidDuration({ hours: 1, foo: undefined })).toBe(true);
    });
});
