import { describe, expect, it } from "vitest";
import { getUtcOffset } from "./get-utc-offset.js";

describe("getUtcOffset", () => {
    it("returns whole-minute offsets for modern zones", () => {
        expect(
            getUtcOffset({
                date: "2024-06-15T12:00:00Z",
                timeZone: "Asia/Kolkata",
            }),
        ).toBe(330);
        expect(
            getUtcOffset({ date: "2024-06-15T12:00:00Z", timeZone: "UTC" }),
        ).toBe(0);
        expect(
            getUtcOffset({
                date: "2024-01-15T12:00:00Z",
                timeZone: "America/New_York",
            }),
        ).toBe(-300);
        expect(
            getUtcOffset({
                date: "2024-07-15T12:00:00Z",
                timeZone: "America/New_York",
            }),
        ).toBe(-240);
        expect(
            getUtcOffset({
                date: "2024-06-15T00:00:00Z",
                timeZone: "+05:30",
            }),
        ).toBe(330);
    });

    it("keeps a fractional historical offset", () => {
        expect(
            getUtcOffset({
                date: "1904-06-01T17:32:11.000Z",
                timeZone: "America/Detroit",
            }),
        ).toBeCloseTo(-332.1833333333, 6);
        expect(
            getUtcOffset({
                date: "1900-01-01T00:00:00.000Z",
                timeZone: "Asia/Kolkata",
            }),
        ).toBeCloseTo(321.1666666667, 6);
    });

    it("does not change the input date", () => {
        const date = new Date("2024-06-15T12:00:00.000Z");
        const timeValue = date.getTime();
        const input = Object.freeze({ date, timeZone: "UTC" });

        getUtcOffset(input);

        expect(date.getTime()).toBe(timeValue);
    });

    it("returns undefined for a bad date or a bad zone", () => {
        expect(getUtcOffset({ date: "nope", timeZone: "UTC" })).toBeUndefined();
        expect(
            getUtcOffset({
                date: "2024-06-15T00:00:00Z",
                timeZone: "Mars/Base",
            }),
        ).toBeUndefined();
        expect(
            getUtcOffset({
                date: new Date(Number.NaN),
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });

    it("returns a plain zero for a negative zero offset", () => {
        const offset = getUtcOffset({
            date: "2024-06-15T12:00:00Z",
            timeZone: "-00:00",
        });

        expect(Object.is(offset, 0)).toBe(true);
    });

    it("returns zero for every name that resolves to UTC, on every call", () => {
        for (const timeZone of ["UTC", "Etc/UTC", "Etc/UTC", "Etc/GMT"]) {
            for (const date of [
                "1900-01-01T00:00:00Z",
                "2024-06-15T12:00:00Z",
                "2099-12-31T23:59:59Z",
            ]) {
                expect(Object.is(getUtcOffset({ date, timeZone }), 0)).toBe(
                    true,
                );
            }
        }
    });

    it("still reads a zone that is not UTC after UTC was cached", () => {
        getUtcOffset({ date: "2024-06-15T12:00:00Z", timeZone: "Etc/UTC" });

        expect(
            getUtcOffset({
                date: "2024-06-15T12:00:00Z",
                timeZone: "Europe/London",
            }),
        ).toBe(60);
    });

    it("keeps answering after its zone caches fill and clear", () => {
        const name = "america/new_york";
        const letterIndexes = [...name]
            .map((character, index) => (/[a-z]/.test(character) ? index : -1))
            .filter((index) => index >= 0);
        const offsets = new Set<number | undefined>();
        for (let mask = 0; mask < 600; mask += 1) {
            const characters = [...name];
            letterIndexes.forEach((letterIndex, bit) => {
                if ((mask >> bit) % 2 === 1) {
                    characters[letterIndex] = name[letterIndex]!.toUpperCase();
                }
            });
            offsets.add(
                getUtcOffset({
                    date: new Date("2026-07-01T00:00:00Z"),
                    timeZone: characters.join(""),
                }),
            );
        }
        expect([...offsets]).toEqual([-240]);
    });
});
