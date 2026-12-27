import { describe, expect, it } from "vitest";
import { getTimeZonesOfCountry } from "../get-time-zones-of-country/get-time-zones-of-country.js";
import { listTimeZones } from "../list-time-zones/list-time-zones.js";
import { getCountryOfTimeZone } from "./get-country-of-time-zone.js";

describe("getCountryOfTimeZone", () => {
    it("returns the country of a canonical name and of an alias", () => {
        expect(getCountryOfTimeZone("Asia/Kolkata")).toBe("IN");
        expect(getCountryOfTimeZone("Asia/Calcutta")).toBe("IN");
        expect(getCountryOfTimeZone("Asia/Saigon")).toBe("VN");
        expect(getCountryOfTimeZone("Europe/Amsterdam")).toBe("NL");
        expect(getCountryOfTimeZone("America/New_York")).toBe("US");
    });

    it("gives an older name the country it names", () => {
        expect(getCountryOfTimeZone("Iceland")).toBe("IS");
        expect(getCountryOfTimeZone("Africa/Asmera")).toBe("ER");
        expect(getCountryOfTimeZone("America/Virgin")).toBe("VI");
        expect(getCountryOfTimeZone("Pacific/Truk")).toBe("FM");
        expect(getCountryOfTimeZone("America/Coral_Harbour")).toBe("CA");
        expect(getCountryOfTimeZone("Atlantic/Jan_Mayen")).toBe("SJ");
    });

    it("agrees with the zones of each country", () => {
        for (const zone of listTimeZones()) {
            const country = getCountryOfTimeZone(zone) ?? "";
            expect(getTimeZonesOfCountry(country)).toContain(zone);
        }
    });

    it("returns undefined for UTC and an unknown name", () => {
        expect(getCountryOfTimeZone("UTC")).toBeUndefined();
        expect(getCountryOfTimeZone("Etc/GMT+1")).toBeUndefined();
        expect(getCountryOfTimeZone("CET")).toBeUndefined();
        expect(getCountryOfTimeZone("asia/kolkata")).toBeUndefined();
        expect(getCountryOfTimeZone("Mars/Olympus")).toBeUndefined();
        expect(getCountryOfTimeZone("")).toBeUndefined();
    });
});
