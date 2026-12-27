import type { FormatMoneyRangeArgumentsType } from "./format-money-range.type.js";
import { createMoneyFormatter } from "../utils/format.util.js";
import { assertCurrencyOf, assertMoney } from "../utils/money.util.js";
import { toMajorUnits } from "../to-major-units/to-major-units.js";

/**
 * Writes a range of two amounts for a locale, such as a price range.
 *
 * Two equal ends are written as one amount. Where the locale would write one
 * minus sign for two negative ends, as in `-$5.00–1.00`, both are written in
 * full with " – " between them.
 *
 * @throws {@link RangeError} When an end is not money, the currencies differ,
 * `from` is above `to`, or the locale is not a language tag.
 * @example
 * formatMoneyRange({ from: { amount: 500, currency: "USD" }, to: { amount: 1000, currency: "USD" } }) // "$5.00 – $10.00"
 * formatMoneyRange({ from: { amount: 2000, currency: "USD" }, to: { amount: 3000, currency: "USD" }, hidesZeroDecimals: true }) // "$20 – $30"
 * formatMoneyRange({ from: { amount: -500, currency: "USD" }, to: { amount: -100, currency: "USD" } }) // "-$5.00 – -$1.00"
 * @see {@link formatMoney}
 */
export function formatMoneyRange({
    from,
    to,
    locale = "en",
    currencyDisplay = "symbol",
    hidesZeroDecimals = false,
}: FormatMoneyRangeArgumentsType): string {
    assertMoney(from, "formatMoneyRange", "from");
    assertCurrencyOf(to, from.currency, "formatMoneyRange", "to");
    if (from.amount > to.amount) {
        throw new RangeError(
            `formatMoneyRange: to.amount must be at least from.amount, received ${to.amount}`,
        );
    }

    // `Intl` reads decimal strings exactly; its types say number and, before
    // ES2023, do not know `formatRange`.
    const formatter = createMoneyFormatter({
        currency: from.currency,
        locale,
        currencyDisplay,
        functionName: "formatMoneyRange",
        hiddenZeroDecimalsOf: hidesZeroDecimals
            ? [from.amount, to.amount]
            : undefined,
    }) as Intl.NumberFormat & {
        formatRange(start: string, end: string): string;
        formatRangeToParts(
            start: string,
            end: string,
        ): { type: string; source: string }[];
    };
    const start = toMajorUnits(from);
    const write = (amount: string) =>
        formatter.format(amount as unknown as number);
    if (from.amount === to.amount) return write(start);

    const end = toMajorUnits(to);
    const losesSign =
        to.amount < 0 &&
        !formatter
            .formatRangeToParts(start, end)
            .some(
                (part) =>
                    part.type === "minusSign" && part.source === "endRange",
            );

    return losesSign
        ? `${write(start)} – ${write(end)}`
        : formatter.formatRange(start, end);
}
