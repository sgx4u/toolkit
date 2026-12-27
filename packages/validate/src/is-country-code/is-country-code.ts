import { iso3166Alpha2, iso3166Alpha3 } from "../data/iso-3166-1.data.js";
import { toAsciiUpperCase } from "../utils/ascii-case.util.js";
import { readTextArguments } from "../utils/arguments.util.js";
import type { IsCountryCodeArgumentsType } from "./is-country-code.type.js";

let alpha2: Set<string> | undefined;
let alpha3: Set<string> | undefined;

/**
 * Reports whether text is an ISO 3166-1 country code.
 *
 * The call takes the text itself or one arguments object. `format`
 * defaults to `"either"`, which accepts alpha-2 and alpha-3. Matching
 * ignores ASCII case. The table holds the assigned codes only: a
 * withdrawn code such as `SU`, `EU`, and empty text give `false`. Kosovo's
 * user-assigned `XK` and `XKX` give `false` unless `allowKosovo` is `true`. A
 * `format` outside the type gives `false`. The
 * table is shipped with the package, so the answer does not depend on
 * the runtime's `Intl` data. Nothing throws and no input is mutated.
 *
 * @example
 * isCountryCode("US") // true
 * isCountryCode("usa") // true
 * isCountryCode({ text: "US", format: "alpha-3" }) // false
 * isCountryCode("XK") // false
 * isCountryCode({ text: "XK", allowKosovo: true }) // true
 * @see {@link isCurrencyCode} Checks an ISO 4217 currency code.
 * @see {@link isLanguageTag} Checks a well-formed BCP 47 language tag.
 */
export function isCountryCode(
    input: string | IsCountryCodeArgumentsType,
): boolean {
    const {
        text,
        format = "either",
        allowKosovo = false,
    } = readTextArguments<IsCountryCodeArgumentsType>(input);
    const code = toAsciiUpperCase(text);
    alpha2 ??= new Set(iso3166Alpha2.match(/../g));
    alpha3 ??= new Set(iso3166Alpha3.match(/.../g));
    const isAlpha2 = alpha2.has(code) || (allowKosovo && code === "XK");
    const isAlpha3 = alpha3.has(code) || (allowKosovo && code === "XKX");
    if (format === "alpha-2") return isAlpha2;
    if (format === "alpha-3") return isAlpha3;

    return format === "either" && (isAlpha2 || isAlpha3);
}
