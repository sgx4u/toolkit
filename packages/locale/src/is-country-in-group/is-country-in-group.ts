import { countryGroups } from "../data/country-groups.data.js";
import { getCountry } from "../get-country/get-country.js";
import type { IsCountryInGroupArgumentsType } from "./is-country-in-group.type.js";

/**
 * Reports whether a country is a member of a group of countries.
 *
 * The country is any code `getCountry` reads; an unknown one gives `false`.
 * The members are those of 23 December 2026. The list of `"sepa"` holds the
 * territories with a code of their own that the European Payments Council
 * lists, such as Jersey. The other groups hold states only, so a territory
 * such as French Guiana (`GF`) is not in them.
 *
 * Membership is not legal or tax advice: the United Kingdom is outside the
 * European Economic Area and still has its own GDPR.
 *
 * @example
 * isCountryInGroup({ country: "DE", group: "europeanUnion" }) // true
 * isCountryInGroup({ country: "GB", group: "europeanEconomicArea" }) // false
 * isCountryInGroup({ country: "CHE", group: "sepa" }) // true
 * @see {@link getCountryGroups} Every group of a country.
 */
export function isCountryInGroup(
    isCountryInGroupArguments: IsCountryInGroupArgumentsType,
): boolean {
    const { country, group } = isCountryInGroupArguments;
    const code = getCountry(country)?.alpha2;

    return code !== undefined && countryGroups[group].split(" ").includes(code);
}
