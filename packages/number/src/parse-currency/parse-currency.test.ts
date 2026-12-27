import { describe, expect, it } from "vitest";
import { parseCurrency } from "./parse-currency.js";

describe("parseCurrency", () => {
    it.each([
        ["$1,234.50", 1234.5],
        ["-$5.00", -5],
        ["$-5", -5],
        ["($20)", -20],
        ["USD 100", 100],
        ["100 USD", 100],
        ["US$5", 5],
        ["Rs. 500", 500],
        ["Rs.500", 500],
        ["$.5", 0.5],
        ["+$3", 3],
        ["42", 42],
        ["$1.2M", 1_200_000],
        ["$3B", 3e9],
        ["1.5k", 1500],
        ["₹5 lakh", 500_000],
        ["₹2 Cr", 2e7],
        ["₹2 cr", 2e7],
        ["₹2 crore", 2e7],
        ["₹500/-", 500],
        ["₹500 /-", 500],
        ["Rs. 1,23,456/-", 123_456],
        ["Rs.500.50/-", 500.5],
        ["500/- INR", 500],
        ["-₹500/-", -500],
        ["(₹500/-)", -500],
        ["Rs..5", 0.5],
        ["-$1.5M USD", -1_500_000],
        ["($2k)", -2000],
        ["5 Kč", 5],
        ["1.2MUSD", 1_200_000],
        ["$1.2M€", 1_200_000],
        ["5 KWD", 5],
        ["500 K", 500_000],
        ["5 lakh$", 500_000],
        ["2 million£", 2_000_000],
        ["1.2bn$", 1.2e9],
        ["5 T$", 5],
        ["5 BN$", 5],
        ["2 k", 2000],
        ["2K USD", 2000],
        ["5 M$", 5_000_000],
        ["1.5M£", 1_500_000],
        ["5K$", 5000],
        ["2k₺", 2000],
        ["$1.2 K", 1200],
        ["1.2 K USD", 1200],
        ["-500 K", -500_000],
        ["$1.5MM", 1_500_000],
        ["1.5 MM USD", 1_500_000],
        ["$1.5MM€", 1_500_000],
        ["5 F CFA", 5],
        ["5 $US", 5],
        ["5 euros", 5],
        ["$0", 0],
        ["$0.00", 0],
        ["5US$", 5],
        ["USD 5 US$", 5],
    ])("reads %j", (text, value) => {
        expect(parseCurrency(text)).toBe(value);
    });

    it.each([
        ["de", "1.234,50 €", 1234.5],
        ["de", "1,2 Mio. €", 1_200_000],
        ["de", "1,2 Mio.€", 1_200_000],
        ["de-CH", "CHF 1’000.50", 1000.5],
        ["en-IN", "₹10L", 1_000_000],
        ["ja", "1.5万円", 15_000],
        ["de", "-1.234,50 €", -1234.5],
        ["en-IN", "₹1,00,000", 100000],
        ["de-CH", "CHF-5.00", -5],
        ["ca", "1.234,00 KM", 1234],
        ["es-US", "$1.2 K", 1200],
        ["de", "500 K", 500],
        ["my", "\u1045\u1040\u1040 K", 500],
        ["en", "500 K", 500_000],
        ["ro", "1,2 K USD", 1200],
        ["ar-EG", "\u061c-\u0661\u066b\u0665 ج.م.\u200f", -1.5],
        ["en-DE", "JP¥1,235", 1235],
        ["en-DE", "€1,234.50", 1234.5],
        ["en-NL", "KWD 1.234", 1.234],
        ["de-AT", "€ 1.234,50", 1234.5],
        ["de-AT", "€ 1 234,50", 1234.5],
        ["fr-CH", "1'234.00 €", 1234],
        ["fr-CH", "12,50 CHF", 12.5],
        ["en-BE", "€1,50", 1.5],
        ["en-BE", "1.234,50 €", 1234.5],
        ["en-BE", "€1.234M", 1_234_000],
        ["pt-CV", "1234$50 \u200b", 1234.5],
        ["es-PE", "S/ 1,234.00", 1234],
        ["es-PA", "B/. 1,234.50", 1234.5],
        ["es-PA", "B/.5", 5],
        ["tr", "1.234,50 TL", 1234.5],
        ["tr", "TL 5", 5],
        ["tr", "5TL", 5],
        ["en-KE", "KSh 1,234", 1234],
        ["en-KE", "KSh1.2M", 1_200_000],
        ["ar-MA", "DH 5", 5],
        ["fr-MA", "5 DH", 5],
        ["bn-BD", "৳1,234.50", 1234.5],
        ["ar-EG", "1234 ج.م.", 1234],
        ["de", ",50 €", 0.5],
        ["fr-CH", ".50 CHF", 0.5],
        ["de", "US$ 500 K", 500_000],
        ["de", "500K", 500_000],
        ["kea", "1 234$50 \u200b", 1234.5],
        ["en-IN", "₹10 L", 1_000_000],
    ])("reads the %s form", (locale, text, value) => {
        expect(parseCurrency({ text, locale })).toBe(value);
    });

    it("never multiplies what Intl writes for a currency", () => {
        for (const locale of ["en", "de", "hu", "ar-EG", "ja"]) {
            for (const currency of Intl.supportedValuesOf("currency")) {
                const text = new Intl.NumberFormat(locale, {
                    style: "currency",
                    currency,
                    currencyDisplay: "narrowSymbol",
                }).format(1234);
                const value = parseCurrency({ text, locale });
                expect([text, value ?? 1234]).toEqual([text, 1234]);
            }
        }
    });

    it("never multiplies what Intl writes in any locale", () => {
        const wrong: string[] = [];
        for (const locale of listLocales()) {
            for (const currency of ["USD", "EUR", "BAM", "INR", "MMK"]) {
                for (const currencyDisplay of [
                    "symbol",
                    "narrowSymbol",
                ] as const) {
                    const text = new Intl.NumberFormat(locale, {
                        style: "currency",
                        currency,
                        currencyDisplay,
                    }).format(1234);
                    const value = parseCurrency({ text, locale });
                    if (value !== undefined && value !== 1234) {
                        wrong.push(`${locale} ${text} ${value}`);
                    }
                }
            }
        }
        expect(wrong).toEqual([]);
    }, 60_000);

    it("refuses an amount that may be 1000 times too small or large", () => {
        expect(
            parseCurrency({ text: "€1.234", locale: "en-BE" }),
        ).toBeUndefined();
        expect(
            parseCurrency({ text: "1.234", locale: "en-BE" }),
        ).toBeUndefined();
    });

    it.each([
        ["bn", "USD"],
        ["bn-BD", "BDT"],
        ["bn-IN", "INR"],
        ["km", "USD"],
        ["km-KH", "KHR"],
    ])(
        "reads the compact money Intl writes in %s for %s",
        (locale, currency) => {
            for (const amount of [1500, 2_500_000]) {
                for (const currencyDisplay of ["symbol", "code"] as const) {
                    const text = new Intl.NumberFormat(locale, {
                        style: "currency",
                        currency,
                        currencyDisplay,
                        notation: "compact",
                    }).format(amount);
                    const value = parseCurrency({ text, locale });
                    expect([text, value]).toEqual([text, amount]);
                }
            }
        },
    );

    it("reads what Intl writes for money in locales with a region", () => {
        const wrong: string[] = [];
        for (const locale of listRegionLocales()) {
            for (const [currency, amount] of [
                ["USD", 1234.5],
                ["EUR", 1234.5],
                ["CHF", 1234.5],
                ["JPY", 1235],
                ["KRW", 1235],
                ["KWD", 1.234],
                ["BHD", 1234.567],
                ["TND", -1.234],
            ] as const) {
                for (const currencyDisplay of ["symbol", "code"] as const) {
                    const text = new Intl.NumberFormat(locale, {
                        style: "currency",
                        currency,
                        currencyDisplay,
                    }).format(amount);
                    const value = parseCurrency({ text, locale });
                    if (value !== amount) {
                        wrong.push(`${locale} ${text} ${value}`);
                    }
                }
            }
        }
        expect(wrong).toEqual([]);
    }, 120_000);

    it.each([
        "",
        "$",
        "abc",
        "total: 5 dollars",
        "-$-5",
        "5 - 6",
        "$1.2.3",
        "1,50 €",
        "$5 mil",
        "$5mil",
        "5 mil €",
        "5 mil€",
        "US$ 2G",
        "$1.5mm",
        "about $5",
        "elfu 5",
        "..5",
        "$..5",
        "..5 USD",
        "5,000.00 CR",
        "$5.00 CR",
        "5CR$",
        "5 CR₹",
        "₹5 lakh/-",
        "500/",
        "($20",
        "$20)",
        "₹10 L",
        "$5 kr",
    ])("refuses %j", (text) => {
        expect(parseCurrency(text)).toBeUndefined();
    });

    it.each(["$5+", "5+", "$5 +", "5+ USD", "5 USD+", "$1.2M+", "($5+)"])(
        "refuses %j, which means that amount or more",
        (text) => {
            expect(parseCurrency(text)).toBeUndefined();
        },
    );

    it("gives undefined for a locale that is not a language tag", () => {
        for (const text of ["1.234 €", "500", "500 K"]) {
            expect(parseCurrency({ text, locale: "de_DE" })).toBeUndefined();
        }
    });

    it.each([
        ["de-CH", "CHF 5.-", 5],
        ["de-CH", "CHF 5.–", 5],
        ["de-CH", "CHF 5.—", 5],
        ["de-CH", "CHF 1'200.-", 1200],
        ["de-CH", "Fr. 12.-", 12],
        ["de-CH", "5.- CHF", 5],
        ["de-CH", "-CHF 5.-", -5],
        ["en-IN", "₹500.-", 500],
        ["de", "€ 5,-", 5],
        ["de", "5,- €", 5],
        ["de", "€ 5.-", 5],
        ["de", "€ 1.234,-", 1234],
        ["en", "$5.-", 5],
        ["en", "$5.00.-", 5],
        ["en", "Rs.500.-", 500],
        ["en", "$5. -", 5],
        ["en", "($5.-)", -5],
        ["en", "$5-.", -5],
    ])("reads the %s price %j", (locale, text, value) => {
        expect(parseCurrency({ text, locale })).toBe(value);
    });

    const noCentsForms = [
        ["de-CH", "CHF", "5.-", 5],
        ["de", "€", "5,-", 5],
        ["de-CH", "CHF", "5.--", 5],
        ["de", "€", "5,--", 5],
        ["de-CH", "CHF", "5.–", 5],
        ["de", "€", "5,—", 5],
        ["de-CH", "CHF", "10.––", 10],
        ["de-CH", "CHF", "1'250.-", 1250],
        ["de", "€", "1.250,-", 1250],
        ["de", "€", "1.000,--", 1000],
    ] as const;

    it.each(noCentsForms)(
        "reads the %s %s price %j with the currency on either side",
        (locale, mark, price, value) => {
            for (const text of [
                price,
                `${mark} ${price}`,
                `${mark}${price}`,
                `${price} ${mark}`,
            ]) {
                expect(parseCurrency({ text, locale })).toBe(value);
            }
            for (const text of [
                `-${price}`,
                `-${price} ${mark}`,
                `-${mark} ${price}`,
                `${mark} -${price}`,
                `(${mark} ${price})`,
                `(${price} ${mark})`,
            ]) {
                expect(parseCurrency({ text, locale })).toBe(-value);
            }
        },
    );

    it.each([
        ["en", "5.00-"],
        ["en", "$5.00-"],
        ["en", "5.00- USD"],
        ["de", "5,00- €"],
        ["de-CH", "CHF 5.00-"],
    ])("reads the trailing minus of the %s text %j", (locale, text) => {
        expect(parseCurrency({ text, locale })).toBe(-5);
    });

    it.each([
        ["en", "€ 1.234,-"],
        ["en", "€ 1.000,-"],
        ["de", "1,200.-"],
        ["de-CH", "CHF 5.- M"],
        ["en", "99¢"],
        ["en", "¢99"],
        ["en", "99 ¢"],
    ])("refuses the %s text %j", (locale, text) => {
        expect(parseCurrency({ text, locale })).toBeUndefined();
    });

    it("refuses a suffix that means another amount in money", () => {
        // `Intl` writes 1,000 euros as `1G€` there, and `1G` for a billion.
        expect(parseCurrency({ text: "1G€", locale: "kab" })).toBeUndefined();
        expect(parseCurrency({ text: "1K€", locale: "en" })).toBe(1000);
    });

    it("reads a symbol of any length that the locale writes", () => {
        for (const [locale, currency] of [
            ["ak", "IQD"],
            ["brx", "GTQ"],
        ] as const) {
            const text = new Intl.NumberFormat(locale, {
                style: "currency",
                currency,
            }).format(1234);
            expect(parseCurrency({ text, locale })).toBe(1234);
        }
    });

    it("reads a suffix that the locale only writes in money", () => {
        expect(parseCurrency({ text: "USD 1.2 MRD", locale: "es-PE" })).toBe(
            1.2e9,
        );
    });
});

/** Every language of two or three letters that the runtime formats. */
function listLocales(): string[] {
    const letters = [..."abcdefghijklmnopqrstuvwxyz"];
    const pairs = letters.flatMap((first) =>
        letters.map((second) => first + second),
    );
    const codes = pairs.flatMap((pair) => [
        pair,
        ...letters.map((third) => pair + third),
    ]);

    return Intl.NumberFormat.supportedLocalesOf(codes);
}

/** Widely used languages, each with every region that has a name. */
function listRegionLocales(): string[] {
    const letters = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];
    const names = new Intl.DisplayNames("en", {
        type: "region",
        fallback: "none",
    });
    const regions = letters
        .flatMap((first) => letters.map((second) => first + second))
        .filter((region) => !["AC", "XA", "XB", "ZZ"].includes(region))
        .filter((region) => names.of(region) !== undefined);

    return ["en", "de", "fr", "es", "pt"].flatMap((language) =>
        regions.map((region) => `${language}-${region}`),
    );
}

describe("parseCurrency on a suffix before the number", () => {
    // `sw-KE` writes ten million rand compact as `R M10`.
    it.each(["R M10", "K M1.5", "R M 10"])("refuses %j", (text) => {
        expect(parseCurrency({ text, locale: "sw-KE" })).toBeUndefined();
    });

    it("reads the marks that the same letters make when joined", () => {
        expect(parseCurrency("RM10")).toBe(10);
        expect(parseCurrency("KM 10")).toBe(10);
    });
});

describe("parseCurrency on a word the locale reads its own way", () => {
    it.each([
        ["1 MM euro", "kea", 1e9],
        ["1MM€", "kea", 1e9],
        ["1 MM €", "pt-PT", 1e9],
        ["1 MM USD", "pt-CV", 1e9],
        ["$1 MM", "en", 1e6],
        ["1 MM €", "de", 1e6],
    ])("reads %j in %s", (text, locale, value) => {
        expect(parseCurrency({ text, locale })).toBe(value);
    });

    it.each([
        ["১ কো", "bn"],
        ["1T$", "en"],
        ["1L£", "kab"],
        ["1G$", "kab"],
        ["१ करोड", "ne"],
    ])("refuses %j in %s, which has two readings", (text, locale) => {
        expect(parseCurrency({ text, locale })).toBeUndefined();
    });
});

describe("parseCurrency on a T that means a thousand", () => {
    it.each(["de", "de-AT", "de-CH", "nl", "nb", "no", "sv", "pl"])(
        "refuses it in %s",
        (locale) => {
            for (const text of [
                "5 TEUR",
                "5TEUR",
                "5 T€",
                "5T€",
                "5 T EUR",
                "€ 5 T",
                "5T$",
            ]) {
                expect(parseCurrency({ text, locale })).toBeUndefined();
            }
        },
    );

    it("reads it as the locale writes it elsewhere", () => {
        expect(parseCurrency("$5T")).toBe(5e12);
        expect(parseCurrency({ text: "5 t €", locale: "da" })).toBe(5000);
        expect(parseCurrency({ text: "5 Mio. €", locale: "de" })).toBe(5e6);
    });
});

describe("parseCurrency on the dash that ends an amount in yen", () => {
    it.each([
        ["en", "¥10,000-", 10_000],
        ["ja", "￥10,000-", 10_000],
        ["ja", "¥ 10,000 -", 10_000],
        ["ja", "¥10,000−", 10_000],
        ["ja", "¥10,000—", 10_000],
        ["en-DE", "JP¥10,000-", 10_000],
        ["fy", "¥ 10.000-", -10_000],
        ["ja", "-¥10,000-", -10_000],
        ["ja", "(¥10,000-)", -10_000],
        ["ja", "-¥10,000", -10_000],
        ["ja", "¥-10,000", -10_000],
        ["ja", "10,000-", -10_000],
        ["en", "$5-", -5],
    ])("reads the %s text %j", (locale, text, value) => {
        expect(parseCurrency({ text, locale })).toBe(value);
    });
});
