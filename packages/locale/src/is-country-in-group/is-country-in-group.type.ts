/** A group of countries. */
export type CountryGroupType =
    | "europeanUnion"
    | "europeanEconomicArea"
    | "eurozone"
    | "schengenArea"
    | "sepa"
    | "europeanFreeTradeAssociation"
    | "gulfCooperationCouncil"
    | "asean";

/** Arguments of `isCountryInGroup`. */
export type IsCountryInGroupArgumentsType = {
    /** A code of the country that `getCountry` reads. */
    country: string;
    /**
     * The group: the European Union, the European Economic Area, the countries
     * whose money is the euro by membership, the Schengen area, the Single
     * Euro Payments Area, EFTA, the Gulf Cooperation Council or ASEAN.
     */
    group: CountryGroupType;
};
