import { countryGroups } from "../data/country-groups.data.js";
import { isCountryInGroup } from "../is-country-in-group/is-country-in-group.js";
import type { CountryGroupType } from "../is-country-in-group/is-country-in-group.type.js";

/**
 * Lists the groups of countries a country is a member of.
 *
 * The country is any code `getCountry` reads. The groups and their members are
 * those of `isCountryInGroup`, in the order of its type. An unknown country,
 * and one in none of them, gives an empty array.
 *
 * @example
 * getCountryGroups("NO") // ["europeanEconomicArea", "schengenArea", "sepa", "europeanFreeTradeAssociation"]
 * getCountryGroups("IN") // []
 * @see {@link isCountryInGroup} Checks one group.
 */
export function getCountryGroups(country: string): CountryGroupType[] {
    return (Object.keys(countryGroups) as CountryGroupType[]).filter((group) =>
        isCountryInGroup({ country, group }),
    );
}
