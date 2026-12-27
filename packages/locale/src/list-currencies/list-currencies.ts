import { COUNTRIES } from "../data/countries.data.js";
import { CURRENCIES } from "../data/currencies.data.js";
import type { CurrencyType } from "../get-currency/get-currency.type.js";
import { findDisplayName } from "../utils/display-name.util.js";
import { sortByName } from "../utils/sort-by-name.util.js";
import type { ListCurrenciesArgumentsType } from "./list-currencies.type.js";

/**
 * Lists the currencies countries use, sorted by name, for a currency picker.
 *
 * A currency is listed when a country in `COUNTRIES` uses it, so funds, metals
 * and test codes are left out; `CURRENCIES` has them. With a locale the order
 * is that of the names `getCurrencyName` gives in it. The array is a new one
 * on every call and the records in it are shared.
 *
 * @throws {RangeError} When `locale` is not a BCP 47 locale.
 * @example
 * listCurrencies()[0]?.code // "AFN"
 * listCurrencies().some((currency) => currency.code === "XAU") // false
 * @see {@link getCurrencyName} The name to show in a locale.
 * @see {@link CURRENCIES} Every currency.
 */
export function listCurrencies(
    listCurrenciesArguments: ListCurrenciesArgumentsType = {},
): CurrencyType[] {
    const { locale } = listCurrenciesArguments;
    const used = new Set(COUNTRIES.flatMap((country) => country.currencies));

    return sortByName({
        items: CURRENCIES.filter((currency) => used.has(currency.code)),
        nameOf: (currency) =>
            findDisplayName({
                functionName: "listCurrencies",
                type: "currency",
                code: currency.code,
                locale,
            }) ?? currency.name,
        locale,
    });
}
