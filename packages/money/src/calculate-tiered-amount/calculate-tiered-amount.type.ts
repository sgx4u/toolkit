import type { RoundingModeType } from "@sgx4u/number";
import type { MoneyType } from "../types/money.type.js";

export type PriceTierType = {
    /**
     * The largest quantity of the tier, above that of the tier before. Only the
     * last tier may leave it out, and then it has no end.
     */
    upTo?: number;
    /**
     * The price of one unit in minor units, 0 or more. It may be a fraction of
     * a minor unit, such as `"0.25"`.
     */
    unitPrice: number | string;
    /**
     * A fee in minor units, added once when the tier is used.
     *
     * @defaultValue `0`
     */
    flatFee?: number | string;
};

export type CalculateTieredAmountArgumentsType = {
    /** How many units, 0 or more. */
    quantity: number;
    /** The tiers, from the lowest, at most 1000. */
    tiers: readonly PriceTierType[];
    /**
     * `"graduated"` prices each unit by the tier it falls in; `"volume"` prices
     * all units by the tier the quantity reaches.
     */
    tierMode: "graduated" | "volume";
    /** The ISO 4217 code of the prices and the total, in any letter case. */
    currency: string;
    /**
     * How the exact total is rounded to a minor unit.
     *
     * @defaultValue `"halfExpand"`
     */
    mode?: RoundingModeType;
};

export type TieredAmountType = {
    /** The amount to pay. */
    total: MoneyType;
    /** Each tier used: its index in `tiers`, its units and its amount. */
    tiers: { tier: number; quantity: number; amount: MoneyType }[];
};
