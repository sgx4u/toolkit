import type { CountryCodeType } from "../data/codes.type.js";
import { subdivisionAliases } from "../data/subdivision-aliases.data.js";
import { getSubdivisions } from "../get-subdivisions/get-subdivisions.js";
import type { SubdivisionType } from "../get-subdivisions/get-subdivisions.type.js";
import { toNameKeys } from "../utils/name-key.util.js";
import type { FindSubdivisionByNameArgumentsType } from "./find-subdivision-by-name.type.js";

const namesRead = new Map<CountryCodeType, Map<string, SubdivisionType>>();

/**
 * Returns the state or province of a country that a name or short code means.
 *
 * It is for addresses that hold "california" or "CA" where a service needs
 * `US-CA`. A name is the English one of the data, or one of a few short,
 * everyday and earlier names such as "Washington DC", "Karaganda", "Orissa" or "J&K".
 * Case, accents and punctuation do not count, and an apostrophe may be typed
 * either way or left out. When no name matches, the text is read as the code,
 * with or without the country in front and with or without dots, as in "N.Y.".
 * Of two parts with one name, the one of
 * the higher level wins, and of the same level the first that `getSubdivisions`
 * lists. Text that matches nothing gives `undefined`.
 *
 * @decision The short forms of Indian states such as `J&K`, `DNH` and `TG` are read, as `getGstStateCode` reads them, because people write them in addresses.
 * @decision A code with dots, such as `N.Y.`, is read, because people write it in addresses.
 *
 * @example
 * findSubdivisionByName({ country: "US", name: "california" })?.code // "US-CA"
 * findSubdivisionByName({ country: "US", name: "CA" })?.code // "US-CA"
 * findSubdivisionByName({ country: "US", name: "N.Y." })?.code // "US-NY"
 * findSubdivisionByName({ country: "BR", name: "Sao Paulo" })?.code // "BR-SP"
 * findSubdivisionByName({ country: "US", name: "Washington D.C." })?.code // "US-DC"
 * findSubdivisionByName({ country: "US", name: "Calif." }) // undefined
 * @see {@link getSubdivision} Looks one up by its full code.
 * @see {@link findCountryByName} Finds a country by name.
 */
export function findSubdivisionByName(
    findSubdivisionByNameArguments: FindSubdivisionByNameArgumentsType,
): SubdivisionType | undefined {
    const { country, name } = findSubdivisionByNameArguments;
    const keys = toNameKeys(name);
    const subdivisions = getSubdivisions(country);
    const names = readNames(subdivisions);
    // Only the dot of a single letter goes, so "Calif." is no code.
    const code = name.trim().replace(/(?<!\p{L})(\p{L})\.\s*/gu, "$1");
    const match = keys
        .map((key) => names.get(key))
        .find((subdivision) => subdivision !== undefined);

    return (
        match ?? subdivisions.find((subdivision) => isCodeOf(subdivision, code))
    );
}

/**
 * The parts of a country by the key of each of their names, built on its first
 * call. A name that two parts share is that of the first, and a part is listed
 * after the larger part with its name.
 */
function readNames(
    subdivisions: readonly SubdivisionType[],
): ReadonlyMap<string, SubdivisionType> {
    const country = subdivisions[0]?.country;
    if (country === undefined) return new Map();

    let names = namesRead.get(country);
    if (names === undefined) {
        names = new Map();
        for (const subdivision of subdivisions) {
            const { code, name } = subdivision;
            const spellings = [name, ...(subdivisionAliases[code] ?? [])];
            for (const key of spellings.flatMap(toNameKeys)) {
                if (!names.has(key)) names.set(key, subdivision);
            }
        }

        namesRead.set(country, names);
    }

    return names;
}

/** Whether `text` is the code of the part, with or without its country. */
function isCodeOf({ code, country }: SubdivisionType, text: string): boolean {
    const wanted = text.toLowerCase();

    return [code, code.slice(country.length + 1)].some(
        (candidate) => candidate.toLowerCase() === wanted,
    );
}
