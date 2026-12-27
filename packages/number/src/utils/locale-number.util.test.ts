import { describe, expect, it } from "vitest";
import { readLocalizedNumber, readNumberRules } from "./locale-number.util.js";

describe("readNumberRules", () => {
    it("gives the separators of money for a currency", () => {
        expect(readNumberRules("en-BE")?.decimal).toBe(",");
        expect(readNumberRules("en-BE", "USD")?.decimal).toBe(".");
        expect(readNumberRules("en-BE", "JPY")?.group).toBe(",");
        expect(readNumberRules("en_BE")).toBeUndefined();
    });

    it("reads a number with the rules", () => {
        const rules = readNumberRules("fr-CH", "EUR")!;
        expect(readLocalizedNumber("1'234.50", rules)).toBe(1234.5);
    });
});
