import { describe, expect, it } from "vitest";
import { getCountryOfTimeZone } from "../get-country-of-time-zone/get-country-of-time-zone.js";
import { listTimeZones } from "../list-time-zones/list-time-zones.js";
import { timeZoneAliasesByCountryText } from "../data/iana-time-zones.data.js";
import { normalizeTimeZone } from "./normalize-time-zone.js";

describe("normalizeTimeZone", () => {
    it.each([
        ["Asia/Calcutta", "Asia/Kolkata"],
        ["Europe/Kiev", "Europe/Kyiv"],
        ["Asia/Saigon", "Asia/Ho_Chi_Minh"],
        ["America/Buenos_Aires", "America/Argentina/Buenos_Aires"],
        ["US/Pacific", "America/Los_Angeles"],
        ["America/Montreal", "America/Toronto"],
        ["Iceland", "Atlantic/Reykjavik"],
        ["Africa/Timbuktu", "Africa/Bamako"],
        ["America/Coral_Harbour", "America/Atikokan"],
        ["Pacific/Truk", "Pacific/Chuuk"],
        ["Pacific/Johnston", "Pacific/Honolulu"],
        ["asia/calcutta", "Asia/Kolkata"],
        ["EUROPE/OSLO", "Europe/Oslo"],
    ])("returns the current name of %s", (timeZone, current) => {
        expect(normalizeTimeZone(timeZone)).toBe(current);
    });

    it("keeps every current name", () => {
        for (const zone of listTimeZones()) {
            expect(normalizeTimeZone(zone)).toBe(zone);
        }
    });

    it("gives every alias a listed zone with the same clocks", () => {
        const listed = new Set(listTimeZones());
        const aliases = timeZoneAliasesByCountryText
            .split("\n")
            .flatMap((line) => line.slice(3).split(","))
            .map((entry) => entry.split("=")[0] as string);
        const readClock = (timeZone: string, date: Date): string =>
            date.toLocaleString("en-US", { timeZone });
        expect(aliases.length).toBeGreaterThan(100);
        for (const alias of aliases) {
            const current = normalizeTimeZone(alias) as string;
            expect(listed.has(current)).toBe(true);
            if (alias !== "Pacific/Johnston") {
                expect(getCountryOfTimeZone(current)).toBe(
                    getCountryOfTimeZone(alias),
                );
            }
            for (const month of [0, 6]) {
                const date = new Date(Date.UTC(2026, month, 1));
                expect(readClock(current, date)).toBe(readClock(alias, date));
            }
        }
    });

    it("has one name for UTC", () => {
        for (const name of [
            "UTC",
            "utc",
            "Etc/UTC",
            "GMT",
            "Etc/GMT",
            "Zulu",
        ]) {
            expect(normalizeTimeZone(name)).toBe("UTC");
        }
    });

    it("writes a fixed offset one way", () => {
        for (const offset of ["+05:30", "+0530"]) {
            expect(normalizeTimeZone(offset)).toBe("+05:30");
        }
        expect(normalizeTimeZone("-03")).toBe("-03:00");
        expect(normalizeTimeZone("+25:00")).toBeUndefined();
    });

    it("keeps other zones and refuses unknown names", () => {
        expect(normalizeTimeZone("CET")).toBe("CET");
        expect(normalizeTimeZone("Etc/GMT+5")).toBe("Etc/GMT+5");
        expect(normalizeTimeZone("Mars/Olympus")).toBeUndefined();
        expect(normalizeTimeZone("")).toBeUndefined();
    });
});
