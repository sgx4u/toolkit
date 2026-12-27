import type { RoundingModeType } from "@sgx4u/number";
import type { DiscountType } from "../types/discount.type.js";
import { divideRounded, readRatio } from "./decimal.util.js";
import { assertCurrencyOf } from "./money.util.js";

export type DiscountAmountArgumentsType = {
    /** The price in minor units, 0 or more. */
    price: number;
    currency: string;
    discount: DiscountType;
    mode: RoundingModeType;
    functionName: string;
};

/** The minor units a discount takes off a price, at most the whole price. */
export function getDiscountAmount({
    price,
    currency,
    discount,
    mode,
    functionName,
}: DiscountAmountArgumentsType): number {
    if (price < 0) {
        throw new RangeError(
            `${functionName}: the price to discount must be 0 or more, received ${price}`,
        );
    }
    if (discount.amount !== undefined) {
        assertCurrencyOf(
            discount.amount,
            currency,
            functionName,
            "discount.amount",
        );
        if (discount.amount.amount < 0) {
            throw new RangeError(
                `${functionName}: discount.amount.amount must be 0 or more, received ${discount.amount.amount}`,
            );
        }

        return Math.min(price, discount.amount.amount);
    }

    const percent = readRatio(discount.percent);
    if (
        percent === undefined ||
        !(discount.percent <= 100) ||
        percent.numerator < 0n
    ) {
        throw new RangeError(
            `${functionName}: discount.percent must be a number from 0 to 100, received ${discount.percent}`,
        );
    }

    const taken = Number(
        divideRounded(
            BigInt(price) * percent.numerator,
            percent.denominator * 100n,
            mode,
        ),
    );
    const { maximum } = discount;
    if (maximum === undefined) return taken;

    assertCurrencyOf(maximum, currency, functionName, "discount.maximum");
    if (maximum.amount < 0) {
        throw new RangeError(
            `${functionName}: discount.maximum.amount must be 0 or more, received ${maximum.amount}`,
        );
    }

    return Math.min(taken, maximum.amount);
}
