export type MoneyType = {
    /**
     * The amount in minor units, such as cents: a safe integer. 12.34 US
     * dollars is 1234.
     */
    amount: number;
    /** The three capital letters of the ISO 4217 code, such as `"USD"`. */
    currency: string;
};
