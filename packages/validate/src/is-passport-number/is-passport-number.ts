import { passportPatternByCountry } from "../data/passport-patterns.data.js";
import { toAsciiUpperCase } from "../utils/ascii-case.util.js";
import type { IsPassportNumberArgumentsType } from "./is-passport-number.type.js";

/**
 * Reports whether text matches the passport-number shape for `country`.
 *
 * `country` is required, so the call takes one arguments object. Spaces,
 * dots, slashes, commas and hyphens are ignored, and letters are compared
 * without ASCII case. The check is the country shape only. An unknown
 * country, empty text and a shape that does not match give `false`.
 * Nothing throws and no input is mutated.
 *
 * @example
 * isPassportNumber({ text: "K1234567", country: "IN" }) // true
 * isPassportNumber({ text: "123", country: "IN" }) // false
 * @see {@link listPassportNumberCountries} Lists the countries this check knows.
 */
export function isPassportNumber({
    text,
    country,
}: IsPassportNumberArgumentsType): boolean {
    const pattern = passportPatternByCountry[toAsciiUpperCase(country)];
    if (pattern === undefined) return false;

    return pattern.test(toAsciiUpperCase(text.replace(/[ ./,-]/g, "")));
}
