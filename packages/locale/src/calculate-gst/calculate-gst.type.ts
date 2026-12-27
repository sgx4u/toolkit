/** The arguments of `calculateGst`. */
export type CalculateGstArgumentsType = {
    /**
     * The amount in rupees, before tax unless `isInclusive` is `true`. It is
     * rounded to the paisa first. A negative amount, such as for a credit
     * note, gives negative parts.
     */
    amount: number;
    /**
     * The whole GST rate in percent, such as `18`. From 0 to 1000, and used to
     * six decimals.
     */
    rate: number;
    /** The two digit GST state code of the supplier, such as `"27"`. */
    supplierStateCode: string;
    /**
     * The two digit GST state code of the place of supply. When `isInterState`
     * is `true`, any two digits are accepted.
     */
    placeOfSupplyStateCode: string;
    /**
     * Whether `amount` already includes the tax.
     *
     * @defaultValue `false`
     */
    isInclusive?: boolean;
    /**
     * Whether to charge integrated tax although the two codes are the same,
     * as for a supply to or by a Special Economic Zone, or an export.
     *
     * @defaultValue `false`
     */
    isInterState?: boolean;
};

/** The taxes on one amount, in rupees. */
export type GstBreakdownType = {
    /** The amount before tax. */
    taxableAmount: number;
    /** CGST, on a supply inside one state or union territory. */
    centralTax: number;
    /** SGST, on a supply inside a state or a territory with a legislature. */
    stateTax: number;
    /** UTGST, on a supply inside a union territory without a legislature. */
    unionTerritoryTax: number;
    /** IGST, on a supply between states or union territories. */
    integratedTax: number;
    /**
     * The taxable amount and the taxes together. It is exact to the paisa
     * below 70 trillion rupees, which only a rate far above 100 can pass.
     */
    total: number;
};
