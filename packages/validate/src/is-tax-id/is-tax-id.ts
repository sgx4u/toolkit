import { taxIdRulesByCountry } from "../data/tax-id.data.js";
import { toAsciiUpperCase } from "../utils/ascii-case.util.js";
import { matchesIdRules } from "../utils/id-rule.util.js";
import type { IsTaxIdArgumentsType } from "./is-tax-id.type.js";

/**
 * Reports whether text is a tax identification number for `country`.
 *
 * `country` is required, so the call takes one arguments object. Personal and
 * business tax numbers of that country are accepted, including India's PAN. The
 * check digit is verified for a kind of number that has one, and only the shape
 * for the others, so a mistyped number that also has the shape of an unchecked
 * kind passes, as an eight-digit Peruvian number does. An Indian GSTIN passes
 * only with `Z` as its 14th character, a state code in use and a PAN whose
 * fourth letter names a holder. A German Steuernummer has no check digit that
 * holds in every state, so with `DE` any 10, 11 or 13 digits of its shape pass,
 * a mistyped Steuer-ID among them. A Bulgarian number of ten digits also has
 * only its shape checked: it can be a person's VAT number, which the tax office
 * has issued since 2024 with no published check digit. `isNationalId` does not
 * read a Steuernummer: with `DE` it accepts a Steuer-ID and a social insurance
 * number and verifies the check digit of each. Spaces and common punctuation
 * allowed by the country rule are ignored, and so is any white space around the
 * text. An unknown country, empty text and a number that fits no kind give
 * `false`, and so does a placeholder of zeros: digits that are all zero, five
 * or more of them when letters stand with them, as in `CHE000000000`. Nothing
 * throws and no input is mutated.
 *
 * @decision White space around the text is ignored, a tab or line break too, because a pasted number often has it.
 *
 * @example
 * isTaxId({ text: "AAPPV8261K", country: "IN" }) // true
 * isTaxId({ text: "36574261809", country: "DE" }) // true
 * isTaxId({ text: "AAPPV82611", country: "IN" }) // false
 * @see {@link listTaxIdCountries} Lists the countries this check knows.
 * @see {@link isNationalId} Checks a national identity number.
 * @see {@link isVat} Checks a VAT number with its prefix.
 */
export function isTaxId({ text, country }: IsTaxIdArgumentsType): boolean {
    const code = toAsciiUpperCase(country);
    const rules = taxIdRulesByCountry[code];
    const trimmed = text.trim();
    if (matchesIdRules(rules, trimmed)) return true;

    // A French VAT key can be the letters FR, which read as the prefix.
    return (
        (code === "FR" || code === "MC") &&
        matchesIdRules(rules, `FR${trimmed}`)
    );
}
