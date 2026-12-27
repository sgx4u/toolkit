import { describe, expect, it } from "vitest";
import { COUNTRIES } from "../data/countries.data.js";
import { getAddressFields } from "./get-address-fields.js";

/** The names of the fields of a country, `*` on those that are needed. */
function list(input: Parameters<typeof getAddressFields>[0]): string {
    return getAddressFields(input)
        .map(({ name, isRequired }) => `${name}${isRequired ? "*" : ""}`)
        .join(" ");
}

describe("getAddressFields", () => {
    it("lists the fields in the order of the country", () => {
        expect(list("US")).toBe(
            "recipient organization street* city* region* postalCode*",
        );
        expect(list("de")).toBe(
            "recipient organization street* postalCode* city*",
        );
        expect(list("SG")).toBe("recipient organization street* postalCode*");
        expect(list("CI")).toBe(
            "recipient organization sortingCode street* city*",
        );
        expect(list("JP")).toBe(
            "recipient organization street* region* postalCode*",
        );
        expect(list({ country: "JP", isLatin: false })).toBe(
            "postalCode* region* street* organization recipient",
        );
    });

    it("names a field as the country does", () => {
        const label = (country: string, name: string): string | undefined =>
            getAddressFields(country).find((field) => field.name === name)
                ?.label;
        expect(label("US", "postalCode")).toBe("ZIP code");
        expect(label("IN", "postalCode")).toBe("PIN code");
        expect(label("IE", "postalCode")).toBe("Eircode");
        expect(label("FR", "postalCode")).toBe("Postal code");
        expect(label("CA", "region")).toBe("Province");
        expect(label("JP", "region")).toBe("Prefecture");
        expect(label("GB", "city")).toBe("Post town");
        expect(label("BR", "district")).toBe("Neighborhood");
        expect(label("NZ", "district")).toBe("Suburb");
    });

    it("gives every country a street, and each needed field a place", () => {
        for (const { alpha2 } of COUNTRIES) {
            const names = getAddressFields(alpha2).map(({ name }) => name);
            expect(names).toContain("street");
            expect(new Set(names).size).toBe(names.length);
        }
    });

    it("lists no postal code where a country has none", () => {
        expect(list("AO")).toBe("recipient organization street* city*");
    });

    it("gives an unknown country the common fields", () => {
        for (const country of ["", "ZZ", "S A", "USA", "__proto__"]) {
            expect(list(country)).toBe(
                "recipient organization street* city* region postalCode",
            );
        }
    });
});
