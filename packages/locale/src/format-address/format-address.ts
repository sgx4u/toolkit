import {
    addressFieldByLetter,
    readAddressFormat,
} from "../utils/address-format.util.js";
import type {
    AddressFieldNameType,
    AddressPieceType,
} from "../utils/address-format.util.js";
import type { FormatAddressArgumentsType } from "./format-address.type.js";

/**
 * Writes a postal address the way its country writes it, for a label, an
 * invoice or an order page.
 *
 * The order of the parts, the lines and the signs between them follow the
 * country. A field that is missing or blank is left out with its sign and its
 * line. A country without a place for a field leaves that field out, as
 * Singapore does with a region, so ask for the fields that `getAddressFields`
 * lists. Nothing is checked, translated or put in capitals.
 *
 * @returns The lines, or an empty text when no field that the country writes is
 * filled in; `countryName` is then left out too.
 * @decision An unknown country code, such as `UK`, keeps the region and the postal code, because a label without them is worse than one in a common order.
 * @example
 * formatAddress({ country: "US", recipient: "Ada Byron", street: "1 Main St\nApt 4", city: "Austin", region: "TX", postalCode: "78701" })
 * // "Ada Byron\n1 Main St\nApt 4\nAustin, TX 78701"
 * formatAddress({ country: "DE", street: "Unter den Linden 77", city: "Berlin", postalCode: "10117", countryName: "Germany", separator: ", " })
 * // "Unter den Linden 77, 10117 Berlin, Germany"
 * formatAddress({ country: "JP", street: "六本木6-10-1", region: "東京都", postalCode: "106-6108" })
 * // "〒106-6108\n東京都\n六本木6-10-1"
 * @see {@link getAddressFields} Lists the fields to ask for.
 * @see {@link getCountryName} Gives the name of the country.
 */
export function formatAddress(address: FormatAddressArgumentsType): string {
    const { country, countryName = "", separator = "\n" } = address;
    const values = Object.fromEntries(
        Object.values(addressFieldByLetter).map((name) => {
            const lines = readLines(address[name]);

            return [
                name,
                name === "street" || lines.length === 0
                    ? lines
                    : [lines.join(" ")],
            ];
        }),
    ) as AddressValuesType;
    const isLatin =
        address.isLatin ?? isLatinText(Object.values(values).flat().join(" "));
    const format = readAddressFormat({ country, isLatin });
    // Some formats hold the name of the place, which is no address by itself.
    const isBlank = format
        .flat()
        .every(
            (piece) => piece.type === "text" || values[piece.name].length === 0,
        );
    if (isBlank) return "";
    const lines = format.flatMap((pieces) => writeLine(pieces, values));
    const name = readLines(countryName).join(" ");
    if (name === "") return lines.join(separator);
    // An address that starts with the name goes from small to large.
    const [first] = format[0]!;
    const isSmallFirst =
        first?.type === "field" &&
        (first.name === "recipient" || first.name === "organization");

    return (isSmallFirst ? [...lines, name] : [name, ...lines]).join(separator);
}

/** The lines of each field: none for a blank one, several only for a street. */
type AddressValuesType = Record<AddressFieldNameType, string[]>;

/** The lines of a text that are not blank, without white space around them. */
function readLines(text: string | undefined): string[] {
    return (text ?? "")
        .split(/\r\n|[\n\v\f\r\u0085\u2028\u2029]/u)
        .map((line) => line.trim())
        .filter((line) => line !== "");
}

/** Whether every letter of a text is Latin. */
function isLatinText(text: string): boolean {
    return !/[^\P{L}\p{Script=Latin}\p{Script=Common}]/u.test(text);
}

/**
 * Writes one line of a format, with the lines a street adds. A text between
 * two fields is written only when both are there; one at the start or the end
 * needs only the field beside it.
 */
function writeLine(
    pieces: AddressPieceType[],
    values: AddressValuesType,
): string[] {
    const lines = [""];
    let isAfterField = false;
    for (const [index, piece] of pieces.entries()) {
        if (piece.type === "text") {
            const next = pieces[index + 1];
            const isBeforeEmpty =
                next?.type === "field" && values[next.name].length === 0;
            if (!isBeforeEmpty && (index === 0 || isAfterField)) {
                lines[lines.length - 1] += piece.text;
            }

            continue;
        }

        const [first, ...rest] = values[piece.name];
        if (first === undefined) continue;
        lines[lines.length - 1] += first;
        lines.push(...rest);
        isAfterField = true;
    }

    return lines.filter((line) => line !== "");
}
