import { describe, expect, it } from "vitest";
import { isNationalId } from "./is-national-id/is-national-id.js";
import { isTaxId } from "./is-tax-id/is-tax-id.js";
import { listNationalIdCountries } from "./list-national-id-countries/list-national-id-countries.js";
import { listTaxIdCountries } from "./list-tax-id-countries/list-tax-id-countries.js";

const probes = [
    "",
    "A",
    "0",
    "1",
    "ABC",
    "00000000",
    "999999999999",
    "A".repeat(20),
    "0".repeat(20),
    "Z9Z9Z9Z9Z9",
    "CHE123456789",
    "BE0403019261",
    "ATU13585627",
    "FR40303265045",
    "DE136695976",
    "NL004495445B01",
    "GB980780684",
    "SE123456789701",
    "PT501964843",
];

describe("country id rules and awkward text", () => {
    it("answers awkward text for every country without throwing", () => {
        for (const country of listTaxIdCountries()) {
            for (const text of probes) {
                expect(typeof isTaxId({ text, country })).toBe("boolean");
            }
        }
        for (const country of listNationalIdCountries()) {
            for (const text of probes) {
                expect(typeof isNationalId({ text, country })).toBe("boolean");
            }
        }
    });
});
