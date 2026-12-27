import { describe, expect, it } from "vitest";
import {
    dateFromInstant,
    readDateInput,
    readNowInput,
} from "./date-input.util.js";

describe("readDateInput", () => {
    it("reads a Date, a timestamp and a strict ISO string", () => {
        const instant = Date.UTC(2026, 4, 1, 12);
        expect(readDateInput({ value: new Date(instant) })?.getTime()).toBe(
            instant,
        );
        expect(readDateInput({ value: instant })?.getTime()).toBe(instant);
        expect(
            readDateInput({
                value: "2026-05-01",
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-05-01T00:00:00.000Z");
        expect(
            readDateInput({ value: "2026-05-01T12:00:00Z" })?.toISOString(),
        ).toBe("2026-05-01T12:00:00.000Z");
    });

    it("returns undefined for a value that is not a real date", () => {
        expect(readDateInput({ value: new Date(Number.NaN) })).toBeUndefined();
        expect(readDateInput({ value: "2026-02-30" })).toBeUndefined();
        expect(readDateInput({ value: "not a date" })).toBeUndefined();
        expect(readDateInput({ value: true })).toBeUndefined();
    });

    it("returns undefined for a date-only string in an unusable zone", () => {
        expect(
            readDateInput({ value: "2026-05-01", timeZone: "Not/AZone" }),
        ).toBeUndefined();
    });

    it("does not share the input Date", () => {
        const input = new Date("2026-05-01T00:00:00Z");
        const result = readDateInput({ value: input });

        expect(result).not.toBe(input);
        expect(result?.getTime()).toBe(input.getTime());
    });
});

describe("readNowInput", () => {
    it("reads the clock when now is omitted", () => {
        const before = Date.now();
        const now = readNowInput({ now: undefined, timeZone: "UTC" });
        const after = Date.now();

        expect(now).toBeInstanceOf(Date);
        expect(now!.getTime()).toBeGreaterThanOrEqual(before);
        expect(now!.getTime()).toBeLessThanOrEqual(after);
    });

    it("returns undefined when now is not a real date", () => {
        expect(
            readNowInput({ now: "2026-02-30", timeZone: "UTC" }),
        ).toBeUndefined();
    });
});

describe("dateFromInstant", () => {
    it("returns a Date inside the range and undefined outside it", () => {
        expect(dateFromInstant(0)?.getTime()).toBe(0);
        expect(dateFromInstant(8_640_000_000_000_001)).toBeUndefined();
        expect(dateFromInstant(Number.NaN)).toBeUndefined();
    });
});
