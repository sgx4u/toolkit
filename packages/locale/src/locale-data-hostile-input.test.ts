import { describe, expect, it } from "vitest";
import {
    findCountryByName,
    findSubdivisionByName,
    getCountriesByCallingCode,
    getCountry,
    getSubdivision,
} from "./index.js";

/** Long text of the shapes that make a careless reader slow. */
const texts = [
    " ".repeat(200_000),
    "st ".repeat(100_000),
    `the ${"-".repeat(200_000)}x`,
    "1".repeat(200_000),
    `US-${"A".repeat(200_000)}`,
    `a${"\u0301\u0323".repeat(50_000)}`,
];

describe("hostile input", () => {
    it("reads long text in time", () => {
        const start = performance.now();
        for (const text of texts) {
            expect(findCountryByName(text)).toBeUndefined();
            expect(getCountry(text)).toBeUndefined();
            expect(getSubdivision(text)).toBeUndefined();
            expect(getCountriesByCallingCode(text)).toEqual([]);
            expect(
                findSubdivisionByName({ country: "GB", name: text }),
            ).toBeUndefined();
        }
        expect(performance.now() - start).toBeLessThan(5_000);
    });
});
