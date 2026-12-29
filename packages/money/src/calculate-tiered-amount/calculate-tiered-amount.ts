import { subtractPrecise } from "@sgx4u/number";
import type {
    CalculateTieredAmountArgumentsType,
    PriceTierType,
    TieredAmountType,
} from "./calculate-tiered-amount.type.js";
import {
    addRatios,
    divideRounded,
    readRatio,
    requireRatio,
} from "../utils/decimal.util.js";
import type { RatioType } from "../utils/decimal.util.js";
import { assertCurrencyCode, toMoney } from "../utils/money.util.js";

/** The most tiers in one price. */
const maximumTiers = 1000;

/** The part of the quantity that one tier prices. */
type TierUseType = { tier: number; quantity: number; price: PriceTierType };

/**
 * Prices a quantity by tiers, as usage billing, quantity discounts and tax
 * slabs do.
 *
 * In `"graduated"` mode each tier prices the units that fall in it. In
 * `"volume"` mode the tier the whole quantity reaches prices every unit. A tier
 * holds the quantities up to and including its `upTo`. A flat fee is added for
 * each tier used. The exact total is rounded once, and the amounts of the tiers
 * add up to it. A quantity of 0 gives a total of 0 and no tiers.
 *
 * @returns The total, and for each tier used its index, quantity and amount.
 * @throws {@link RangeError} When the quantity or a price is negative or not a
 * number, `upTo` values do not increase, a tier other than the last lacks one,
 * the quantity is past the last tier, there are no tiers or more than 1000,
 * a price is a text of more than 100 characters, `currency` is not three
 * letters, or the total is outside the safe integer range.
 * @example
 * calculateTieredAmount({ quantity: 1500, currency: "USD", tierMode: "graduated", tiers: [{ upTo: 1000, unitPrice: "0.5" }, { unitPrice: "0.25" }] }).total // { amount: 625, currency: "USD" }
 * calculateTieredAmount({ quantity: 1500, currency: "USD", tierMode: "volume", tiers: [{ upTo: 1000, unitPrice: "0.5" }, { unitPrice: "0.25" }] }).total // { amount: 375, currency: "USD" }
 */
export function calculateTieredAmount({
    quantity,
    tiers,
    tierMode,
    currency,
    mode = "halfExpand",
}: CalculateTieredAmountArgumentsType): TieredAmountType {
    assertCurrencyCode(currency, "calculateTieredAmount", "currency");
    requireRatio(quantity, "calculateTieredAmount", "quantity");
    assertTiers(quantity, tiers);
    const code = currency.toUpperCase();

    let exact: RatioType = { numerator: 0n, denominator: 1n };
    let rounded = 0n;
    const used = getTierUses(quantity, tiers, tierMode).map(
        ({ tier, quantity: units, price }) => {
            exact = addPrice(exact, units, price);
            const next = divideRounded(
                exact.numerator,
                exact.denominator,
                mode,
            );
            const amount = toMoney(
                next - rounded,
                code,
                "calculateTieredAmount",
            );
            rounded = next;

            return { tier, quantity: units, amount };
        },
    );

    return {
        total: toMoney(rounded, code, "calculateTieredAmount"),
        tiers: used,
    };
}

/** Throws unless the tiers have valid prices, increase and reach the quantity. */
function assertTiers(quantity: number, tiers: readonly PriceTierType[]): void {
    if (tiers.length === 0 || tiers.length > maximumTiers) {
        throw new RangeError(
            `calculateTieredAmount: tiers must be a list of 1 to ${maximumTiers} tiers, received ${tiers.length}`,
        );
    }

    // Also the prices of tiers that this quantity does not use.
    for (const { unitPrice, flatFee = 0 } of tiers) {
        requireRatio(unitPrice, "calculateTieredAmount", "unitPrice");
        requireRatio(flatFee, "calculateTieredAmount", "flatFee");
    }

    let previous = 0;
    for (const [index, { upTo }] of tiers.entries()) {
        if (upTo === undefined && index === tiers.length - 1) return;
        if (upTo === undefined || !(upTo > previous)) {
            throw new RangeError(
                `calculateTieredAmount: tiers[${index}].upTo must be a number above ${previous}, received ${upTo}`,
            );
        }

        previous = upTo;
    }

    if (quantity > previous) {
        throw new RangeError(
            `calculateTieredAmount: quantity must be at most ${previous}, the end of the last tier, received ${quantity}`,
        );
    }
}

/** The tiers that price the quantity, with the units of each. */
function getTierUses(
    quantity: number,
    tiers: readonly PriceTierType[],
    tierMode: "graduated" | "volume",
): TierUseType[] {
    if (quantity === 0) return [];
    if (tierMode === "volume") {
        const tier = tiers.findIndex(
            ({ upTo }) => upTo === undefined || quantity <= upTo,
        );

        return [{ tier, quantity, price: tiers[tier]! }];
    }

    const uses: TierUseType[] = [];
    let start = 0;
    for (const [tier, price] of tiers.entries()) {
        if (quantity <= start) break;
        const end = Math.min(quantity, price.upTo ?? quantity);
        uses.push({
            tier,
            quantity: subtractPrecise({ first: end, second: start })!,
            price,
        });
        start = end;
    }

    return uses;
}

/** `total` plus the units times the unit price, plus the flat fee. */
function addPrice(
    total: RatioType,
    units: number,
    { unitPrice, flatFee = 0 }: PriceTierType,
): RatioType {
    const count = readRatio(units)!;
    const unit = readRatio(unitPrice)!;
    const cost = {
        numerator: count.numerator * unit.numerator,
        denominator: count.denominator * unit.denominator,
    };

    return addRatios(addRatios(total, cost), readRatio(flatFee)!);
}
