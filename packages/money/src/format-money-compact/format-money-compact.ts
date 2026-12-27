import type { FormatMoneyArgumentsType } from "../format-money/format-money.type.js";
import { assertMoney } from "../utils/money.util.js";
import { createMoneyFormatter } from "../utils/format.util.js";
import { formatMoney } from "../format-money/format-money.js";
import { toMajorUnits } from "../to-major-units/to-major-units.js";

/**
 * Writes a money value in a short form, such as `$1.2K`.
 *
 * A shortened amount has at most one decimal. An amount the locale does not
 * shorten, such as a small one, or thousands in German, is written in full, as
 * {@link formatMoney} writes it. So is one whose short form in `Intl` is that of
 * a smaller amount, such as 100 billion in Bengali. `signDisplay` applies to
 * both forms. `currencySign` and `hidesZeroDecimals` change only an amount
 * written in full: `Intl` has no accounting style for a short form, which keeps
 * the minus sign, and a short form never ends in a zero decimal.
 *
 * @throws {@link RangeError} When `money` is not money or the locale is not a
 * language tag.
 * @example
 * formatMoneyCompact({ money: { amount: 123456, currency: "USD" } }) // "$1.2K"
 * formatMoneyCompact({ money: { amount: 525, currency: "USD" } }) // "$5.25"
 * formatMoneyCompact({ money: { amount: -525, currency: "USD" }, currencySign: "accounting" }) // "($5.25)"
 * formatMoneyCompact({ money: { amount: 2000, currency: "USD" }, hidesZeroDecimals: true }) // "$20"
 * @see {@link formatMoney}
 */
export function formatMoneyCompact({
    money,
    locale = "en",
    currencyDisplay = "symbol",
    signDisplay = "auto",
    currencySign = "standard",
    hidesZeroDecimals = false,
}: FormatMoneyArgumentsType): string {
    assertMoney(money, "formatMoneyCompact", "money");
    const decimal = toMajorUnits(money) as unknown as number;
    const formatter = createMoneyFormatter({
        currency: money.currency,
        locale,
        currencyDisplay,
        functionName: "formatMoneyCompact",
        isCompact: true,
        signDisplay,
        currencySign,
    });
    const parts = formatter.formatToParts(decimal);
    const text = parts.map((part) => part.value).join("");
    const isShort = parts.some((part) => part.type === "compact");

    return isShort && !isSharedText(text, Number(decimal), formatter)
        ? text
        : formatMoney({
              money,
              locale,
              currencyDisplay,
              signDisplay,
              currencySign,
              hidesZeroDecimals,
          });
}

/**
 * Whether `text` also stands for an amount that is a power of ten smaller, as
 * in Bengali, where `Intl` writes 100 billion as it writes 10 million.
 */
function isSharedText(
    text: string,
    value: number,
    formatter: Intl.NumberFormat,
): boolean {
    const bare = text.replace(/\s/g, "");
    for (let smaller = value / 10; Math.abs(smaller) >= 1000; smaller /= 10) {
        const other = formatter.format(smaller);
        if (other.replace(/\s/g, "") === bare) return true;
    }

    return false;
}
