import { describe, expect, it } from "vitest";
import { isValidTimeZone } from "../is-valid-time-zone/is-valid-time-zone.js";
import { listTimeZones } from "./list-time-zones.js";

describe("listTimeZones", () => {
    it("returns a sorted list of IANA zone names", () => {
        const zones = listTimeZones();
        expect(zones.length).toBeGreaterThan(300);
        expect(zones).toEqual([...zones].sort());
        expect(zones).toContain("Asia/Kolkata");
        expect(zones).toContain("Europe/Amsterdam");
        expect(zones).not.toContain("Asia/Calcutta");
        expect(new Set(zones).size).toBe(zones.length);
    });

    it("lists only names this runtime accepts", () => {
        expect(listTimeZones().every((zone) => isValidTimeZone(zone))).toBe(
            true,
        );
    });

    it("returns a new array on every call", () => {
        expect(listTimeZones()).not.toBe(listTimeZones());
    });
});
