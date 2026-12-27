import { describe, expect, it } from "vitest";
import { extractNumbers } from "./extract-numbers.js";

describe("extractNumbers", () => {
    it("reads signed, grouped, decimal and exponent numbers", () => {
        expect(extractNumbers("paid 1,234.5 and -2e3")).toEqual([
            1234.5, -2000,
        ]);
        expect(extractNumbers("+3.5")).toEqual([3.5]);
        expect(extractNumbers("none")).toEqual([]);
        expect(extractNumbers("")).toEqual([]);
    });

    it("does not read digits inside words", () => {
        expect(extractNumbers("abc123")).toEqual([]);
        expect(extractNumbers("v1.2.3 covid-19")).toEqual([19]);
        expect(extractNumbers("x 12 y")).toEqual([12]);
    });

    it("reads a number before a unit", () => {
        expect(extractNumbers("5kg, 10px and 25°C")).toEqual([5, 10, 25]);
    });

    it("reads both ways to group thousands", () => {
        expect(extractNumbers("₹5,00,000 or $1,234,567.8")).toEqual([
            500000, 1234567.8,
        ]);
        expect(extractNumbers("1,2345 and 1.234,56")).toEqual([
            1, 2345, 1.234, 56,
        ]);
    });

    it("reads a fraction, a minus sign and skips an infinite value", () => {
        expect(extractNumbers(".5 or −3 or 1e999")).toEqual([0.5, -3]);
    });

    it.each([
        ["Rs.500", [500]],
        ["Rs.1,500", [1500]],
        ["Rs.2,50,000", [250000]],
        ["रु.500", [500]],
        ["approx.5 km", [5]],
        ["No.12-14", [12, 14]],
        ["Ver.2.0", [2]],
        ["x=.5 or $.50", [0.5, 0.5]],
    ])(
        "does not take a dot after a letter as decimal in %j",
        (text, values) => {
            expect(extractNumbers(text)).toEqual(values);
        },
    );

    it("defines dotted values, dates and hyphens", () => {
        expect(extractNumbers("1.2.3")).toEqual([1.2, 3]);
        expect(extractNumbers("2026-12-21")).toEqual([2026, 12, 21]);
        expect(extractNumbers("5-3")).toEqual([5, 3]);
        expect(extractNumbers("value -5")).toEqual([-5]);
        expect(extractNumbers("1,23")).toEqual([1, 23]);
    });

    it("reads scale words, and short suffixes of money only", () => {
        expect(extractNumbers("$1.5M, ₹2 Cr, $-3k and € 4B")).toEqual([
            1_500_000, 20_000_000, -3000, 4e9,
        ]);
        expect(extractNumbers("1.2 million, ₹5 lakh, 2 lakh crore")).toEqual([
            1_200_000, 500_000, 2e12,
        ]);
        expect(extractNumbers("5M, 500B, 4K, 3 Billion")).toEqual([
            5, 500, 4, 3e9,
        ]);
        expect(extractNumbers("$5 min, $5Mb, $2 m, 5 millionth")).toEqual([
            5, 5, 2, 5,
        ]);
        expect(extractNumbers(`${"9".repeat(308)} million`)).toEqual([]);
    });

    it("reads the other short suffixes of money", () => {
        expect(extractNumbers("$3bn, $2 mn, €1Tn and $1.5MM")).toEqual([
            3e9, 2_000_000, 1e12, 1_500_000,
        ]);
        expect(extractNumbers("3bn, 2mn, 5MM and $2mm")).toEqual([3, 2, 5, 2]);
    });

    it("reads a suffix after a space, and a minus before a currency sign", () => {
        expect(extractNumbers("$5 M, $5 MM, $5 B, $5 T and $5 K")).toEqual([
            5e6, 5e6, 5e9, 5e12, 5000,
        ]);
        expect(extractNumbers("$5 k")).toEqual([5000]);
        expect(extractNumbers("$5m, £2.5m, -$5b, 5m and 5b")).toEqual([
            5e6, 2.5e6, -5e9, 5, 5,
        ]);
        expect(extractNumbers("$5 m, $5 b, $5 mn and $5 bn")).toEqual([
            5, 5, 5e6, 5e9,
        ]);
        expect(extractNumbers("$5min, $5mb, $5m2 and $5mm")).toEqual([
            5, 5, 5, 5,
        ]);
        expect(extractNumbers("-$5.00, −€ 3, -US$2 and $-4")).toEqual([
            -5, -3, -2, -4,
        ]);
        expect(extractNumbers("$5-$10 and +$3")).toEqual([5, 10, 3]);
    });

    it.each([
        ["$20 T-shirt", [20]],
        ["₹499 T-shirt", [499]],
        ["$15 T-bone", [15]],
        ["$100 K-pop ticket", [100]],
        ["$100 k-pop ticket", [100]],
        ["$5 kg", [5]],
        ["$5 B-52", [5, 52]],
        ["$2 M&Ms", [2]],
        ["$10 M.2 SSD", [10, 2]],
        ["$2 T's", [2]],
        ["$2 T’s", [2]],
        ["$20 T\u2010shirt", [20]],
        ["$20 T\u2011shirt", [20]],
        ["$2 M\u2011size", [2]],
    ])("does not take the first letter of a word in %j", (text, values) => {
        expect(extractNumbers(text)).toEqual(values);
    });

    it.each([
        ["$5 M", [5e6]],
        ["$5 M loan", [5e6]],
        ["$5 B or more", [5e9]],
        ["$5M-plus", [5e6]],
        ["$1M-$2M", [1e6, 2e6]],
        ["$5 M\u201310 M", [5e6, 10]],
        ["$100B.", [1e11]],
        ["$100 B.", [1e11]],
    ])("keeps the suffix of %j", (text, values) => {
        expect(extractNumbers(text)).toEqual(values);
    });

    it.each([
        ["a $5-million fund", [5e6]],
        ["a $1.5-billion deal", [1.5e9]],
        ["a 2-lakh loan", [200_000]],
        ["a 5\u2011million-year gap", [5e6]],
        ["a 5\u2010thousand crowd", [5000]],
        ["₹2-lakh-crore", [2e12]],
        ["5-10 million", [5, 1e7]],
        ["5--million", [5]],
        ["5 -million", [5]],
        ["5-millionth", [5]],
        ["$5-M", [5]],
    ])("reads the hyphen before a scale word in %j", (text, values) => {
        expect(extractNumbers(text)).toEqual(values);
    });

    it("finishes a long input quickly", () => {
        const text = `${"n ".repeat(20_000)}12`;
        const started = Date.now();
        expect(extractNumbers(text)).toEqual([12]);
        expect(Date.now() - started).toBeLessThan(3000);
    });
});

describe("extractNumbers on a comma list", () => {
    it("takes linear time", () => {
        const text = "11,".repeat(70_000);
        const started = performance.now();
        expect(extractNumbers(text)).toHaveLength(70_000);
        expect(performance.now() - started).toBeLessThan(1500);
    });

    it.each([
        ["save 10%-20% today", [10, 20]],
        ["10€-20€", [10, 20]],
        ["10 €-20 €", [10, 20]],
        ["$10-$20", [10, 20]],
        ["$-5 and -5%", [-5, -5]],
        ["10% -20%", [10, -20]],
        ["20°-30°C", [20, 30]],
        ["20℃-30℃", [20, 30]],
        ["68℉-72℉", [68, 72]],
        ["20° -30°", [20, -30]],
        ["5€-€10", [5, 10]],
        ["5 €-US$ 10", [5, 10]],
        ["10%-$5", [10, 5]],
        ["20°-$5", [20, 5]],
    ])("reads the hyphens of %s", (text, numbers) => {
        expect(extractNumbers(text)).toEqual(numbers);
    });
});
