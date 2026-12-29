import type { RoundingModeType } from "@sgx4u/number";
import type { MoneyType } from "../types/money.type.js";
import type { TaxType, TaxBreakdownType } from "../types/tax.type.js";
import { addRatios, divideRounded, requireRatio } from "./decimal.util.js";
import type { RatioType } from "./decimal.util.js";
import { toMoney } from "./money.util.js";

/** The most taxes on one price; compound taxes grow the exact fractions. */
const maximumTaxes = 100;

export type TaxesArgumentsType = {
    /** The net price, or the price with tax when `isIncluded`. */
    money: MoneyType;
    taxes: readonly TaxType[];
    isIncluded: boolean;
    mode: RoundingModeType;
    functionName: string;
};

/** The net, the taxes and the gross of a price that has or lacks the taxes. */
export function getTaxBreakdown({
    money,
    taxes,
    isIncluded,
    mode,
    functionName,
}: TaxesArgumentsType): TaxBreakdownType {
    const price = BigInt(money.amount);
    const amounts = roundTaxes(
        getTaxFactors(taxes, isIncluded, functionName).map(
            ({ numerator, denominator }) => ({
                numerator: price * numerator,
                denominator,
            }),
        ),
        mode,
        isIncluded ? getSize(price) : undefined,
    );
    const tax = amounts.reduce((sum, amount) => sum + amount, 0n);
    const net = isIncluded ? price - tax : price;
    const write = (amount: bigint): MoneyType =>
        toMoney(amount, money.currency, functionName);

    return {
        net: write(net),
        taxes: taxes.map(({ name }, index) => ({
            name,
            amount: write(amounts[index]!),
        })),
        tax: write(tax),
        gross: write(net + tax),
    };
}

/** Each tax as an exact share of the price that lacks or includes them all. */
export function getTaxFactors(
    taxes: readonly TaxType[],
    isIncluded: boolean,
    functionName: string,
): RatioType[] {
    if (taxes.length > maximumTaxes) {
        throw new RangeError(
            `${functionName}: taxes must be a list of at most ${maximumTaxes} taxes, received ${taxes.length}`,
        );
    }

    // The net price as 1, and then with each tax added to it.
    let gross: RatioType = { numerator: 1n, denominator: 1n };
    const factors = taxes.map(({ rate, isCompound = false }) => {
        const percent = requireRatio(rate, functionName, "rate");
        const base = isCompound ? gross : { numerator: 1n, denominator: 1n };
        const factor = {
            numerator: percent.numerator * base.numerator,
            denominator: percent.denominator * 100n * base.denominator,
        };
        gross = addRatios(gross, factor);

        return factor;
    });
    if (!isIncluded) return factors;

    return factors.map(({ numerator, denominator }) => ({
        numerator: numerator * gross.denominator,
        denominator: denominator * gross.numerator,
    }));
}

/**
 * Each exact tax rounded once, in order. Taxes rounded up one by one could take
 * more than the price that includes them, so `limit`, the size of that price,
 * holds them to it together.
 */
export function roundTaxes(
    taxes: readonly RatioType[],
    mode: RoundingModeType,
    limit?: bigint,
): bigint[] {
    let left = limit;

    return taxes.map(({ numerator, denominator }) => {
        const amount = divideRounded(numerator, denominator, mode);
        if (left === undefined) return amount;

        const size = getSize(amount);
        const taken = size > left ? left : size;
        left -= taken;

        return amount < 0n ? -taken : taken;
    });
}

/** A whole number without its sign. */
export function getSize(value: bigint): bigint {
    return value < 0n ? -value : value;
}
