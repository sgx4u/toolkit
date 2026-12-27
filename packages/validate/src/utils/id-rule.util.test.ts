import { describe, expect, it } from "vitest";
import { taxIdRulesByCountry } from "../data/tax-id.data.js";
import { matchesIdRules } from "./id-rule.util.js";

describe("id rule helpers", () => {
    it("runs a country rule and rejects an unknown country", () => {
        expect(matchesIdRules(taxIdRulesByCountry.IN, "AAPPV8261K")).toBe(true);
        expect(matchesIdRules(undefined, "AAPPV8261K")).toBe(false);
    });
});
