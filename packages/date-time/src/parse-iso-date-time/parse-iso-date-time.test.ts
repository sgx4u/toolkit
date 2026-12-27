import { describe, expect, it } from "vitest";
import { parseIsoDateTime } from "./parse-iso-date-time.js";

describe("parseIsoDateTime", () => {
    it("places an offset, including a basic offset and truncated fractions", () => {
        expect(
            parseIsoDateTime({
                value: "2026-11-26T03:30:00+05:30",
            })?.toISOString(),
        ).toBe("2026-11-25T22:00:00.000Z");
        expect(
            parseIsoDateTime("2026-11-26T03:30:00+0530")?.toISOString(),
        ).toBe("2026-11-25T22:00:00.000Z");
        expect(
            parseIsoDateTime({
                value: "2026-11-26T00:00:00.123456Z",
            })?.toISOString(),
        ).toBe("2026-11-26T00:00:00.123Z");
        expect(
            parseIsoDateTime({ value: "2026-11-26T03:30:00" }),
        ).toBeUndefined();
        expect(
            parseIsoDateTime({
                value: "2026-11-26T03:30:00",
                defaultTimeZone: "Asia/Kolkata",
            })?.toISOString(),
        ).toBe("2026-11-25T22:00:00.000Z");
        expect(
            parseIsoDateTime({
                value: "2026-11-26T03:30:00+00:00[Asia/Kolkata]",
            }),
        ).toBeUndefined();
    });

    it("resolves a New York gap and overlap", () => {
        expect(
            parseIsoDateTime({
                value: "2024-03-10T02:30:00",
                defaultTimeZone: "America/New_York",
            })?.toISOString(),
        ).toBe("2024-03-10T07:30:00.000Z");
        expect(
            parseIsoDateTime({
                value: "2024-03-10T02:30:00",
                defaultTimeZone: "America/New_York",
                disambiguation: "earlier",
            })?.toISOString(),
        ).toBe("2024-03-10T06:30:00.000Z");
        expect(
            parseIsoDateTime({
                value: "2024-03-10T02:30:00",
                defaultTimeZone: "America/New_York",
                disambiguation: "reject",
            }),
        ).toBeUndefined();
        expect(
            parseIsoDateTime({
                value: "2024-11-03T01:30:00",
                defaultTimeZone: "America/New_York",
                disambiguation: "later",
            })?.toISOString(),
        ).toBe("2024-11-03T06:30:00.000Z");
    });

    it("returns undefined for an impossible day, a leap second, or a bad zone", () => {
        expect(
            parseIsoDateTime({ value: "2024-02-30T00:00:00Z" }),
        ).toBeUndefined();
        expect(
            parseIsoDateTime({ value: "2026-12-31T23:59:60Z" }),
        ).toBeUndefined();
        expect(
            parseIsoDateTime({
                value: "2026-11-26T03:30:00",
                defaultTimeZone: "Mars/Base",
            }),
        ).toBeUndefined();
        expect(
            parseIsoDateTime({ value: "-000000-01-01T00:00:00Z" }),
        ).toBeUndefined();
    });

    it("reads an offset with seconds and an expanded year", () => {
        expect(
            parseIsoDateTime({
                value: "1900-01-01T05:21:10.000+05:21:10",
            })?.toISOString(),
        ).toBe("1900-01-01T00:00:00.000Z");
        expect(
            parseIsoDateTime({
                value: "+012345-01-01T00:00:00Z",
            })?.toISOString(),
        ).toBe("+012345-01-01T00:00:00.000Z");
    });

    it("fails fast on a long hostile input", () => {
        const started = Date.now();
        expect(parseIsoDateTime("9".repeat(50_000))).toBeUndefined();
        expect(Date.now() - started).toBeLessThan(3_000);
    });

    it("does not mutate a frozen arguments object", () => {
        const input = Object.freeze({
            value: "2026-11-26T03:30:00+05:30",
        });
        expect(parseIsoDateTime(input)?.toISOString()).toBe(
            "2026-11-25T22:00:00.000Z",
        );
        expect(input).toEqual({ value: "2026-11-26T03:30:00+05:30" });
    });

    it.each([
        "2026-01-01T00:00:00+05:00[Europe/Pariss]",
        "2026-01-01T00:00:00Z[Foo/Bar]",
        "2026-01-01T00:00:00Z[u-ca=japanese]",
        "2026-07-01T00:00:00+00:00[!Europe/Paris]",
        "2026-07-01T00:00:00[!Europe/Pariss]",
    ])("gives undefined for %s", (value) => {
        expect(parseIsoDateTime(value)).toBeUndefined();
    });

    it("reads a zone marked critical with !", () => {
        expect(
            parseIsoDateTime(
                "2026-07-01T02:00:00+02:00[!Europe/Paris]",
            )?.toISOString(),
        ).toBe("2026-07-01T00:00:00.000Z");
        expect(
            parseIsoDateTime(
                "2026-07-01T02:00:00[!Europe/Paris]",
            )?.toISOString(),
        ).toBe("2026-07-01T00:00:00.000Z");
    });
});

describe("parseIsoDateTime Z with a bracketed zone", () => {
    it.each([
        "20261126T100000Z",
        "2026-11-26 10:00:00Z",
        "2026-11-26T10:00:00,5Z",
        "2026-11-26T10:00:00+05",
    ])("does not read the ISO form %s", (value) => {
        expect(parseIsoDateTime(value)).toBeUndefined();
    });

    it.each(["Z", "z"])("reads %s as UTC in any zone", (designator) => {
        expect(
            parseIsoDateTime(
                `2027-03-10T10:00:00${designator}[Europe/Paris]`,
            )?.toISOString(),
        ).toBe("2027-03-10T10:00:00.000Z");
    });

    it("still rejects +00:00 in a zone with another offset", () => {
        expect(
            parseIsoDateTime("2027-03-10T10:00:00+00:00[Europe/Paris]"),
        ).toBeUndefined();
    });
});
