import { bankCodePatternByCountry } from "../data/bank-code-patterns.data.js";
import { isAbaRoutingNumber } from "../is-aba-routing-number/is-aba-routing-number.js";
import { toAsciiUpperCase } from "../utils/ascii-case.util.js";
import { passesMod1110 } from "../utils/mod11-10.util.js";
import { weightedSum } from "../utils/weighted-sum.util.js";
import type { IsBankCodeArgumentsType } from "./is-bank-code.type.js";

/**
 * Reports whether text is a national bank code for `country`.
 *
 * `country` is required, so the call takes one arguments object. Only the
 * shape is checked, and a check digit where the country publishes one. The
 * answer does not say that the code is issued. `GB` is a sort code of six
 * digits or `12-34-56`. `AU` is a BSB of six digits or `123-456`. `IN` is
 * an IFSC: four letters, `0`, then six letters or digits. `CA` is a routing
 * number as `XXXXX-YYY` or as the nine-digit electronic form `0YYYXXXXX`.
 * `US` is an ABA routing number, by the rules of `isAbaRoutingNumber`.
 * Other known countries use the digit or letter lengths in the JSDoc of
 * `listBankCodeCountries`. An unknown country, empty text and a shape that
 * does not match give `false`. Nothing throws and no input is mutated.
 *
 * @example
 * isBankCode({ text: "12-34-56", country: "GB" }) // true
 * isBankCode({ text: "123-456", country: "AU" }) // true
 * isBankCode({ text: "SBIN0001234", country: "IN" }) // true
 * isBankCode({ text: "021000021", country: "US" }) // true
 * isBankCode({ text: "12-34-56", country: "ZZ" }) // false
 * @see {@link listBankCodeCountries} Lists the countries this check knows.
 * @see {@link isAbaRoutingNumber} Checks a US ABA routing number.
 * @see {@link isIban} Checks an international bank account number.
 * @see {@link isBic} Checks a BIC.
 */
export function isBankCode({
    text,
    country,
}: IsBankCodeArgumentsType): boolean {
    const code = toAsciiUpperCase(country);
    if (bankCodePatternByCountry[code]?.test(text) !== true) return false;
    if (code === "US") return isAbaRoutingNumber(text);
    if (code === "CN") return passesMod1110(text);
    if (code === "PL") {
        return weightedSum(text, { weights: [3, 9, 7, 1], modulus: 10 }) === 0;
    }

    return true;
}
