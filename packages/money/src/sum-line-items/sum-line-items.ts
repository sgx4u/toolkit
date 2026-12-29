import { allocateByWeights } from "@sgx4u/number";
import type { RoundingModeType } from "@sgx4u/number";
import type { DiscountType } from "../types/discount.type.js";
import type {
    LineItemTotalType,
    LineItemType,
    LineItemsTotalType,
    SumLineItemsArgumentsType,
} from "./sum-line-items.type.js";
import type { MoneyType } from "../types/money.type.js";
import type { TaxType } from "../types/tax.type.js";
import {
    divideRounded,
    getCommonDivisor,
    requireRatio,
} from "../utils/decimal.util.js";
import type { RatioType } from "../utils/decimal.util.js";
import { getDiscountAmount } from "../utils/discount.util.js";
import { assertCurrencyOf, toMoney } from "../utils/money.util.js";
import { getSize, getTaxFactors, roundTaxes } from "../utils/tax.util.js";

/** One named tax, told apart by its name and rate. */
type NamedTaxType = { key: string; name: string; rate: number };

/** A list of named taxes, with each as an exact share of the price. */
type TaxSetType = { taxes: NamedTaxType[]; factors: RatioType[] };

/** One line in minor units, as it is worked out. */
type LineType = {
    /** The unit price times the quantity, rounded. */
    price: bigint;
    /** What the discounts of the line and of the order take off. */
    discount: bigint;
    tax: bigint;
    /** How far `tax` is below the exact taxes, as a numerator. */
    owed: bigint;
};

/**
 * The lines with one tax rate, or with one list of named taxes, and the sum of
 * their amounts in minor units.
 */
type GroupType = {
    price: bigint;
    rate: number;
    set?: TaxSetType;
    lines: LineType[];
};

/** A value to round to a whole part, and what its line is already short of. */
type ExactType = { value: bigint; owed: bigint };

/**
 * The lines of one list of named taxes, with the exact share of each tax by its
 * key, as a numerator over the denominator all the lists share.
 */
type SharesType = {
    price: bigint;
    lines: readonly LineType[];
    taxes: readonly NamedTaxType[];
    factors: ReadonlyMap<string, bigint>;
};

/**
 * Totals the priced lines of an invoice or a cart, with the tax of each rate or
 * named tax.
 *
 * A line is its unit price times its quantity, rounded, less its own discount.
 * The tax of a rate is worked out once on the sum of the lines with that rate
 * and then rounded, not line by line. Lines with no rate count as rate 0. When
 * the prices include tax, the tax is taken out of them and the total is the
 * price; otherwise it is added.
 *
 * A line can instead list several named `taxes`, and the lines can have
 * different lists, such as GST on every line and PST on some. Each name and rate
 * is worked out once, on all the lines that carry it, and rounded once. A
 * compound tax counts on the net price plus the exact taxes listed before it on
 * its line. When the prices include tax, each tax is its exact share of the
 * prices that carry it, and the named taxes together never take more than those
 * lines cost, so on a tiny amount a later one can be less than its share.
 *
 * `lines` of the result holds what each line comes to. A discount of the order
 * is spread over the lines of each rate or list of taxes by price, so a returned
 * line beside them gives back its part. The tax of a rate or a named tax, rounded
 * once, is shared over the lines that carry it by their exact parts, and the
 * minor units left over go to the lines that lost the largest fractions. A line's
 * tax can so differ from the tax of that line alone by about a minor unit for
 * each tax on it. When the prices include several named taxes, on lines of a few
 * minor units the tax of a line can come out above its price, which leaves its
 * `net` below 0.
 *
 * `discounts` are for the whole order, such as a coupon code. They are taken
 * off after the discounts of the lines, first to last, and before tax. Each is
 * spread by price over the tax rates and the different lists of taxes, so every
 * tax goes down with it. `subtotal - discount` is `net` when the prices
 * lack tax and `total` when they include it, and `net + tax` is always `total`.
 *
 * @returns The sums; one entry in `taxes` for each rate of the lines without
 * named taxes, and one in `namedTaxes` for each name and rate, both in the order
 * they first appear. `tax` is the sum of the taxes of both lists.
 * @throws {@link RangeError} When the lines mix currencies, a quantity or a
 * rate is negative, a discount is not valid, a discounted line is negative, a
 * line has both `taxRate` and a `taxes` list that is not empty, a line lists
 * more than 100 taxes or one name and rate twice, `discounts` are given while
 * the lines of any tax rate or list of taxes add up to less than 0, there are no
 * lines and no `currency`, or a sum is outside the safe integer range.
 * @decision `discounts` throw when the lines of one tax rate or list of taxes
 * add up to less than 0, also when the whole order is above 0, because a
 * discount is spread by price and a negative price has no share of it.
 * @example
 * sumLineItems({ lines: [{ unitPrice: { amount: 1000, currency: "EUR" }, quantity: 2, taxRate: 19 }, { unitPrice: { amount: 500, currency: "EUR" }, quantity: 1, taxRate: 7 }] }).total // { amount: 2915, currency: "EUR" }
 * sumLineItems({ lines: [{ unitPrice: { amount: 3000, currency: "USD" }, quantity: 1 }, { unitPrice: { amount: 1000, currency: "USD" }, quantity: 1 }], discounts: [{ percent: 20, maximum: { amount: 500, currency: "USD" } }] }).lines.map(({ total }) => total.amount) // [2625, 875]
 * sumLineItems({ lines: [{ unitPrice: { amount: 1010, currency: "CAD" }, quantity: 1, taxes: [{ name: "GST", rate: 5 }] }, { unitPrice: { amount: 1010, currency: "CAD" }, quantity: 1, taxes: [{ name: "GST", rate: 5 }, { name: "PST", rate: 7 }] }] }).namedTaxes.map(({ tax }) => tax.amount) // [101, 71]
 * @see {@link addTax}
 * @see {@link addTaxes} The named taxes of one price.
 */
export function sumLineItems({
    lines,
    currency = lines[0]?.unitPrice.currency,
    discounts = [],
    isTaxIncluded = false,
    mode = "halfExpand",
}: SumLineItemsArgumentsType): LineItemsTotalType {
    if (currency === undefined || !/^[A-Z]{3}$/.test(currency)) {
        throw new RangeError(
            `sumLineItems: currency must be three capital letters, given when there are no lines, received ${currency}`,
        );
    }

    const money = (amount: bigint | number): MoneyType =>
        toMoney(amount, currency, "sumLineItems");
    let subtotal = 0n;
    let discount = 0n;
    const priced: LineType[] = [];
    const byTax = new Map<string, GroupType>();
    for (const line of lines) {
        const amounts = readLine(line, currency, mode);
        subtotal += amounts.price;
        discount += amounts.discount;
        const group = findGroup(line, byTax, isTaxIncluded);
        group.price += amounts.price - amounts.discount;
        const item = { ...amounts, tax: 0n, owed: 0n };
        group.lines.push(item);
        priced.push(item);
    }

    const groups = [...byTax.values()];
    const orderDiscounts = discounts.map((item) => {
        const amount = takeOrderDiscount(groups, {
            currency,
            discount: item,
            mode,
        });
        discount += BigInt(amount);

        return money(amount);
    });
    for (const group of groups) spreadOrderDiscount(group);

    let tax = 0n;
    const rated = groups.filter(({ set }) => set === undefined);
    const taxes = rated.map(({ rate, price, lines: own }) => {
        const percent = requireRatio(rate, "sumLineItems", "taxRate");
        const whole = percent.denominator * 100n;
        const over = isTaxIncluded ? whole + percent.numerator : whole;
        const amount = divideRounded(price * percent.numerator, over, mode);
        shareTax(
            amount,
            own.map((line) => ({
                line,
                value: (line.price - line.discount) * percent.numerator,
            })),
            over,
        );
        tax += amount;
        const net = isTaxIncluded ? price - amount : price;

        return { rate, net: money(net), tax: money(amount) };
    });
    const namedTaxes = totalNamedTaxes(groups, isTaxIncluded, mode).map(
        ({ name, rate, net, amount }) => {
            tax += amount;

            return { name, rate, net: money(net), tax: money(amount) };
        },
    );
    const taxed = subtotal - discount;
    const net = isTaxIncluded ? taxed - tax : taxed;

    return {
        subtotal: money(subtotal),
        discount: money(discount),
        orderDiscounts,
        net: money(net),
        tax: money(tax),
        total: money(net + tax),
        lines: priced.map((line) => totalLine(line, currency, isTaxIncluded)),
        taxes,
        namedTaxes,
    };
}

/** The price of a line and what its discount takes off. */
function readLine(
    { unitPrice, quantity, discount }: LineItemType,
    currency: string,
    mode: RoundingModeType,
): { price: bigint; discount: bigint } {
    assertCurrencyOf(unitPrice, currency, "sumLineItems", "unitPrice");
    const count = requireRatio(quantity, "sumLineItems", "quantity");
    const price = divideRounded(
        BigInt(unitPrice.amount) * count.numerator,
        count.denominator,
        mode,
    );
    if (discount === undefined) return { price, discount: 0n };

    const taken = getDiscountAmount({
        price: toMoney(price, currency, "sumLineItems").amount,
        currency,
        discount,
        mode,
        functionName: "sumLineItems",
    });

    return { price, discount: BigInt(taken) };
}

/**
 * The group of the rate or list of taxes of a line, added to `groups` when it
 * is not there yet.
 */
function findGroup(
    { taxRate, taxes = [] }: LineItemType,
    groups: Map<string, GroupType>,
    isTaxIncluded: boolean,
): GroupType {
    if (taxes.length > 0 && taxRate !== undefined) {
        throw new RangeError(
            `sumLineItems: taxes must be left out of a line with a taxRate, received both with taxRate ${taxRate}`,
        );
    }

    const rate = taxRate ?? 0;
    const key = taxes.length === 0 ? String(rate) : readSetKey(taxes);
    let group = groups.get(key);
    if (group === undefined) {
        group = { price: 0n, rate, lines: [] };
        if (taxes.length > 0) group.set = readTaxSet(taxes, isTaxIncluded);
        groups.set(key, group);
    }

    return group;
}

/** Takes one discount off the groups by their price, and returns its amount. */
function takeOrderDiscount(
    groups: readonly GroupType[],
    {
        currency,
        discount,
        mode,
    }: { currency: string; discount: DiscountType; mode: RoundingModeType },
): number {
    const prices = groups.map(
        ({ price }) => toMoney(price, currency, "sumLineItems").amount,
    );
    if (prices.some((price) => price < 0)) {
        throw new RangeError(
            `sumLineItems: discounts must be on lines whose sum for each tax rate or list of taxes is 0 or more, received [${prices.join(", ")}]`,
        );
    }

    const sum = groups.reduce((total, { price }) => total + price, 0n);
    const amount = getDiscountAmount({
        price: toMoney(sum, currency, "sumLineItems").amount,
        currency,
        discount,
        mode,
        functionName: "sumLineItems",
    });
    const parts = allocateByWeights({ total: amount, weights: prices });
    for (const [index, group] of groups.entries()) {
        group.price -= BigInt(parts[index]!);
    }

    return amount;
}

/** Gives each line of a group its part of what the order discounts took. */
function spreadOrderDiscount({ price, lines }: GroupType): void {
    const values = lines.map((line) => line.price - line.discount);
    const before = values.reduce((sum, value) => sum + value, 0n);
    const taken = before - price;
    if (taken === 0n) return;

    const parts = allocateExactly(
        taken,
        values.map((value) => ({ value: value * taken, owed: 0n })),
        before,
    );
    for (const [index, line] of lines.entries()) line.discount += parts[index]!;
}

/** Adds to each line its part of one tax, and notes what it is short of. */
function shareTax(
    amount: bigint,
    values: readonly { line: LineType; value: bigint }[],
    denominator: bigint,
): void {
    const parts = allocateExactly(
        amount,
        values.map(({ line, value }) => ({ value, owed: line.owed })),
        denominator,
    );
    for (const [index, { line, value }] of values.entries()) {
        line.tax += parts[index]!;
        line.owed += value - parts[index]! * denominator;
    }
}

/**
 * The net amount and the tax of each named tax, in the order they first appear,
 * with the tax shared over the lines that carry it.
 */
function totalNamedTaxes(
    groups: readonly GroupType[],
    isTaxIncluded: boolean,
    mode: RoundingModeType,
): { name: string; rate: number; net: bigint; amount: bigint }[] {
    const { denominator, shares } = shareNamedTaxes(groups);
    const carriers = new Map<string, NamedTaxType & { own: SharesType[] }>();
    for (const share of shares) {
        for (const tax of share.taxes) {
            const carrier = carriers.get(tax.key);
            if (carrier === undefined) {
                carriers.set(tax.key, { ...tax, own: [share] });
            } else carrier.own.push(share);
        }
    }

    const round = (own: readonly SharesType[]): bigint[] =>
        roundNamedTaxes(own, denominator, isTaxIncluded, mode);
    const amounts = round(shares);

    return [...carriers.values()].map(({ key, name, rate, own }, index) => {
        let net = own.reduce((sum, { price }) => sum + price, 0n);
        // The net of included prices is what is left after every tax in them.
        if (isTaxIncluded) for (const tax of round(own)) net -= tax;

        const amount = amounts[index]!;
        const values = own.flatMap(({ lines, factors }) =>
            lines.map((line) => ({
                line,
                value: (line.price - line.discount) * factors.get(key)!,
            })),
        );
        shareTax(amount, values, denominator);

        return { name, rate, net, amount };
    });
}

/** The amounts of one line as money. */
function totalLine(
    { price, discount, tax }: LineType,
    currency: string,
    isTaxIncluded: boolean,
): LineItemTotalType {
    const net = price - discount - (isTaxIncluded ? tax : 0n);

    return {
        subtotal: toMoney(price, currency, "sumLineItems"),
        discount: toMoney(discount, currency, "sumLineItems"),
        net: toMoney(net, currency, "sumLineItems"),
        tax: toMoney(tax, currency, "sumLineItems"),
        total: toMoney(net + tax, currency, "sumLineItems"),
    };
}

/**
 * A text that is the same for two lists that tax a price alike: the order counts
 * only when a tax is compound.
 */
function readSetKey(taxes: readonly TaxType[]): string {
    const items = taxes.map(({ name, rate, isCompound = false }) =>
        JSON.stringify([name, rate, isCompound]),
    );
    if (!taxes.some(({ isCompound }) => isCompound)) items.sort();

    return `[${items.join()}]`;
}

/** The exact shares of a list of taxes that has each name and rate once. */
function readTaxSet(
    taxes: readonly TaxType[],
    isTaxIncluded: boolean,
): TaxSetType {
    const factors = getTaxFactors(taxes, isTaxIncluded, "sumLineItems");
    const seen = new Set<string>();
    const items = taxes.map(({ name, rate }) => {
        const key = JSON.stringify([name, rate]);
        if (seen.has(key)) {
            throw new RangeError(
                `sumLineItems: taxes must list each name and rate once, received ${name} at ${rate} twice`,
            );
        }

        seen.add(key);

        return { key, name, rate };
    });

    return { taxes: items, factors };
}

/**
 * Whole parts that add up to `total`, one for each exact `value` over a
 * `denominator` above 0. Each is its value rounded towards zero, and the units
 * left over go to those with the largest fraction and `owed` together, the
 * earliest first. A value of 0 gets 0. A `total` that the rounding cannot reach,
 * as when included taxes are held to the price, is spread one unit at a time.
 */
function allocateExactly(
    total: bigint,
    values: readonly ExactType[],
    denominator: bigint,
): bigint[] {
    const parts = values.map(({ value }) => value / denominator);
    let left = total - parts.reduce((sum, part) => sum + part, 0n);
    if (left === 0n) return parts;

    const step = left > 0n ? 1n : -1n;
    // Lines whose rounding lost something in the direction of `step` come first.
    const order = values
        .map(({ value, owed }, index) => {
            const rest = (value % denominator) * step;

            return { index, value, rest, rank: rest + owed * step };
        })
        .filter(({ value }) => value !== 0n)
        .sort(
            (first, second) =>
                Number(second.rest > 0n) - Number(first.rest > 0n) ||
                Number(second.rank - first.rank),
        );
    for (let turn = 0; left !== 0n; turn += 1, left -= step) {
        const { index } = order[turn % order.length]!;
        parts[index]! += step;
    }

    return parts;
}

/**
 * The taxes of each list as numerators of one denominator, so that they add up
 * as whole numbers.
 */
function shareNamedTaxes(groups: readonly GroupType[]): {
    denominator: bigint;
    shares: SharesType[];
} {
    let common = 1n;
    for (const { set } of groups) {
        for (const { denominator } of set?.factors ?? []) {
            common *= denominator / getCommonDivisor(common, denominator);
        }
    }

    const shares = groups.flatMap(({ price, lines, set }) => {
        if (set === undefined) return [];

        const factors = new Map(
            set.factors.map(({ numerator, denominator }, index) => [
                set.taxes[index]!.key,
                numerator * (common / denominator),
            ]),
        );

        return [{ price, lines, taxes: set.taxes, factors }];
    });

    return { denominator: common, shares };
}

/**
 * Each named tax on the lines of `shares`, added up exactly and rounded once, in
 * the order they first appear.
 */
function roundNamedTaxes(
    shares: readonly SharesType[],
    denominator: bigint,
    isTaxIncluded: boolean,
    mode: RoundingModeType,
): bigint[] {
    const sums = new Map<string, bigint>();
    let limit = 0n;
    for (const { price, factors } of shares) {
        limit += getSize(price);
        for (const [key, factor] of factors) {
            sums.set(key, (sums.get(key) ?? 0n) + price * factor);
        }
    }

    return roundTaxes(
        Array.from(sums.values(), (numerator) => ({ numerator, denominator })),
        mode,
        isTaxIncluded ? limit : undefined,
    );
}
