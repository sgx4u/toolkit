import {
    addressFormats,
    latinAddressFormats,
} from "../data/address-formats.data.js";

/** For a country without a known format: every common field is kept. */
const defaultFormat = "%N%n%O%n%A%n%C, %S %Z";

/** The fields of an address, by their letter in a format. */
export const addressFieldByLetter = {
    N: "recipient",
    O: "organization",
    A: "street",
    D: "district",
    C: "city",
    S: "region",
    Z: "postalCode",
    X: "sortingCode",
} as const;

/** The name of one field of an address. */
export type AddressFieldNameType =
    (typeof addressFieldByLetter)[keyof typeof addressFieldByLetter];

/** One piece of a line: a field, or text that stands for itself. */
export type AddressPieceType =
    | { type: "field"; name: AddressFieldNameType }
    | { type: "text"; text: string };

/** The lines of the address format of a country, each a list of pieces. */
export function readAddressFormat({
    country,
    isLatin,
}: {
    country: string;
    isLatin: boolean;
}): AddressPieceType[][] {
    const format =
        (isLatin ? findByCountry(latinAddressFormats, country) : undefined) ??
        findByCountry(addressFormats, country) ??
        defaultFormat;

    return format.split("%n").map((line) =>
        (line.match(/%[A-Z]|[^%]+/gu) ?? []).map((piece): AddressPieceType => {
            const name =
                addressFieldByLetter[
                    piece.slice(1) as keyof typeof addressFieldByLetter
                ];

            return piece.startsWith("%")
                ? { type: "field", name }
                : { type: "text", text: piece };
        }),
    );
}

/** The key of a table whose value lists the country. */
export function findByCountry(
    table: Readonly<Record<string, string>>,
    country: string,
): string | undefined {
    const code = country.toUpperCase();
    // A part of the list, such as "S A", is not a code.
    if (!/^[A-Z]{2}$/.test(code)) return undefined;

    return Object.keys(table).find((key) => table[key]!.includes(code));
}
