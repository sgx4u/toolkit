import { describe, expect, it } from "vitest";
import { formatMoneyRange } from "./format-money-range.js";

const usd = (amount: number) => ({ amount, currency: "USD" });

describe("formatMoneyRange", () => {
    it("writes both ends, or one when equal", () => {
        expect(formatMoneyRange({ from: usd(500), to: usd(1000) })).toEqual(
            "$5.00 – $10.00",
        );
        expect(formatMoneyRange({ from: usd(500), to: usd(500) })).toEqual(
            "$5.00",
        );
    });

    it("hides the decimals only when both ends are whole", () => {
        const write = (from: number, to: number) =>
            formatMoneyRange({
                from: usd(from),
                to: usd(to),
                hidesZeroDecimals: true,
            });
        expect(write(2000, 3000)).toBe("$20 – $30");
        expect(write(2000, 3050)).toBe("$20.00 – $30.50");
        expect(write(2050, 3000)).toBe("$20.50 – $30.00");
        expect(write(2000, 2000)).toBe("$20");
    });

    it("keeps the minus sign of both negative ends", () => {
        const write = (locale: string) =>
            formatMoneyRange({ from: usd(-500), to: usd(-100), locale });
        expect(write("en")).toBe("-$5.00 – -$1.00");
        expect(write("de")).toBe("-5,00\u00a0$ – -1,00\u00a0$");
        expect(write("ja")).toBe("-$5.00 – -$1.00");
        expect(
            formatMoneyRange({
                from: usd(-500),
                to: usd(-100),
                hidesZeroDecimals: true,
            }),
        ).toBe("-$5 – -$1");
        expect(
            formatMoneyRange({
                from: usd(-500),
                to: usd(-100),
                currencyDisplay: "name",
            }),
        ).toBe("-5.00 – -1.00 US dollars");
        expect(formatMoneyRange({ from: usd(-500), to: usd(100) })).toBe(
            "-$5.00 – $1.00",
        );
        expect(formatMoneyRange({ from: usd(-500), to: usd(0) })).toBe(
            "-$5.00 – $0.00",
        );
        expect(formatMoneyRange({ from: usd(-500), to: usd(-500) })).toBe(
            "-$5.00",
        );
    });

    it("writes a range over zero as the locale does", () => {
        expect(
            formatMoneyRange({ from: usd(-500), to: usd(100), locale: "ja" }),
        ).toBe("-$5.00 ～ $1.00");
    });

    it("refuses ends out of order or mixed", () => {
        expect(() => formatMoneyRange({ from: usd(2), to: usd(1) })).toThrow(
            "to.amount must be at least from.amount",
        );
        expect(() =>
            formatMoneyRange({
                from: usd(1),
                to: { amount: 2, currency: "EUR" },
            }),
        ).toThrow("to.currency must be USD");
    });
});
