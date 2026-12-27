import { describe, expect, it } from "vitest";
import { countryGroups } from "../data/country-groups.data.js";
import { getCountry } from "../get-country/get-country.js";
import { isCountryInGroup } from "./is-country-in-group.js";

describe("isCountryInGroup", () => {
    it.each([
        ["europeanUnion", 27],
        ["europeanEconomicArea", 30],
        ["eurozone", 21],
        ["schengenArea", 29],
        ["sepa", 54],
        ["europeanFreeTradeAssociation", 4],
        ["gulfCooperationCouncil", 6],
        ["asean", 11],
    ] as const)("has the members of %s", (group, count) => {
        const members = countryGroups[group].split(" ");
        expect(members).toHaveLength(count);
        for (const code of members) {
            expect(getCountry(code)?.alpha2).toBe(code);
            expect(isCountryInGroup({ country: code, group })).toBe(true);
        }
    });

    it("tells apart the groups of Europe", () => {
        const check = (country: string) =>
            isCountryInGroup({ country, group: "schengenArea" });
        expect(["CH", "NO", "BG", "HR"].map(check)).toEqual([
            true,
            true,
            true,
            true,
        ]);
        expect(["IE", "CY", "GB"].map(check)).toEqual([false, false, false]);
    });

    it("is false for an unknown country", () => {
        expect(isCountryInGroup({ country: "ZZ", group: "asean" })).toBe(false);
    });
});
