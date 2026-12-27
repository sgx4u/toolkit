import { describe, expect, it } from "vitest";
import { formatMoney } from "../format-money/format-money.js";
import { fromMajorUnits } from "../from-major-units/from-major-units.js";
import { formatMoneyCompact } from "../format-money-compact/format-money-compact.js";
import { currencyMarks } from "../data/currency-marks.data.js";
import { parseMoney } from "./parse-money.js";

const usd = (amount: number) => ({ amount, currency: "USD" });

describe("parseMoney", () => {
    it("reads amounts as they are written", () => {
        expect(parseMoney({ text: "$1,234.50", currency: "usd" })).toEqual(
            usd(123450),
        );
        expect(parseMoney({ text: "($20)", currency: "USD" })).toEqual(
            usd(-2000),
        );
        expect(
            parseMoney({ text: "1.234,50 €", currency: "EUR", locale: "de" }),
        ).toEqual({ amount: 123450, currency: "EUR" });
        expect(
            parseMoney({ text: "₹1,00,000", currency: "INR", locale: "en-IN" })
                ?.amount,
        ).toEqual(10_000_000);
        expect(parseMoney({ text: "¥500", currency: "JPY" })?.amount).toEqual(
            500,
        );
    });

    it("reads back what formatMoney writes", () => {
        for (const locale of [
            "en",
            "de",
            "fr",
            "en-IN",
            "ar-EG",
            "ja",
            "fr-CH",
            "de-AT",
            "en-CH",
        ]) {
            for (const currency of ["USD", "JPY", "KWD", "HUF", "EUR"]) {
                const money = { amount: -1234567, currency };

                expect(
                    parseMoney({
                        text: formatMoney({ money, locale }),
                        currency,
                        locale,
                    }),
                ).toEqual(money);
            }
        }
    });

    it("gives undefined for text it cannot read exactly", () => {
        for (const text of [
            "",
            "abc",
            "$1.234",
            "$1.2.3",
            "$99,999,999,999,999.99",
            "1".repeat(101),
        ]) {
            expect(parseMoney({ text, currency: "USD" })).toBeUndefined();
        }
    });

    it("reads at most 10^15 minor units", () => {
        const read = (text: string) =>
            parseMoney({ text, currency: "USD" })?.amount;

        expect(read("10,000,000,000,000.00")).toBe(1e15);
        expect(read("-10,000,000,000,000.00")).toBe(-1e15);
        expect(read("10,000,000,000,000.01")).toBeUndefined();
        expect(read("-10,000,000,000,000.01")).toBeUndefined();
    });

    it("reads the Indian ending for no paise", () => {
        for (const [text, amount] of [
            ["₹500/-", 50_000],
            ["Rs. 1,23,456/-", 12_345_600],
            ["500 /-", 50_000],
            ["500/- INR", 50_000],
            ["-₹500/-", -50_000],
        ] as const) {
            expect(parseMoney({ text, currency: "INR" })?.amount).toBe(amount);
        }
    });

    it("refuses a plus sign after the number, which means or more", () => {
        for (const text of ["$5+", "5+", "5 USD+", "USD 5+"]) {
            expect(parseMoney({ text, currency: "USD" })).toBeUndefined();
        }
        expect(parseMoney({ text: "+$5", currency: "USD" })).toEqual(usd(500));
    });

    it("gives undefined for a dot before the decimal sign", () => {
        for (const text of ["..5", "$..5", "..5 USD", "-..5"]) {
            expect(parseMoney({ text, currency: "USD" })).toBeUndefined();
        }
        expect(parseMoney({ text: "$.5", currency: "USD" })).toEqual(usd(50));
    });

    it("reads a leading decimal sign of the locale", () => {
        for (const text of [",5", "-,5 €", "€ ,5"]) {
            expect(
                Math.abs(
                    parseMoney({ text, currency: "EUR", locale: "de" })!.amount,
                ),
            ).toBe(50);
        }
    });

    it("reads a code and a sign of the currency together", () => {
        expect(parseMoney({ text: "USD $5", currency: "USD" })).toEqual(
            usd(500),
        );
        expect(parseMoney({ text: "CAD $5K", currency: "CAD" })?.amount).toBe(
            500_000,
        );
        expect(parseMoney({ text: "CAD $5", currency: "USD" })).toBe(undefined);
    });

    it("refuses a dot that may group digits or start decimals", () => {
        // `en-BE` writes money as `1,234.50` and plain numbers as `1.234,5`.
        for (const text of ["$1.230", "USD 1.230"]) {
            expect(
                parseMoney({ text, currency: "USD", locale: "en-BE" }),
            ).toBeUndefined();
        }
    });

    it("reads KM as the Bosnian mark, also where kM is a suffix", () => {
        for (const locale of ["bs", "ca"]) {
            const read = (currency: string) =>
                parseMoney({ text: "5 KM", currency, locale })?.amount;

            expect(read("BAM")).toBe(500);
            expect(read("EUR")).toBeUndefined();
        }
    });

    it("reads Cr as a crore but not CR, which marks a credit", () => {
        for (const text of ["5 Cr", "5 cr", "5 crore"]) {
            expect(parseMoney({ text, currency: "INR" })?.amount).toBe(
                5_000_000_000,
            );
        }
        for (const [text, currency] of [
            ["5,000.00 CR", "INR"],
            ["₹5 CR", "INR"],
            ["$5.00 CR", "USD"],
            ["5.00 CR USD", "USD"],
        ] as const) {
            expect(parseMoney({ text, currency })).toBeUndefined();
        }
    });

    it("refuses a bad code", () => {
        expect(() => parseMoney({ text: "1", currency: "$" })).toThrow(
            "parseMoney: currency must be",
        );
    });

    it("reads a compact amount with its full value", () => {
        for (const [text, locale, currency, amount] of [
            ["$1.2K", "en", "USD", 120_000],
            ["5k", "en", "USD", 500_000],
            ["$2M", "en", "USD", 200_000_000],
            ["5 lakh", "en", "INR", 50_000_000],
            ["₹1.2Cr", "en-IN", "INR", 1_200_000_000],
            ["1,2 Mio. $", "de", "USD", 120_000_000],
            ["1.2M€", "en", "EUR", 120_000_000],
            ["$5MM", "en", "USD", 500_000_000],
        ] as const) {
            expect(parseMoney({ text, locale, currency })?.amount).toBe(amount);
        }
        expect(parseMoney({ text: "5 items", currency: "USD" })).toBe(
            undefined,
        );
        expect(parseMoney({ text: "$5 mil", currency: "USD" })).toBe(undefined);
    });

    it("refuses the mark of another currency", () => {
        for (const [text, currency, locale] of [
            ["€5", "USD", "en"],
            ["$5", "EUR", "en"],
            ["5 GBP", "USD", "en"],
            ["5 A$", "USD", "en"],
            ["5 T$", "USD", "en"],
            ["5 kr", "USD", "en"],
            ["€5K", "USD", "en"],
            ["5K €", "USD", "en"],
            ["500 K", "USD", "de"],
            ["1$50", "USD", "pt-PT"],
            ["5 € USD", "USD", "en"],
            ["5 USD €", "USD", "en"],
        ] as const) {
            expect(parseMoney({ text, currency, locale })).toBeUndefined();
        }
    });

    it("counts a shared mark for every currency that has it", () => {
        for (const [text, currencies] of [
            ["$5", ["USD", "CAD", "AUD", "MXN"]],
            ["5 kr", ["SEK", "NOK", "DKK", "ISK"]],
            ["¥5", ["JPY", "CNY"]],
            ["Rs. 5", ["INR", "PKR", "LKR", "NPR"]],
            ["5", ["USD", "EUR", "KWD"]],
            ["usd 5", ["USD"]],
            ["US $ 5", ["USD"]],
        ] as const) {
            for (const currency of currencies) {
                expect(parseMoney({ text, currency })).toBeDefined();
            }
        }
    });

    it("reads every listed mark for each of its currencies", () => {
        for (const [mark, currencies] of Object.entries(currencyMarks)) {
            for (const currency of currencies.split(" ")) {
                expect(
                    parseMoney({ text: `${mark} 5`, currency }),
                    `${mark} ${currency}`,
                ).toEqual(fromMajorUnits({ value: 5, currency }));
            }
        }
    });

    it("refuses more decimals than are written exactly", () => {
        for (const [text, currency] of [
            ["19.990000000000000001", "USD"],
            ["100.0000000000000000001", "JPY"],
            ["10000000000000.0000001", "USD"],
        ] as const) {
            expect(parseMoney({ text, currency })).toBeUndefined();
        }
        expect(
            parseMoney({ text: "19.990000000000000000", currency: "USD" }),
        ).toEqual(usd(1999));
    });

    it("reads a compact amount in the digits of the locale", () => {
        for (const locale of ["fa", "ar-EG", "ar-SA", "mr", "ne", "my", "as"]) {
            const money = usd(12_000_000);
            const text = formatMoneyCompact({ money, locale });

            expect(parseMoney({ text, currency: "USD", locale })).toEqual(
                money,
            );
        }
    });

    it("takes a mark with a space off as one mark", () => {
        for (const [text, locale, currency, amount] of [
            ["1 k $ US", "fr-CA", "USD", 100_000],
            ["1,2 M F CFA", "fr", "XOF", 1_200_000],
            ["-5 F CFA", "fr", "XOF", -5],
            ["(USD 5)", "en", "USD", -500],
        ] as const) {
            expect(parseMoney({ text, locale, currency })?.amount).toBe(amount);
        }
        // Not a trillion or a billion of `$`, and never the mark `MK`.
        for (const text of ["1 T$", "1 B$", "1 K EUR", "1 M K"]) {
            expect(parseMoney({ text, currency: "USD" })).toBeUndefined();
        }
    });

    it("reads a mark of two words written as one", () => {
        for (const [text, locale, amount] of [
            ["1 500 FCFA", "fr", 1500],
            ["FCFA 1500", "fr", 1500],
            ["1.2M FCFA", "en", 1_200_000],
        ] as const) {
            expect(parseMoney({ text, locale, currency: "XOF" })?.amount).toBe(
                amount,
            );
        }
    });

    it("reads euros with the separators the locale writes them with", () => {
        // Swiss English groups euros with a comma and dollars with an apostrophe.
        const locale = "en-CH";
        for (const currency of ["EUR", "USD"]) {
            const written = new Intl.NumberFormat(locale, {
                style: "currency",
                currency,
                currencyDisplay: "code",
                maximumFractionDigits: 0,
            }).format(1234);

            expect(
                parseMoney({ text: `${written} K`, currency, locale })?.amount,
            ).toBe(123_400_000);
        }
    });

    it("reads euros that a locale groups unlike its other currencies", () => {
        // `en-SE` writes euros with `1,234.5` and dollars with `1 234,5`.
        for (const [text, amount] of [
            ["€1,234", 123_400],
            ["1,234 EUR", 123_400],
            ["1,234 K €", 123_400_000],
        ] as const) {
            expect(
                parseMoney({ text, currency: "EUR", locale: "en-SE" })?.amount,
            ).toBe(amount);
        }
    });

    it("reads the escudo with its sign between the digits", () => {
        const read = (text: string) =>
            parseMoney({ text, currency: "CVE", locale: "pt-CV" })?.amount;

        expect(read("1$50")).toBe(150);
        expect(read("CVE 1$50")).toBe(150);
    });

    it("reads a K of the kyat or of a thousand", () => {
        const read = (text: string, locale: string) =>
            parseMoney({ text, locale, currency: "MMK" })?.amount;

        expect(read("500 K", "de")).toBe(50_000);
        expect(read("500 K", "en")).toBe(50_000_000);
        expect(read("MMK 500 K", "de")).toBe(50_000_000);
    });

    it("reads back codes and digits that Intl does not have", () => {
        for (const [currency, locale] of [
            ["CLF", "en"],
            ["UYW", "en"],
            ["VED", "de"],
            ["IQD", "en-DE"],
            ["IQD", "en-BE"],
            ["XOF", "fa"],
            ["USD", "pt-CV"],
        ] as const) {
            const money = { amount: 12345, currency };
            const text = formatMoney({ money, locale });

            expect(parseMoney({ text, currency, locale })).toEqual(money);
        }
    });

    it("refuses a locale that is not a language tag", () => {
        expect(() =>
            parseMoney({ text: "€1,5", currency: "EUR", locale: "de_DE" }),
        ).toThrow("parseMoney: locale must be");
    });
});

describe("parseMoney on an amount without cents", () => {
    it.each([
        ["de-CH", "CHF", "CHF", "5.-", 500],
        ["de-CH", "CHF", "Fr.", "5.-", 500],
        ["de", "EUR", "€", "5,-", 500],
        ["de-CH", "CHF", "CHF", "5.--", 500],
        ["de", "EUR", "€", "5,--", 500],
        ["de-CH", "CHF", "CHF", "5.–", 500],
        ["de", "EUR", "€", "5,—", 500],
        ["de-CH", "CHF", "CHF", "1’000.-", 100_000],
        ["de-CH", "CHF", "CHF", "1'250.-", 125_000],
        ["de", "EUR", "€", "1.250,-", 125_000],
        ["en", "USD", "$", "5.-", 500],
        ["en", "USD", "USD", "5.--", 500],
        ["nb", "NOK", "kr", "5,-", 500],
        ["pt-BR", "BRL", "R$", "5,-", 500],
    ])(
        "reads the %s %s price with %s and %j",
        (locale, currency, mark, price, amount) => {
            const read = (text: string) =>
                parseMoney({ text, currency, locale })?.amount;

            for (const text of [
                price,
                `${mark} ${price}`,
                `${mark}${price}`,
                `${price} ${mark}`,
            ]) {
                expect([text, read(text)]).toEqual([text, amount]);
            }
            for (const text of [
                `-${price}`,
                `-${price} ${mark}`,
                `-${mark} ${price}`,
                `${mark} -${price}`,
                `(${mark} ${price})`,
                `(${price} ${mark})`,
            ]) {
                expect([text, read(text)]).toEqual([text, -amount]);
            }
        },
    );

    it.each([
        ["en", "USD", "5.00-"],
        ["en", "USD", "$5.00-"],
        ["en", "USD", "5.00- USD"],
        ["de", "EUR", "5,00- €"],
        ["de-CH", "CHF", "CHF 5.00-"],
        ["en", "USD", "5.- USD-"],
    ])("reads the trailing minus in %s %s %j", (locale, currency, text) => {
        expect(parseMoney({ text, currency, locale })?.amount).toBe(-500);
    });

    it.each([
        ["de", "1,000.- €"],
        ["de", "5,50.- €"],
        ["de", "5,- M €"],
    ])("refuses the %s text %j", (locale, text) => {
        expect(parseMoney({ text, currency: "EUR", locale })).toBeUndefined();
    });
});

describe("parseMoney on a word the locale reads its own way", () => {
    it.each([
        ["1 MM euro", "kea"],
        ["1 MM €", "pt-PT"],
    ])("reads %j in %s as a thousand million", (text, locale) => {
        expect(parseMoney({ text, currency: "EUR", locale })).toEqual({
            amount: 100_000_000_000,
            currency: "EUR",
        });
    });
});
