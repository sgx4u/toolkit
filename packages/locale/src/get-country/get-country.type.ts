import type {
    CountryAlpha3CodeType,
    CountryCodeType,
    CurrencyCodeType,
    LanguageCodeType,
} from "../data/codes.type.js";
import type { ContinentCodeType } from "../list-countries/list-countries.type.js";

/** One country. */
export type CountryType = {
    /** ISO 3166-1 alpha-2 code. `XK`, Kosovo, is user-assigned and not in ISO 3166-1. */
    readonly alpha2: CountryCodeType;
    /** ISO 3166-1 alpha-3 code. `XKX` is user-assigned. */
    readonly alpha3: CountryAlpha3CodeType;
    /** ISO 3166-1 numeric code, three digits. Kosovo has none. */
    readonly numeric?: string;
    /** English name. */
    readonly name: string;
    /** Continent the country is listed under. */
    readonly continent: ContinentCodeType;
    /** English name of the capital, when the country has one. */
    readonly capital?: string;
    /** ISO 4217 codes of the money in use, in the order of the source. */
    readonly currencies: readonly CurrencyCodeType[];
    /**
     * ISO 639-1 codes of the languages official in the whole country, the most
     * spoken first. A language official only in a part of it, such as those of
     * the states of India or Spain, is not listed, and neither is one without
     * an ISO 639-1 code.
     */
    readonly languages: readonly LanguageCodeType[];
    /** Telephone country code without `+`, when the country has a numbering plan. */
    readonly callingCode?: string;
    /** Country domain with its dot, such as `.in`, when there is one. */
    readonly topLevelDomain?: string;
};
