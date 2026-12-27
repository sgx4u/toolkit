import { describe, expect, it } from "vitest";
import { getCountryGroups } from "./get-country-groups.js";

describe("getCountryGroups", () => {
    it("lists the groups of a country", () => {
        expect(getCountryGroups("de")).toEqual([
            "europeanUnion",
            "europeanEconomicArea",
            "eurozone",
            "schengenArea",
            "sepa",
        ]);
        expect(getCountryGroups("JE")).toEqual(["sepa"]);
        expect(getCountryGroups("SGP")).toEqual(["asean"]);
    });

    it("is empty outside every group", () => {
        expect(getCountryGroups("US")).toEqual([]);
        expect(getCountryGroups("ZZ")).toEqual([]);
    });
});
