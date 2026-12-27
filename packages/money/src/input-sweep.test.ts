import { describe, expect, it } from "vitest";
import * as moneyPackage from "./index.js";

/**
 * The input sweep: every export is called with one ordinary argument, then
 * with each number, text, list and date in it replaced in turn by the awkward
 * values its type allows. A call may only return, or throw a `RangeError`
 * that names the function. Every argument is frozen, so a mutation fails too.
 *
 * A new export needs one entry in `ordinaryArguments`; the first test fails
 * until it has one.
 */

const price = { amount: 1999, currency: "USD" };
const loan = { principal: price, rate: 8, payments: 12, paymentsPerYear: 12 };
const taxes = [{ name: "GST", rate: 9 }];

/** One ordinary argument for each export, keyed by its name. */
const ordinaryArguments: Record<string, unknown> = {
    addMoney: { first: price, second: price },
    addTax: { net: price, rate: 18 },
    addTaxes: { net: price, taxes },
    allocateMoney: { money: price, ratios: [1, 2] },
    applyDiscount: {
        money: price,
        discount: { percent: 10, maximum: price },
    },
    applyDiscounts: { money: price, discounts: [{ amount: price }] },
    calculateCompoundInterest: {
        principal: price,
        rate: 6,
        years: 2,
        periodsPerYear: 12,
        deposit: price,
    },
    calculateInternalRateOfReturn: [
        {
            amount: { amount: -100, currency: "USD" },
            date: new Date("2025-01-01"),
        },
        { amount: price, date: new Date("2026-01-01") },
    ],
    calculateLoanPayment: loan,
    calculateTieredAmount: {
        quantity: 15,
        currency: "USD",
        tierMode: "graduated",
        tiers: [{ upTo: 10, unitPrice: 2, flatFee: 1 }, { unitPrice: "0.5" }],
    },
    compareMoney: { first: price, second: price },
    convertMoney: { money: price, to: "EUR", rate: 0.9 },
    createAmortizationSchedule: loan,
    createMoney: price,
    divideMoney: { money: price, divisor: 3 },
    extractTax: { gross: price, rate: 18 },
    extractTaxes: { gross: price, taxes },
    formatMoney: { money: price, locale: "en", hidesZeroDecimals: true },
    formatMoneyCompact: {
        money: price,
        locale: "en",
        hidesZeroDecimals: true,
    },
    formatMoneyRange: {
        from: price,
        to: price,
        locale: "en",
        hidesZeroDecimals: true,
    },
    fromMajorUnits: { value: "12.34", currency: "USD" },
    getCurrencyExponent: "USD",
    isMoney: price,
    multiplyMoney: { money: price, factor: 1.5 },
    parseMoney: { text: "$12.34", currency: "USD", locale: "en" },
    roundToCashIncrement: { money: price, increment: "0.05" },
    splitMoneyEvenly: { money: price, count: 3 },
    subtractMoney: { first: price, second: price },
    sumLineItems: {
        lines: [
            { unitPrice: price, quantity: 2, taxRate: 18 },
            {
                unitPrice: price,
                quantity: 1,
                taxes,
                discount: { amount: price },
            },
        ],
        currency: "USD",
        discounts: [{ percent: 10, maximum: price }],
    },
    sumMoney: { values: [price, price], currency: "USD" },
    sumMoneyByCurrency: [price, price],
    toMajorUnits: price,
};

const awkwardTexts = [
    "",
    " ",
    "\u0000",
    "\uD800",
    "__proto__",
    "en_US",
    "x".repeat(10_000),
    "9".repeat(10_000),
];
const awkwardNumbers = [
    0,
    -1,
    1.5,
    1e-300,
    1e300,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    Number.MAX_SAFE_INTEGER,
];

/** Names whose value is one of a few fixed texts, which the types enforce. */
const fixedTexts = new Set(["tierMode"]);

/** Copies of `value`, each with one part replaced by an awkward one. */
function listVariants(value: unknown): unknown[] {
    if (typeof value === "number") return awkwardNumbers;
    if (typeof value === "string") return awkwardTexts;
    if (value instanceof Date) return [new Date(Number.NaN), new Date(8.64e15)];
    if (Array.isArray(value)) {
        return [
            [],
            ...value.flatMap((item: unknown, index) =>
                listVariants(item).map((variant) =>
                    value.map((other: unknown, at) =>
                        at === index ? variant : other,
                    ),
                ),
            ),
        ];
    }

    return Object.entries(value as object).flatMap(([key, part]) =>
        fixedTexts.has(key)
            ? []
            : listVariants(part).map((variant) => ({
                  ...(value as object),
                  [key]: variant,
              })),
    );
}

/** Copies of `value`, each with one money amount that is not whole. */
function listWrongMoney(value: unknown): unknown[] {
    if (typeof value !== "object" || value === null) return [];
    if (moneyPackage.isMoney(value)) return [{ ...value, amount: 1.5 }];
    if (Array.isArray(value)) {
        return value.flatMap((item: unknown, index) =>
            listWrongMoney(item).map((variant) =>
                value.map((other: unknown, at) =>
                    at === index ? variant : other,
                ),
            ),
        );
    }

    return Object.entries(value).flatMap(([key, part]) =>
        listWrongMoney(part).map((variant) => ({ ...value, [key]: variant })),
    );
}

/** Freezes an argument and everything in it. */
function freeze(value: unknown): unknown {
    if (typeof value === "object" && value !== null) {
        Object.values(value).forEach(freeze);
        Object.freeze(value);
    }

    return value;
}

/** Every export by its name, as a function of any argument. */
const functions = moneyPackage as unknown as Record<
    string,
    (argument: unknown) => unknown
>;

const functionNames = Object.entries(moneyPackage)
    .filter(([, value]) => typeof value === "function")
    .map(([name]) => name)
    .sort();

describe("input sweep", () => {
    it("has an ordinary argument for every export", () => {
        expect(Object.keys(ordinaryArguments).sort()).toEqual(functionNames);
    });

    it.each(functionNames)("%s returns or says what is wrong", (name) => {
        const call = functions[name]!;
        const ordinary = ordinaryArguments[name];

        call(freeze(structuredClone(ordinary)));
        for (const argument of listVariants(ordinary)) {
            try {
                call(freeze(structuredClone(argument)));
            } catch (error) {
                expect(error).toBeInstanceOf(RangeError);
                expect((error as Error).message).toMatch(
                    new RegExp(`^${name}: `),
                );
            }
        }
    });

    it("refuses an amount that is not whole in every money argument", () => {
        for (const name of functionNames) {
            if (name === "isMoney") continue;
            for (const argument of listWrongMoney(ordinaryArguments[name])) {
                expect(() => functions[name]!(argument), name).toThrow(
                    new RegExp(`^${name}: .*1\\.5$`),
                );
            }
        }
    });
});
