import type { MoneyType } from "./money.type.js";

/** One of several taxes on a price. */
export type TaxType = {
    /** What the tax is called, such as `"GST"`. It is copied to the result. */
    name: string;
    /** The rate in percent, 0 or more: 9.975 is 9.975%. */
    rate: number;
    /**
     * Whether the tax is charged on the net price plus the taxes listed before
     * it.
     *
     * @defaultValue `false`
     */
    isCompound?: boolean;
};

/** A net price, the taxes on it and the price with tax. */
export type TaxBreakdownType = {
    /** The price before tax. */
    net: MoneyType;
    /** Each tax and its amount, in the order given. */
    taxes: { name: string; amount: MoneyType }[];
    /** The sum of the taxes. */
    tax: MoneyType;
    /** `net` plus `tax`. */
    gross: MoneyType;
};
