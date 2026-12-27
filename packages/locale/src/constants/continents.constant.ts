import type { ContinentType } from "../list-countries/list-countries.type.js";

/**
 * The continents with their two-letter codes, sorted by name.
 *
 * The codes are those of GeoNames, not of ISO 3166.
 *
 * @example
 * CONTINENTS.map((continent) => continent.code) // ["AF", "AN", "AS", "EU", "NA", "OC", "SA"]
 * @see {@link listCountries} Lists the countries of one continent.
 */
export const CONTINENTS: readonly ContinentType[] = [
    { code: "AF", name: "Africa" },
    { code: "AN", name: "Antarctica" },
    { code: "AS", name: "Asia" },
    { code: "EU", name: "Europe" },
    { code: "NA", name: "North America" },
    { code: "OC", name: "Oceania" },
    { code: "SA", name: "South America" },
];
