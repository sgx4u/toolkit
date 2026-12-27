import { getCountry } from "../get-country/get-country.js";
import { findDisplayName } from "../utils/display-name.util.js";
import type { GetCountryNameArgumentsType } from "./get-country-name.type.js";

/**
 * Returns the name of a country in a locale.
 *
 * The call takes the code, or an object with a locale. The code is any code
 * `getCountry` reads. The name comes from `Intl.DisplayNames`. Without a
 * locale, or when the runtime has no name in it, the result is the English
 * name of the data. An unknown country gives `undefined`.
 *
 * @throws {RangeError} When `locale` is not a BCP 47 locale.
 * @example
 * getCountryName("DEU") // "Germany"
 * getCountryName({ country: "DE", locale: "fr" }) // "Allemagne"
 * getCountryName("ZZ") // undefined
 * @see {@link getCountry} The whole record.
 */
export function getCountryName(
    input: string | GetCountryNameArgumentsType,
): string | undefined {
    const { country: code, locale }: GetCountryNameArgumentsType =
        typeof input === "string" ? { country: input } : input;
    const record = getCountry(code);
    const localized = findDisplayName({
        functionName: "getCountryName",
        type: "region",
        code: record?.alpha2,
        locale,
    });

    return record && (localized ?? record.name);
}
