import { describe, expect, it } from "vitest";
import { formatUtcOffset } from "../index.js";

describe("formatUtcOffset", () => {
    it("writes an extended offset and keeps zero as +00:00", () => {
        expect(formatUtcOffset({ offsetMinutes: 330 })).toBe("+05:30");
        expect(formatUtcOffset({ offsetMinutes: 0 })).toBe("+00:00");
        expect(formatUtcOffset({ offsetMinutes: 0, style: "extended" })).toBe(
            "+00:00",
        );
        expect(formatUtcOffset({ offsetMinutes: 0, useZForZero: false })).toBe(
            "+00:00",
        );
        expect(formatUtcOffset({ offsetMinutes: 0, useZForZero: true })).toBe(
            "Z",
        );
        expect(formatUtcOffset({ offsetMinutes: -332.4 })).toBe("-05:32");
    });

    it("writes basic and short forms, dropping a zero minute part", () => {
        expect(formatUtcOffset({ offsetMinutes: 330, style: "basic" })).toBe(
            "+0530",
        );
        expect(formatUtcOffset({ offsetMinutes: -90, style: "short" })).toBe(
            "-1:30",
        );
        expect(formatUtcOffset({ offsetMinutes: 300, style: "short" })).toBe(
            "+5",
        );
        expect(formatUtcOffset({ offsetMinutes: -300, style: "short" })).toBe(
            "-5",
        );
    });

    it("returns undefined for a non-number offset and throws for an unknown style", () => {
        expect(
            formatUtcOffset({ offsetMinutes: "5" as never }),
        ).toBeUndefined();
        expect(formatUtcOffset({ offsetMinutes: Number.NaN })).toBeUndefined();
        expect(() =>
            formatUtcOffset({ offsetMinutes: 0, style: "wide" as never }),
        ).toThrow(RangeError);
    });
});

describe("formatUtcOffset rounding and option order", () => {
    it("rounds a fraction to the nearest minute before splitting it", () => {
        expect(formatUtcOffset({ offsetMinutes: 119.6 })).toBe("+02:00");
        expect(formatUtcOffset({ offsetMinutes: -119.6 })).toBe("-02:00");
        expect(formatUtcOffset({ offsetMinutes: 330.4 })).toBe("+05:30");
        expect(formatUtcOffset({ offsetMinutes: 59.5, style: "basic" })).toBe(
            "+0100",
        );
        expect(formatUtcOffset({ offsetMinutes: 119.6, style: "short" })).toBe(
            "+2",
        );
    });

    it("never writes a negative zero", () => {
        expect(formatUtcOffset({ offsetMinutes: -0.4 })).toBe("+00:00");
        expect(
            formatUtcOffset({ offsetMinutes: -0.4, useZForZero: true }),
        ).toBe("Z");
    });

    it("reports a bad style even when the offset is not a number", () => {
        expect(() =>
            formatUtcOffset({
                offsetMinutes: Number.NaN,
                style: "long" as never,
            }),
        ).toThrow(RangeError);
    });
});

describe("formatUtcOffset offsets of a day or more", () => {
    it.each([1e308, 1e9, 1500, 1439.6, -1439.6, -1500, 1440])(
        "returns undefined for %s",
        (offsetMinutes) => {
            expect(formatUtcOffset({ offsetMinutes })).toBeUndefined();
        },
    );

    it("writes the largest offset of a day", () => {
        expect(formatUtcOffset({ offsetMinutes: 1439.4 })).toBe("+23:59");
        expect(formatUtcOffset({ offsetMinutes: -1439 })).toBe("-23:59");
    });
});
