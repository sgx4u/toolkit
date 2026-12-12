import { describe, expect, it } from "vitest";
import { parseISODateTime } from "../index.js";

describe("parseISODateTime", () => {
    it("places an offset, including a basic offset and truncated fractions", () => {
        expect(
            parseISODateTime({
                value: "2026-11-26T03:30:00+05:30",
            })?.toISOString(),
        ).toBe("2026-11-25T22:00:00.000Z");
        expect(
            parseISODateTime({
                value: "2026-11-26T03:30:00+0530",
            })?.toISOString(),
        ).toBe("2026-11-25T22:00:00.000Z");
        expect(
            parseISODateTime({ value: "2024-02-29T00:00:00Z" })?.toISOString(),
        ).toBe("2024-02-29T00:00:00.000Z");
        expect(
            parseISODateTime({ value: "2024-02-29t00:00:00z" })?.toISOString(),
        ).toBe("2024-02-29T00:00:00.000Z");
        expect(
            parseISODateTime({
                value: "2026-11-26T00:00:00.123456Z",
            })?.toISOString(),
        ).toBe("2026-11-26T00:00:00.123Z");
        expect(
            parseISODateTime({
                value: "2026-11-26T00:00:00.1Z",
            })?.toISOString(),
        ).toBe("2026-11-26T00:00:00.100Z");
        expect(
            parseISODateTime({
                value: "0000-01-01T00:00:00.000Z",
            })?.toISOString(),
        ).toBe("0000-01-01T00:00:00.000Z");
        expect(
            parseISODateTime({
                value: "9999-12-31T23:59:59.999Z",
            })?.toISOString(),
        ).toBe("9999-12-31T23:59:59.999Z");
        expect(
            parseISODateTime({ value: "2026-01-31T23:59:59Z" })?.toISOString(),
        ).toBe("2026-01-31T23:59:59.000Z");
    });

    it("requires an offset unless a default zone or a bracketed zone is set", () => {
        expect(
            parseISODateTime({ value: "2026-11-26T03:30:00" }),
        ).toBeUndefined();
        expect(
            parseISODateTime({
                value: "2026-11-26T03:30:00",
                ...{
                    defaultTimeZone: "Asia/Kolkata",
                },
            })?.toISOString(),
        ).toBe("2026-11-25T22:00:00.000Z");
        expect(
            parseISODateTime({
                value: "2026-11-26T03:30:00+05:30[Asia/Kolkata]",
            })?.toISOString(),
        ).toBe("2026-11-25T22:00:00.000Z");
        expect(
            parseISODateTime({
                value: "2026-11-26T03:30:00[Asia/Kolkata]",
            })?.toISOString(),
        ).toBe("2026-11-25T22:00:00.000Z");
        expect(
            parseISODateTime({
                value: "2026-11-26T03:30:00+00:00[Asia/Kolkata]",
            }),
        ).toBeUndefined();
        expect(() =>
            parseISODateTime({
                value: "2026-11-26T03:30:00",
                defaultTimeZone: "Mars/Base",
            }),
        ).toThrow(RangeError);
    });

    it("resolves a New York gap and overlap", () => {
        const zone = { defaultTimeZone: "America/New_York" };

        expect(
            parseISODateTime({
                value: "2024-03-10T02:30:00",
                ...{
                    ...zone,
                    disambiguation: "compatible",
                },
            })?.toISOString(),
        ).toBe("2024-03-10T07:30:00.000Z");
        expect(
            parseISODateTime({
                value: "2024-03-10T02:30:00",
                ...{
                    ...zone,
                    disambiguation: "earlier",
                },
            })?.toISOString(),
        ).toBe("2024-03-10T06:30:00.000Z");
        expect(
            parseISODateTime({
                value: "2024-03-10T02:30:00",
                ...{
                    ...zone,
                    disambiguation: "reject",
                },
            }),
        ).toBeUndefined();
        expect(
            parseISODateTime({
                value: "2024-11-03T01:30:00",
                ...zone,
            })?.toISOString(),
        ).toBe("2024-11-03T05:30:00.000Z");
        expect(
            parseISODateTime({
                value: "2024-11-03T01:30:00",
                ...{
                    ...zone,
                    disambiguation: "later",
                },
            })?.toISOString(),
        ).toBe("2024-11-03T06:30:00.000Z");
        expect(
            parseISODateTime({
                value: "2024-09-08T00:00:00",
                ...{
                    defaultTimeZone: "America/Santiago",
                },
            })?.toISOString(),
        ).toBe("2024-09-08T04:00:00.000Z");
    });

    it("returns undefined for an impossible day or malformed text", () => {
        const rejected = [
            "",
            "2024-02-30T00:00:00Z",
            "2023-02-29T00:00:00Z",
            "1900-02-29T00:00:00Z",
            "2026-04-31T00:00:00Z",
            "2026-11-26T24:00:00Z",
            "2026-11-26 03:30:00Z",
            "2026-11-26T03:30:00+24:00",
            "not a date",
        ];

        for (const value of rejected) {
            expect(parseISODateTime({ value: value })).toBeUndefined();
        }
    });

    it("throws when the text is not a string or disambiguation is unknown", () => {
        expect(() =>
            parseISODateTime({ value: 1 as unknown as string }),
        ).toThrow(TypeError);
        expect(() =>
            parseISODateTime({
                value: "2026-11-26T00:00:00Z",
                ...{
                    disambiguation: "soon" as "reject",
                },
            }),
        ).toThrow(RangeError);
    });
});

describe("parseISODateTime rejected wall times", () => {
    it("returns undefined for a skipped wall time when disambiguation rejects it", () => {
        expect(
            parseISODateTime({
                value: "2024-03-10T02:30:00",
                defaultTimeZone: "America/New_York",
                disambiguation: "reject",
            }),
        ).toBeUndefined();
    });
});

describe("parseISODateTime offsets, optional seconds, and zone names", () => {
    it.each([
        {
            scenario: "a negative offset",
            value: "2026-01-01T10:30:00-05:00",
            expected: "2026-01-01T15:30:00.000Z",
        },
        {
            scenario: "no seconds",
            value: "2026-01-01T10:30+05:30",
            expected: "2026-01-01T05:00:00.000Z",
        },
    ])("reads $scenario", ({ value, expected }) => {
        expect(parseISODateTime({ value })?.toISOString()).toBe(expected);
    });

    it.each([
        {
            scenario: "an offset with an unknown zone name",
            value: "2026-01-01T10:30:00+05:30[Not/AZone]",
        },
        {
            scenario: "an unknown zone name alone",
            value: "2026-01-01T10:30:00[Not/AZone]",
        },
    ])("returns undefined for $scenario", ({ value }) => {
        expect(parseISODateTime({ value })).toBeUndefined();
    });
});

describe("parseISODateTime options, offsets with seconds, and expanded years", () => {
    it("reports a bad default zone even when the text does not match", () => {
        expect(() =>
            parseISODateTime({ value: "nope", defaultTimeZone: "Mars/Base" }),
        ).toThrow(
            'parseISODateTime: expected "defaultTimeZone" to be an IANA time zone or ±HH:mm offset, but received "Mars/Base".',
        );
        expect(() =>
            parseISODateTime({
                value: "nope",
                disambiguation: "x" as never,
            }),
        ).toThrow(RangeError);
    });

    it("reads an offset with seconds", () => {
        expect(
            parseISODateTime({
                value: "1900-01-01T05:21:10.000+05:21:10",
            })?.toISOString(),
        ).toBe("1900-01-01T00:00:00.000Z");
        expect(
            parseISODateTime({
                value: "1900-01-01T05:21:10-052110",
            })?.toISOString(),
        ).toBe("1900-01-01T10:42:20.000Z");
        expect(
            parseISODateTime({ value: "1900-01-01T05:21:10+05:21:60" }),
        ).toBeUndefined();
    });

    it("reads an expanded year and rejects minus zero", () => {
        expect(
            parseISODateTime({
                value: "+012345-01-01T00:00:00Z",
            })?.toISOString(),
        ).toBe("+012345-01-01T00:00:00.000Z");
        expect(
            parseISODateTime({
                value: "-000001-01-01T00:00:00Z",
            })?.toISOString(),
        ).toBe("-000001-01-01T00:00:00.000Z");
        expect(
            parseISODateTime({ value: "-000000-01-01T00:00:00Z" }),
        ).toBeUndefined();
        expect(
            parseISODateTime({ value: "12345-01-01T00:00:00Z" }),
        ).toBeUndefined();
    });

    it("returns undefined for an instant outside the Date range", () => {
        expect(
            parseISODateTime({ value: "+275760-09-13T00:00:00.001Z" }),
        ).toBeUndefined();
        expect(
            parseISODateTime({ value: "+275760-09-13T00:00:00Z" })?.getTime(),
        ).toBe(8.64e15);
        expect(
            parseISODateTime({
                value: "+275760-09-13T12:00:00",
                defaultTimeZone: "America/New_York",
            }),
        ).toBeUndefined();
    });
});
