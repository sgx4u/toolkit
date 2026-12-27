import type { RoundingModeType } from "@sgx4u/number";
import type { MoneyType } from "../types/money.type.js";
import type { DiscountType } from "../types/discount.type.js";
import type { TaxType } from "../types/tax.type.js";

export type LineItemType = {
    /** The price of one unit, in the currency of every line. */
    unitPrice: MoneyType;
    /** How many units, 0 or more; 1.5 is one and a half. */
    quantity: number;
    /** What is taken off the whole line, before tax. */
    discount?: DiscountType;
    /**
     * The tax rate of the line in percent, 0 or more, for one tax with no
     * name. A line has `taxRate` or `taxes`, not both; an empty `taxes` list
     * counts as left out.
     *
     * @defaultValue `0`
     */
    taxRate?: number;
    /**
     * The named taxes of the line, at most 100, each name and rate once. The
     * order matters only for a compound tax. An empty list is no tax.
     *
     * @defaultValue `[]`
     */
    taxes?: readonly TaxType[];
};

export type SumLineItemsArgumentsType = {
    /** The lines. */
    lines: readonly LineItemType[];
    /**
     * What is taken off the whole order, first to last, after the discounts of
     * the lines and before tax. A percentage counts on what is left.
     *
     * @defaultValue `[]`
     */
    discounts?: readonly DiscountType[];
    /**
     * The code of every line, in capital letters. It is needed when `lines` may
     * be empty.
     *
     * @defaultValue The currency of the first line
     */
    currency?: string;
    /**
     * Whether the unit prices include tax.
     *
     * @defaultValue `false`
     */
    isTaxIncluded?: boolean;
    /**
     * How a value between two minor units is rounded.
     *
     * @defaultValue `"halfExpand"`
     */
    mode?: RoundingModeType;
};

export type LineItemTotalType = {
    /** The unit price times the quantity, rounded, as the prices are written. */
    subtotal: MoneyType;
    /** The discount of the line and its share of the discounts of the order. */
    discount: MoneyType;
    /** The line without tax. */
    net: MoneyType;
    /** Every tax of the line together. */
    tax: MoneyType;
    /** `net` plus `tax`. */
    total: MoneyType;
};

export type LineItemsTotalType = {
    /** The lines before discounts, as the prices are written. */
    subtotal: MoneyType;
    /** What the discounts of the lines and of the order take off together. */
    discount: MoneyType;
    /**
     * The amounts of each line, in the order of `lines`. Their `subtotal`,
     * `discount`, `net`, `tax` and `total` each add up to the field of the
     * same name here.
     */
    lines: LineItemTotalType[];
    /** What each of `discounts` takes off, in the order given. */
    orderDiscounts: MoneyType[];
    /** The total without tax. */
    net: MoneyType;
    /** The tax of every rate together. */
    tax: MoneyType;
    /** The total to pay. */
    total: MoneyType;
    /**
     * The net amount and the tax of each rate, for the lines without named
     * taxes.
     */
    taxes: { rate: number; net: MoneyType; tax: MoneyType }[];
    /**
     * Each named tax, one entry for each name and rate. `net` is the net amount
     * of the lines that carry the tax, so a line with two taxes is in the `net`
     * of both; it is not the compound base. When the prices include tax, it is
     * the price of those lines less every named tax in them, each rounded once.
     */
    namedTaxes: {
        name: string;
        rate: number;
        net: MoneyType;
        tax: MoneyType;
    }[];
};
