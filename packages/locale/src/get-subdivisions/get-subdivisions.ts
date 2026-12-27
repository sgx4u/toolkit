import { subdivisionsByCountry } from "../data/subdivisions.data.js";
import { getCountry } from "../get-country/get-country.js";
import type { CountryCodeType } from "../data/codes.type.js";
import { sortByName } from "../utils/sort-by-name.util.js";
import type { SubdivisionType } from "./get-subdivisions.type.js";

const subdivisionsRead = new Map<CountryCodeType, SubdivisionType[]>();

/**
 * Returns the states, provinces and other parts of a country, sorted by name.
 *
 * The country is any code `getCountry` reads. The list holds every level of
 * ISO 3166-2: a part of a larger part names it in `parent`, so keep the
 * records without one for the first level, such as the four nations of the
 * United Kingdom. Hong Kong, Macao and Taiwan are countries here, not parts of
 * China. Names are in English, and those of India are spelled as
 * `listGstStates` spells them. An unknown country, and one with no
 * parts, gives an empty array. The array is a new one on every call and the
 * records in it are shared.
 *
 * @example
 * getSubdivisions("IN").length // 36
 * getSubdivisions("AE")[0]?.code // "AE-AZ"
 * getSubdivisions("GB").filter((part) => part.parent === undefined).length // 4
 * getSubdivisions("ZZ") // []
 * @see {@link getSubdivision} One part by its code.
 * @see {@link findSubdivisionByName} One part by its name.
 */
export function getSubdivisions(country: string): SubdivisionType[] {
    const code = getCountry(country)?.alpha2;
    if (code === undefined) return [];
    let subdivisions = subdivisionsRead.get(code);
    if (subdivisions === undefined) {
        subdivisions = readSubdivisions(code);
        subdivisionsRead.set(code, subdivisions);
    }

    return [...subdivisions];
}

/** Reads the packed list of one country, sorted by name. */
function readSubdivisions(country: CountryCodeType): SubdivisionType[] {
    const packed = subdivisionsByCountry[country];
    if (packed === undefined) return [];
    const items = packed.split(";").map((entry): SubdivisionType => {
        const [suffix = "", rest = ""] = entry.split("=");
        const [name = "", parent] = rest.split(">");
        const record = { code: `${country}-${suffix}`, name, country };

        return parent === undefined
            ? record
            : { ...record, parent: `${country}-${parent}` };
    });

    return sortByName({ items, nameOf: (item) => item.name });
}
