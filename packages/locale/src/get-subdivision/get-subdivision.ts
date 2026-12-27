import { getSubdivisions } from "../get-subdivisions/get-subdivisions.js";
import type { SubdivisionType } from "../get-subdivisions/get-subdivisions.type.js";

/**
 * Returns one state or province by its ISO 3166-2 code.
 *
 * The code is the alpha-2 code of the country, a hyphen and the part, such as
 * `US-CA`, in any letter case. An unknown code gives `undefined`.
 *
 * @example
 * getSubdivision("US-CA")?.name // "California"
 * getSubdivision("in-ka")?.name // "Karnataka"
 * getSubdivision("CA") // undefined
 * @see {@link getSubdivisions} The parts of a country.
 */
export function getSubdivision(code: string): SubdivisionType | undefined {
    const wanted = code.toUpperCase();

    return getSubdivisions(wanted.slice(0, 2)).find(
        (subdivision) => subdivision.code === wanted,
    );
}
