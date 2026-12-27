import { describe, expect, it } from "vitest";
import { formatDurationCompact } from "./format-duration-compact.js";

describe("formatDurationCompact", () => {
    it("writes the two largest units separated by a space", () => {
        expect(
            formatDurationCompact({ duration: { hours: 1, minutes: 30 } }),
        ).toBe("1h 30m");
        expect(
            formatDurationCompact({
                duration: { hours: 1, minutes: 30 },
                maximumUnitCount: 2,
                separator: " ",
            }),
        ).toBe("1h 30m");
        expect(formatDurationCompact({ duration: 5_400_000 })).toBe("1h 30m");
        expect(formatDurationCompact(5_400_000)).toBe("1h 30m");
        expect(formatDurationCompact({ duration: 0 })).toBe("0s");
        expect(formatDurationCompact({ duration: {} })).toBe("0s");
    });

    it("stops after the default two units and keeps a custom separator", () => {
        expect(
            formatDurationCompact({
                duration: { days: 1, hours: 2, minutes: 3 },
            }),
        ).toBe("1d 2h");
        expect(
            formatDurationCompact({
                duration: { days: 366, hours: 1 },
                separator: ", ",
            }),
        ).toBe("366d, 1h");
        expect(
            formatDurationCompact({ duration: { hours: -1, minutes: -30 } }),
        ).toBe("-1h -30m");
        expect(
            formatDurationCompact({ duration: { years: 1, months: 1 } }),
        ).toBe("1y 1mo");
    });

    it("returns undefined for a mixed-sign duration", () => {
        expect(
            formatDurationCompact({ duration: { hours: 1, days: -1 } }),
        ).toBeUndefined();
    });
});

describe("formatDurationCompact invalid input", () => {
    it.each([
        {
            scenario: "a NaN millisecond count",
            duration: Number.NaN,
            maximumUnitCount: 2,
        },
        {
            scenario: "an unusable duration object",
            duration: { hours: 1, extra: 1 } as never,
            maximumUnitCount: 2,
        },
    ])("returns undefined for $scenario", ({ duration, maximumUnitCount }) => {
        expect(
            formatDurationCompact({ duration, maximumUnitCount }),
        ).toBeUndefined();
    });

    it("formats a plain millisecond count", () => {
        expect(formatDurationCompact({ duration: 90_000 })).toBe("1m 30s");
    });
});

describe("formatDurationCompact plain millisecond counts", () => {
    it.each([
        {
            scenario: "positive",
            duration: 90_061_001,
            expected: "1d 1h 1m 1s 1ms",
        },
        {
            scenario: "negative",
            duration: -90_061_001,
            expected: "-1d -1h -1m -1s -1ms",
        },
    ])("splits a $scenario count into every unit", ({ duration, expected }) => {
        expect(formatDurationCompact({ duration, maximumUnitCount: 6 })).toBe(
            expected,
        );
    });
});

describe("formatDurationCompact invalid options", () => {
    it.each([0, 1.5, Number.NaN, Number.POSITIVE_INFINITY])(
        "returns undefined for a maximumUnitCount of %s",
        (maximumUnitCount) => {
            expect(
                formatDurationCompact({
                    duration: { hours: 1 },
                    maximumUnitCount,
                }),
            ).toBeUndefined();
        },
    );
});

describe("formatDurationCompact writes plain decimal text", () => {
    it("never writes an exponent for a tiny or a huge value", () => {
        expect(formatDurationCompact({ duration: 1e-7 })).toBe("0.0000001ms");
        expect(formatDurationCompact({ duration: 1.5e-7 })).toBe(
            "0.00000015ms",
        );
        expect(formatDurationCompact({ duration: -1e-7 })).toBe("-0.0000001ms");
        expect(
            formatDurationCompact({ duration: { milliseconds: 1e-7 } }),
        ).toBe("0.0000001ms");
        expect(formatDurationCompact({ duration: { days: 1e21 } })).toBe(
            `1${"0".repeat(21)}d`,
        );
        expect(formatDurationCompact({ duration: { days: 1.5e21 } })).toBe(
            `15${"0".repeat(20)}d`,
        );
        expect(formatDurationCompact({ duration: { days: -1e21 } })).toBe(
            `-1${"0".repeat(21)}d`,
        );
        expect(formatDurationCompact({ duration: { years: 1.2345e21 } })).toBe(
            `12345${"0".repeat(17)}y`,
        );
    });

    it("leaves a number that has no exponent as it is", () => {
        expect(formatDurationCompact({ duration: { seconds: 1.5 } })).toBe(
            "1.5s",
        );
    });

    it("does not change a frozen duration", () => {
        const duration = Object.freeze({ hours: 1, minutes: 30 });

        expect(formatDurationCompact(duration)).toBe("1h 30m");
        expect(duration).toEqual({ hours: 1, minutes: 30 });
    });
});

describe("formatDurationCompact fractional milliseconds", () => {
    it.each([
        { duration: 1500.3, expected: "1s 500.3ms" },
        { duration: -1500.3, expected: "-1s -500.3ms" },
        { duration: 1999.9999999, expected: "2s" },
        { duration: 0.25, expected: "0.25ms" },
    ])("writes $duration without binary noise", ({ duration, expected }) => {
        expect(formatDurationCompact(duration)).toBe(expected);
    });
});
