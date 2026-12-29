import { getCurrencyExponent } from "@sgx4u/money";
import { spellNumber } from "../spell-number/spell-number.js";
import type { SpellCurrencyArgumentsType } from "./spell-currency.type.js";

/** One unit and many units, for the major unit and then the minor one. */
type UnitNamesType = [string, string, string, string];

const dollar: UnitNamesType = ["dollar", "dollars", "cent", "cents"];

const unitNames: ReadonlyMap<string, UnitNamesType> = new Map([
    ["AED", ["dirham", "dirhams", "fils", "fils"]],
    ["ARS", ["peso", "pesos", "centavo", "centavos"]],
    ["AUD", dollar],
    ["BDT", ["taka", "taka", "poisha", "poisha"]],
    ["BHD", ["dinar", "dinars", "fils", "fils"]],
    ["BRL", ["real", "reais", "centavo", "centavos"]],
    ["CAD", dollar],
    ["CHF", ["franc", "francs", "centime", "centimes"]],
    ["CLP", ["peso", "pesos", "centavo", "centavos"]],
    ["CNY", ["yuan", "yuan", "fen", "fen"]],
    ["COP", ["peso", "pesos", "centavo", "centavos"]],
    ["DKK", ["krone", "kroner", "øre", "øre"]],
    ["EGP", ["pound", "pounds", "piastre", "piastres"]],
    ["EUR", ["euro", "euros", "cent", "cents"]],
    ["GBP", ["pound", "pounds", "penny", "pence"]],
    ["GHS", ["cedi", "cedis", "pesewa", "pesewas"]],
    ["HKD", dollar],
    ["IDR", ["rupiah", "rupiah", "sen", "sen"]],
    ["ILS", ["shekel", "shekels", "agora", "agorot"]],
    ["INR", ["rupee", "rupees", "paisa", "paise"]],
    ["JPY", ["yen", "yen", "sen", "sen"]],
    ["KES", ["shilling", "shillings", "cent", "cents"]],
    ["KRW", ["won", "won", "jeon", "jeon"]],
    ["KWD", ["dinar", "dinars", "fils", "fils"]],
    ["LKR", ["rupee", "rupees", "cent", "cents"]],
    ["MXN", ["peso", "pesos", "centavo", "centavos"]],
    ["MYR", ["ringgit", "ringgit", "sen", "sen"]],
    ["NGN", ["naira", "naira", "kobo", "kobo"]],
    ["NOK", ["krone", "kroner", "øre", "øre"]],
    ["NPR", ["rupee", "rupees", "paisa", "paisa"]],
    ["NZD", dollar],
    ["PHP", ["peso", "pesos", "centavo", "centavos"]],
    ["PKR", ["rupee", "rupees", "paisa", "paisa"]],
    ["PLN", ["zloty", "zlotys", "grosz", "groszy"]],
    ["QAR", ["riyal", "riyals", "dirham", "dirhams"]],
    ["RUB", ["ruble", "rubles", "kopek", "kopeks"]],
    ["SAR", ["riyal", "riyals", "halala", "halalas"]],
    ["SEK", ["krona", "kronor", "öre", "öre"]],
    ["SGD", dollar],
    ["THB", ["baht", "baht", "satang", "satang"]],
    ["TRY", ["lira", "lira", "kurus", "kurus"]],
    ["TWD", dollar],
    ["USD", dollar],
    ["VND", ["dong", "dong", "xu", "xu"]],
    ["ZAR", ["rand", "rand", "cent", "cents"]],
]);

/**
 * Writes an amount of money in English words.
 *
 * The amount is rounded to the minor unit of the currency, such as two
 * decimals for `USD`, three for `KWD` and none for `JPY`. It is rounded as
 * the number is written, with a half going away from zero, so `1.005` `USD`
 * is one dollar and one cent. The minor units
 * are those of ISO 4217, and a code that is not in it has two decimals.
 *
 * These codes have unit names: `AED`, `ARS`, `AUD`, `BDT`, `BHD`, `BRL`, `CAD`,
 * `CHF`, `CLP`, `CNY`, `COP`, `DKK`, `EGP`, `EUR`, `GBP`, `GHS`, `HKD`, `IDR`,
 * `ILS`, `INR`, `JPY`, `KES`, `KRW`, `KWD`, `LKR`, `MXN`, `MYR`, `NGN`, `NOK`,
 * `NPR`, `NZD`, `PHP`, `PKR`, `PLN`, `QAR`, `RUB`, `SAR`, `SEK`, `SGD`, `THB`,
 * `TRY`, `TWD`, `USD`, `VND` and `ZAR`. For these an amount under one is
 * written in the minor unit alone, such as `"fifty cents"`, unless the currency
 * has none, as `CLP`, `JPY`, `KRW` and `VND` have not. Another code is written
 * as it is, with `minor unit` for its fraction. A code that is not three
 * letters, `NaN` and an amount past the safe integer range give `undefined`.
 * Nothing throws and no input is mutated.
 *
 * @example
 * spellCurrency({ amount: 1.01, currency: "USD" })
 * // "one dollar and one cent"
 * spellCurrency({ amount: 250000, currency: "INR", system: "indian" })
 * // "two lakh fifty thousand rupees"
 * spellCurrency({ amount: -2.5, currency: "GBP" })
 * // "minus two pounds and fifty pence"
 * spellCurrency({ amount: 0.5, currency: "USD" }) // "fifty cents"
 * spellCurrency({ amount: 1.005, currency: "USD" })
 * // "one dollar and one cent"
 * spellCurrency({ amount: 5, currency: "XAU" }) // "five XAU"
 * spellCurrency({ amount: 5, currency: "dollars" }) // undefined
 * @see {@link spellNumber} Writes a number in words.
 */
export function spellCurrency({
    amount,
    currency,
    system = "international",
}: SpellCurrencyArgumentsType): string | undefined {
    const code = currency.toUpperCase();
    if (!/^[A-Z]{3}$/.test(code)) return undefined;
    if (!(Math.abs(amount) <= Number.MAX_SAFE_INTEGER)) return undefined;

    const digits = getCurrencyExponent(code);
    const units = countMinorUnits(Math.abs(amount), digits);
    const major = units / 10n ** BigInt(digits);
    const minor = units % 10n ** BigInt(digits);
    const names = unitNames.get(code);
    const [one, many, minorOne, minorMany] = names ?? [
        code,
        code,
        "minor unit",
        "minor units",
    ];

    const parts: string[] = [];
    // An unknown code stays in the words, so the amount keeps its currency.
    if (major > 0n || minor === 0n || names === undefined) {
        const name = major === 1n ? one : many;
        parts.push(`${spellNumber({ count: major, system })} ${name}`);
    }
    if (minor > 0n) {
        const name = minor === 1n ? minorOne : minorMany;
        parts.push(`${spellNumber(minor)} ${name}`);
    }

    const words = parts.join(" and ");
    const isNegative = amount < 0 && (major > 0n || minor > 0n);

    return isNegative ? `minus ${words}` : words;
}

/**
 * `amount`, not negative, in minor units of `digits` decimals. It is rounded
 * half up as its decimal text reads, which `toFixed` does not do.
 */
function countMinorUnits(amount: number, digits: number): bigint {
    // Only an amount under 0.000001 is written with an exponent here.
    const text = amount < 1e-6 ? "0" : String(amount);
    const [whole = "0", fraction = ""] = text.split(".");
    const units = BigInt(whole + fraction.slice(0, digits).padEnd(digits, "0"));

    return fraction.charAt(digits) >= "5" ? units + 1n : units;
}
