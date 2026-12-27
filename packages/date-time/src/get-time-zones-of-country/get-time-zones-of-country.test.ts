import { describe, expect, it } from "vitest";
import { getTimeZonesOfCountry } from "./get-time-zones-of-country.js";

describe("getTimeZonesOfCountry", () => {
    it("returns the zones of a country in table order", () => {
        expect(getTimeZonesOfCountry("IN")).toEqual(["Asia/Kolkata"]);
        expect(getTimeZonesOfCountry("nz")).toEqual([
            "Pacific/Auckland",
            "Pacific/Chatham",
        ]);
        expect(getTimeZonesOfCountry("US")[0]).toBe("America/New_York");
        expect(getTimeZonesOfCountry("AU")[0]).toBe("Australia/Lord_Howe");
    });

    it("lists only the zones of the country itself", () => {
        expect(getTimeZonesOfCountry("NL")).toEqual(["Europe/Amsterdam"]);
        expect(getTimeZonesOfCountry("DE")).toEqual([
            "Europe/Berlin",
            "Europe/Busingen",
        ]);
        expect(getTimeZonesOfCountry("IS")).toEqual(["Atlantic/Reykjavik"]);
    });

    it("returns a new array on every call", () => {
        getTimeZonesOfCountry("IN").push("changed");
        expect(getTimeZonesOfCountry("IN")).toEqual(["Asia/Kolkata"]);
    });

    it("returns an empty array for an unknown code", () => {
        expect(getTimeZonesOfCountry("XX")).toEqual([]);
        expect(getTimeZonesOfCountry("")).toEqual([]);
    });
});
