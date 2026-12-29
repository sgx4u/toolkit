import {
    cityLabels,
    districtLabels,
    postalCodeLabels,
    regionLabels,
    requiredAddressFields,
} from "../data/address-formats.data.js";
import {
    addressFieldByLetter,
    findByCountry,
    readAddressFormat,
} from "../utils/address-format.util.js";
import type { AddressFieldNameType } from "../utils/address-format.util.js";
import type {
    AddressFieldType,
    GetAddressFieldsArgumentsType,
} from "./get-address-fields.type.js";

/** The usual name of each field, and the countries with another one. */
const labels: Record<
    AddressFieldNameType,
    { usual: string; others?: Readonly<Record<string, string>> }
> = {
    recipient: { usual: "Name" },
    organization: { usual: "Organization" },
    street: { usual: "Street address" },
    district: { usual: "Suburb", others: districtLabels },
    city: { usual: "City", others: cityLabels },
    region: { usual: "Province", others: regionLabels },
    postalCode: { usual: "Postal code", others: postalCodeLabels },
    sortingCode: { usual: "Sorting code" },
};

/**
 * Lists the fields an address form needs for a country, in the order the
 * country writes them, with their names and whether mail needs them.
 *
 * A field that is not listed is not used there, so hide it: Singapore has no
 * city, and the United Arab Emirates have no postal code. The labels are
 * English, so translate them by `name` or by `label`. An unknown country gives
 * name, organization, street, city, province and postal code, and needs only the
 * street and the city.
 *
 * @example
 * getAddressFields("US").map(({ label }) => label)
 * // ["Name", "Organization", "Street address", "City", "State", "ZIP code"]
 * getAddressFields("IN").at(-1)
 * // { name: "region", label: "State", isRequired: true }
 * @see {@link formatAddress} Writes the address.
 * @see {@link getSubdivisions} Lists the regions to choose from.
 */
export function getAddressFields(
    input: string | GetAddressFieldsArgumentsType,
): AddressFieldType[] {
    const { country, isLatin = true }: GetAddressFieldsArgumentsType =
        typeof input === "string" ? { country: input } : input;
    const names = new Set(
        readAddressFormat({ country, isLatin })
            .flat()
            .flatMap((piece) => (piece.type === "field" ? [piece.name] : [])),
    );
    const required = new Set<AddressFieldNameType>(
        Array.from(
            findByCountry(requiredAddressFields, country) ?? "AC",
            (letter) =>
                addressFieldByLetter[
                    letter as keyof typeof addressFieldByLetter
                ],
        ),
    );

    return Array.from(names, (name) => {
        const { usual, others = {} } = labels[name];

        return {
            name,
            label: findByCountry(others, country) ?? usual,
            isRequired: required.has(name),
        };
    });
}
