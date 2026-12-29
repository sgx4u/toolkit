import { vatCountryRules } from "../data/vat-countries.data.js";
import type { VatCountryRuleType } from "../data/vat-countries.data.js";
import { toAsciiUpperCase } from "../utils/ascii-case.util.js";
import { readTextArguments } from "../utils/arguments.util.js";
import { matchesIdRules } from "../utils/id-rule.util.js";
import { stripSpaces } from "../utils/space.util.js";
import type { IsVatArgumentsType } from "./is-vat.type.js";

const rulesByCode = /* @__PURE__ */ new Map<string, VatCountryRuleType>(
    /* @__PURE__ */ vatCountryRules.map((rule) => [rule.code, rule]),
);

/**
 * Reports whether text is a VAT number for a known prefix.
 *
 * The call takes the text itself or one arguments object. The country is the
 * first two letters, unless `country` is passed. Spaces, dots and hyphens are
 * ignored, and so are the other separators `isTaxId` allows for that country,
 * such as the `/` of a German number, and any white space around the text.
 * Full-width and Arabic digits are read as digits. The prefixes are those of
 * the EU member states, `GB`, `XI` for Northern Ireland, `CH` and `NO`. Greece
 * is `EL`; `GR` is an unknown prefix. Each number passes the rule `isTaxId` has
 * for its country, check digit included where the number has one. A Bulgarian
 * number of ten digits, a person's, has only its length checked: the tax office
 * has issued such numbers since 2024 with no published check digit. `isTaxId`
 * knows Greece as `GR` and Northern Ireland as `GB`, and for some countries it
 * ignores fewer separators, so it can refuse a spelling that passes here. A
 * Swiss number is written with `CHE`, also when `country` is `CH`, and ends in
 * `MWST`, `TVA`, `IVA` or `TPV`. A Norwegian one ends in `MVA`. A number that
 * passes is well formed; only the tax office knows whether it is registered. A
 * number whose digits are all zero, five or more of them, is a placeholder. It,
 * an unknown prefix, an unknown `country`, empty text and a failed check give
 * `false`. Nothing throws and no input is mutated.
 *
 * @decision White space around the text is ignored, a tab or line break too, because a pasted number often has it.
 *
 * @example
 * isVat("DE136695976") // true
 * isVat("DE136695977") // false
 * isVat("DE136/695976") // true
 * isVat("CHE-116.281.710 MWST") // true
 * isVat("NO923609016MVA") // true
 * isVat({ text: "0428759497", country: "BE" }) // true
 * isVat("GR123456789") // false
 * @see {@link listVatCountries} Lists the VAT prefixes this check knows.
 * @see {@link isTaxId} Checks a tax identification number.
 * @see {@link isPostalCode} Checks one postal code.
 */
export function isVat(input: string | IsVatArgumentsType): boolean {
    const { text, country } = readTextArguments<IsVatArgumentsType>(input);
    const compact = toAsciiUpperCase(
        stripSpaces(text.trim()).replace(/[.-]/g, ""),
    );
    const code =
        country === undefined ? compact.slice(0, 2) : toAsciiUpperCase(country);
    const found = rulesByCode.get(code);
    if (found === undefined) return false;

    const { rule, lead = code } = found;
    const matches = (body: string): boolean =>
        matchesIdRules([rule], `${lead}${body}`);
    const hasPrefix = compact.startsWith(code);

    // A French key can be the letters FR: with `country` set, the whole text
    // is then the body.
    return (
        (hasPrefix && matches(compact.slice(code.length))) ||
        (country !== undefined && matches(compact))
    );
}
