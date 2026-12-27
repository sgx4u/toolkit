import { describe, expect, it } from "vitest";
import { isIsoDateTime } from "./is-iso-date-time.js";

describe("isIsoDateTime", () => {
    it("requires Z by default", () => {
        expect(isIsoDateTime("2020-01-01T06:15:00Z")).toBe(true);
        expect(isIsoDateTime("2020-01-01T06:15:00.123Z")).toBe(true);
        expect(isIsoDateTime("2020-01-01T06:15:00+02:00")).toBe(false);
        expect(isIsoDateTime("2020-01-01T06:15:00")).toBe(false);
        expect(isIsoDateTime("2020-01-01T06:15Z")).toBe(false);
    });

    it("honours offset, local and precision", () => {
        expect(
            isIsoDateTime({
                text: "2020-01-01T06:15:00+02:00",
                offset: true,
            }),
        ).toBe(true);
        expect(
            isIsoDateTime({
                text: "2020-01-01T06:15:00+02",
                offset: true,
            }),
        ).toBe(false);
        expect(
            isIsoDateTime({ text: "2020-01-01T06:15:00", local: true }),
        ).toBe(true);
        expect(isIsoDateTime({ text: "2020-01-01T06:15", local: true })).toBe(
            true,
        );
        expect(
            isIsoDateTime({
                text: "2020-01-01T06:15Z",
                precision: -1,
            }),
        ).toBe(true);
        expect(
            isIsoDateTime({
                text: "2020-01-01T06:15:00.123Z",
                precision: 3,
            }),
        ).toBe(true);
        expect(
            isIsoDateTime({
                text: "2020-01-01T06:15:00Z",
                precision: 3,
            }),
        ).toBe(false);
    });

    it("rejects other shapes", () => {
        expect(isIsoDateTime("2020-01-01 06:15:00Z")).toBe(false);
        expect(isIsoDateTime("2020-01-01T06:15:00z")).toBe(false);
        expect(isIsoDateTime("")).toBe(false);
        expect(isIsoDateTime("2020-01-01T06:15:00Z")).toBe(true);
    });
});
