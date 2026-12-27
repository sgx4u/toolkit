import { describe, expect, it } from "vitest";
import { subdivisionsByCountry } from "../data/subdivisions.data.js";
import { getSubdivisions } from "./get-subdivisions.js";

describe("getSubdivisions", () => {
    it.each([
        ["US", 57],
        ["IN", 36],
        ["CA", 13],
        ["AU", 8],
        ["DE", 16],
        ["JP", 47],
        ["BR", 27],
        ["AE", 7],
        ["BD", 72],
        ["CN", 31],
        ["ES", 69],
        ["FR", 124],
        ["GB", 221],
        ["ID", 45],
        ["IR", 31],
        ["IT", 126],
        ["MA", 87],
        ["NP", 7],
        ["PH", 99],
        ["RU", 83],
        ["TH", 78],
        ["TR", 81],
        ["UG", 139],
    ])("has the parts of %s", (country, count) => {
        expect(getSubdivisions(country)).toHaveLength(count);
    });

    it.each([
        ["AZ-XA", "Khankendi"],
        ["BD-B", "Chattogram Division"],
        ["BD-06", "Barishal"],
        ["BF-03", "Kadiogo"],
        ["CD-BC", "Kongo Central"],
        ["CN-NM", "Inner Mongolia"],
        ["IR-00", "Markazi"],
        ["IR-01", "Gilan"],
        ["IR-07", "Fars"],
        ["IR-23", "Tehran"],
        ["IR-30", "Alborz"],
        ["MA-01", "Tanger-Tétouan-Al Hoceïma"],
        ["MA-06", "Casablanca-Settat"],
        ["MK-805", "Gjorče Petrov"],
        ["NI-AN", "North Caribbean Coast"],
        ["NO-54", "Troms og Finnmark"],
        ["NP-P3", "Bagmati"],
        ["PH-COM", "Davao de Oro"],
        ["UA-05", "Vinnytsia Oblast"],
        ["UG-331", "Omoro"],
        ["VE-X", "La Guaira"],
    ])("has the present name of %s", (code, name) => {
        const parts = getSubdivisions(code.slice(0, 2));
        expect(parts.find((part) => part.code === code)?.name).toBe(name);
    });

    it("has no footnote mark in a name", () => {
        for (const packed of Object.values(subdivisionsByCountry)) {
            expect(packed).not.toMatch(/†/);
        }
    });

    it("sorts by name and names the larger part", () => {
        expect(getSubdivisions("ae")[0]).toEqual({
            code: "AE-AZ",
            name: "Abu Dhabi",
            country: "AE",
        });
        const london = getSubdivisions("GBR").find(
            (part) => part.code === "GB-BNE",
        );
        expect(london?.parent).toBe("GB-ENG");
    });

    it("gives each part a code of its own and a parent that exists", () => {
        const countries = Object.keys(subdivisionsByCountry);
        expect(countries).toHaveLength(200);
        for (const country of countries) {
            const parts = getSubdivisions(country);
            const codes = new Set(parts.map((part) => part.code));
            expect(codes.size).toBe(parts.length);
            for (const part of parts) {
                expect(part.name).not.toBe("");
                expect(codes.has(part.parent ?? part.code)).toBe(true);
            }
        }
    });

    it("returns a new array, empty without parts", () => {
        getSubdivisions("AE").pop();
        expect(getSubdivisions("AE")).toHaveLength(7);
        expect(getSubdivisions("XK")).toEqual([]);
        expect(getSubdivisions("ZZ")).toEqual([]);
    });
});
