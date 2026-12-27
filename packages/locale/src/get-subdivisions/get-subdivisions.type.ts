import type { CountryCodeType } from "../data/codes.type.js";

/** One state, province or other part of a country. */
export type SubdivisionType = {
    /** ISO 3166-2 code, such as `US-CA`. */
    readonly code: string;
    /** English name. */
    readonly name: string;
    /** Alpha-2 code of the country. */
    readonly country: CountryCodeType;
    /** Code of the larger part this one belongs to, when it is not of the first level. */
    readonly parent?: string;
};
