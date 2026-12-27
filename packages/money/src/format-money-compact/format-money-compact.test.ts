import { describe, expect, it } from "vitest";
import { formatMoney } from "../format-money/format-money.js";
import { formatMoneyCompact } from "./format-money-compact.js";

const usd = (amount: number) => ({ amount, currency: "USD" });

describe("formatMoneyCompact", () => {
    it("shortens large amounts and writes others in full", () => {
        expect(formatMoneyCompact({ money: usd(123456) })).toEqual("$1.2K");
        expect(formatMoneyCompact({ money: usd(-250000000) })).toEqual(
            "-$2.5M",
        );
        expect(formatMoneyCompact({ money: usd(525) })).toEqual("$5.25");
        expect(
            formatMoneyCompact({
                money: { amount: 123456, currency: "EUR" },
                locale: "de",
            }),
        ).toEqual("1.234,56\u00a0€");
    });

    it("passes the options to both forms", () => {
        const options = {
            signDisplay: "exceptZero",
            currencySign: "accounting",
            hidesZeroDecimals: true,
        } as const;
        expect(
            [123456, -123456, 2000, -2000, -2050, 0].map((amount) =>
                formatMoneyCompact({ money: usd(amount), ...options }),
            ),
        ).toEqual(["+$1.2K", "-$1.2K", "+$20", "($20)", "($20.50)", "$0"]);
    });

    it("refuses a bad locale", () => {
        expect(() =>
            formatMoneyCompact({ money: usd(1), locale: "en_US" }),
        ).toThrow("formatMoneyCompact: locale must be");
    });

    it("writes an amount in full whose short form is wrong", () => {
        const money = { amount: 10_000_000_000_000, currency: "INR" };
        expect(formatMoneyCompact({ money, locale: "bn-IN" })).toBe(
            formatMoney({ money, locale: "bn-IN" }),
        );
    });
});
