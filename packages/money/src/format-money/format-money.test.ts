import { describe, expect, it, vi } from "vitest";
import { formatMoney } from "./format-money.js";

const usd = (amount: number) => ({ amount, currency: "USD" });

describe("formatMoney", () => {
    it("writes the ISO digits for the locale", () => {
        expect(formatMoney({ money: usd(123450) })).toEqual("$1,234.50");
        expect(
            formatMoney({
                money: { amount: 123450, currency: "EUR" },
                locale: "de-DE",
            }),
        ).toEqual("1.234,50\u00a0€");
        expect(
            formatMoney({ money: { amount: 100, currency: "HUF" } }),
        ).toEqual("HUF\u00a01.00");
        expect(
            formatMoney({ money: { amount: 500, currency: "JPY" } }),
        ).toEqual("¥500");
        expect(
            formatMoney({ money: usd(500), currencyDisplay: "name" }),
        ).toEqual("5.00 US dollars");
        expect(formatMoney({ money: usd(Number.MAX_SAFE_INTEGER) })).toEqual(
            "$90,071,992,547,409.91",
        );
    });

    it("writes signs as asked", () => {
        const write = (
            amount: number,
            signDisplay: "auto" | "always" | "exceptZero" | "never",
        ) => formatMoney({ money: usd(amount), signDisplay });
        expect([500, 0, -500].map((amount) => write(amount, "always"))).toEqual(
            ["+$5.00", "+$0.00", "-$5.00"],
        );
        expect(
            [500, 0, -500].map((amount) => write(amount, "exceptZero")),
        ).toEqual(["+$5.00", "$0.00", "-$5.00"]);
        expect(write(-500, "never")).toBe("$5.00");
        expect(write(-500, "auto")).toBe("-$5.00");
    });

    it("writes accounting negatives", () => {
        const options = { currencySign: "accounting" } as const;
        expect(formatMoney({ money: usd(-500), ...options })).toBe("($5.00)");
        expect(
            formatMoney({
                money: usd(500),
                signDisplay: "exceptZero",
                ...options,
            }),
        ).toBe("+$5.00");
        expect(
            formatMoney({
                money: { amount: -500, currency: "EUR" },
                locale: "de",
                ...options,
            }),
        ).toBe("-5,00\u00a0€");
    });

    it("hides the decimals only of a whole amount", () => {
        const write = (amount: number, currency = "USD") =>
            formatMoney({
                money: { amount, currency },
                hidesZeroDecimals: true,
            });
        expect([2000, 2050, 2005, 0, -2000].map((n) => write(n))).toEqual([
            "$20",
            "$20.50",
            "$20.05",
            "$0",
            "-$20",
        ]);
        expect(write(500, "JPY")).toBe("¥500");
        expect(write(5000, "KWD")).toBe("KWD\u00a05");
        expect(write(5100, "KWD")).toBe("KWD\u00a05.100");
        expect(write(Number.MAX_SAFE_INTEGER)).toBe("$90,071,992,547,409.91");
    });

    it("makes one Intl formatter for calls with the same options", () => {
        const spy = vi.spyOn(Intl, "NumberFormat");
        const write = (amount: number, locale: string) =>
            formatMoney({ money: { amount, currency: "XTS" }, locale });
        write(100, "en");
        write(100, "de");
        const made = spy.mock.calls.length;

        expect(write(250, "en")).toBe("XTS\u00a02.50");
        expect(write(250, "de")).toBe("2,50\u00a0XTS");
        expect(spy.mock.calls).toHaveLength(made);
        spy.mockRestore();
    });

    it("refuses a bad locale", () => {
        expect(() => formatMoney({ money: usd(1), locale: "en_US" })).toThrow(
            "formatMoney: locale must be",
        );
    });
});
