import type { LocaleNumberSymbolsType } from "./get-locale-number-symbols.type.js";
import {
    readNumberRules,
    readPercentSign,
} from "../utils/locale-number.util.js";

/**
 * Returns the digits and signs a locale writes numbers with.
 *
 * Use it to build a number input or to explain a format. A malformed locale
 * gives `undefined`.
 *
 * @example
 * getLocaleNumberSymbols("de") // { digits: ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"], group: ".", decimal: ",", minus: "-", percent: "%" }
 * getLocaleNumberSymbols("en_US") // undefined
 * @see {@link parseLocaleNumber} Reads a number with these signs.
 */
export function getLocaleNumberSymbols(
    locale: string,
): LocaleNumberSymbolsType | undefined {
    const rules = readNumberRules(locale);
    if (rules === undefined) return undefined;

    const { digits, group, decimal, minus } = rules;
    const percent = readPercentSign(locale);

    // The rules are shared, so the caller gets digits of its own.
    return { digits: [...digits], group, decimal, minus, percent };
}
