import { nationalIdRulesByCountry } from "../data/national-id.data.js";
import { toAsciiUpperCase } from "../utils/ascii-case.util.js";
import { matchesIdRules } from "../utils/id-rule.util.js";
import type { IsNationalIdArgumentsType } from "./is-national-id.type.js";

/**
 * Reports whether text is a person's national identity number for `country`.
 *
 * `country` is required, so the call takes one arguments object. A kind or a
 * prefix of number that only a company holds is left to `isTaxId`: among them
 * the ten-digit Angolan NIF, the eleven-digit Italian codice fiscale (which a
 * person holds only as a provisional code) and an Irish number whose second
 * letter is H. A company's number that has the shape and check of a person's,
 * such as a Croatian OIB, a Chilean RUT or an Israeli company number, passes.
 * India's Aadhaar passes when it is twelve digits that start with 2 to 9, do
 * not read the same backwards and end in a matching Verhoeff check digit. For a
 * country whose numbers have no check digit only the shape is checked, and a
 * mistyped number that also has the shape of an unchecked kind passes: any nine
 * digits pass with `PE`, as a foreigner card can be. Spaces and common
 * punctuation allowed by the country rule are ignored, and so is any white
 * space around the text. An unknown country, empty text and a failed check
 * digit give `false`, and so does a placeholder of zeros: digits that are all
 * zero, five or more of them when letters stand with them. Nothing throws and
 * no input is mutated.
 *
 * @decision White space around the text is ignored, a tab or line break too, because a pasted number often has it.
 *
 * @example
 * isNationalId({ text: "234123412346", country: "IN" }) // true
 * isNationalId({ text: "123", country: "IN" }) // false
 * @see {@link listNationalIdCountries} Lists the countries this check knows.
 * @see {@link isTaxId} Checks a tax identification number.
 */
export function isNationalId({
    text,
    country,
}: IsNationalIdArgumentsType): boolean {
    return matchesIdRules(
        nationalIdRulesByCountry[toAsciiUpperCase(country)],
        text.trim(),
    );
}
