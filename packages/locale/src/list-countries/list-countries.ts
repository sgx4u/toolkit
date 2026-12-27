import { COUNTRIES } from "../data/countries.data.js";
import type { CountryType } from "../get-country/get-country.type.js";
import { findDisplayName } from "../utils/display-name.util.js";
import { sortByName } from "../utils/sort-by-name.util.js";
import type { ListCountriesArgumentsType } from "./list-countries.type.js";

/**
 * Lists countries sorted by name, for a country picker.
 *
 * Without a locale the order is that of the English names. With one it is the
 * order of the names `getCountryName` gives in that locale; the records keep
 * their English `name`. The array is a new one on every call and the records
 * in it are shared.
 *
 * @throws {RangeError} When `locale` is not a BCP 47 locale.
 * @example
 * listCountries().length // 250
 * listCountries()[0]?.name // "Afghanistan"
 * listCountries({ continent: "SA" })[0]?.name // "Argentina"
 * listCountries({ locale: "de" })[1]?.name // "Egypt"
 * @see {@link getCountryName} The name to show in a locale.
 * @see {@link getCountryFlag} The flag to show beside it.
 * @see {@link CONTINENTS} The continent codes.
 */
export function listCountries(
    listCountriesArguments: ListCountriesArgumentsType = {},
): CountryType[] {
    const { continent, locale } = listCountriesArguments;

    return sortByName({
        items: COUNTRIES.filter(
            (country) =>
                continent === undefined || country.continent === continent,
        ),
        nameOf: (country) =>
            findDisplayName({
                functionName: "listCountries",
                type: "region",
                code: country.alpha2,
                locale,
            }) ?? country.name,
        locale,
    });
}
