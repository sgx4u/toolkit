import { createSeededRandom } from "@sgx4u/number";
import { describe, expect, it } from "vitest";
import { extractTaxes } from "../extract-taxes/extract-taxes.js";
import { sumLineItems } from "./sum-line-items.js";

const usd = (amount: number) => ({ amount, currency: "USD" });

/** The amounts of one line of a result. */
const row = (
    subtotal: number,
    discount: number,
    net: number,
    tax: number,
    total: number,
) => ({
    subtotal: usd(subtotal),
    discount: usd(discount),
    net: usd(net),
    tax: usd(tax),
    total: usd(total),
});

const columns = ["subtotal", "discount", "net", "tax", "total"] as const;

/** Checks that every column of the lines adds up to the result. */
function expectColumns(result: ReturnType<typeof sumLineItems>): void {
    for (const column of columns) {
        const sum = result.lines.reduce(
            (total, line) => total + line[column].amount,
            0,
        );
        expect(sum).toBe(result[column].amount);
    }
    for (const { net, tax, total } of result.lines) {
        expect(net.amount + tax.amount).toBe(total.amount);
    }
}

/** A repeatable random number below `limit`. */
function createRandom(): (limit: number) => number {
    const next = createSeededRandom(7);

    return (limit) => Math.floor(next() * limit);
}

describe("sumLineItems", () => {
    it("counts an empty list of taxes beside a rate as left out", () => {
        const line = {
            unitPrice: { amount: 1000, currency: "USD" },
            quantity: 1,
            taxRate: 18,
        };
        expect(sumLineItems({ lines: [{ ...line, taxes: [] }] })).toEqual(
            sumLineItems({ lines: [line] }),
        );
    });

    it("adds tax once for each rate", () => {
        expect(
            sumLineItems({
                lines: [
                    { unitPrice: usd(33), quantity: 1, taxRate: 10 },
                    { unitPrice: usd(33), quantity: 1, taxRate: 10 },
                    { unitPrice: usd(500), quantity: 1.5 },
                ],
            }),
        ).toEqual({
            subtotal: usd(816),
            discount: usd(0),
            orderDiscounts: [],
            net: usd(816),
            tax: usd(7),
            total: usd(823),
            lines: [
                row(33, 0, 33, 4, 37),
                row(33, 0, 33, 3, 36),
                row(750, 0, 750, 0, 750),
            ],
            taxes: [
                { rate: 10, net: usd(66), tax: usd(7) },
                { rate: 0, net: usd(750), tax: usd(0) },
            ],
            namedTaxes: [],
        });
    });

    it("takes discounts off before tax", () => {
        expect(
            sumLineItems({
                lines: [
                    {
                        unitPrice: usd(1000),
                        quantity: 2,
                        taxRate: 19,
                        discount: { percent: 10 },
                    },
                ],
            }),
        ).toEqual({
            subtotal: usd(2000),
            discount: usd(200),
            orderDiscounts: [],
            lines: [row(2000, 200, 1800, 342, 2142)],
            net: usd(1800),
            tax: usd(342),
            total: usd(2142),
            taxes: [{ rate: 19, net: usd(1800), tax: usd(342) }],
            namedTaxes: [],
        });
    });

    it("takes the tax out of prices that include it", () => {
        expect(
            sumLineItems({
                lines: [{ unitPrice: usd(11800), quantity: 1, taxRate: 18 }],
                isTaxIncluded: true,
            }),
        ).toEqual({
            subtotal: usd(11800),
            discount: usd(0),
            orderDiscounts: [],
            lines: [row(11800, 0, 10000, 1800, 11800)],
            net: usd(10000),
            tax: usd(1800),
            total: usd(11800),
            taxes: [{ rate: 18, net: usd(10000), tax: usd(1800) }],
            namedTaxes: [],
        });
    });

    it("gives zeros for no lines with a currency", () => {
        expect(sumLineItems({ lines: [], currency: "USD" }).total).toEqual(
            usd(0),
        );
    });

    it("refuses", () => {
        for (const wrong of [{}, { currency: "usd" }]) {
            expect(() => sumLineItems({ lines: [], ...wrong })).toThrow(
                "sumLineItems: currency must be",
            );
        }
        expect(() =>
            sumLineItems({ lines: [{ unitPrice: usd(1), quantity: -1 }] }),
        ).toThrow("sumLineItems: quantity must be");
        expect(() =>
            sumLineItems({
                lines: [
                    { unitPrice: usd(1), quantity: 1 },
                    { unitPrice: { amount: 1, currency: "EUR" }, quantity: 1 },
                ],
            }),
        ).toThrow("sumLineItems: unitPrice.currency must be USD");
        expect(() =>
            sumLineItems({
                lines: [{ unitPrice: usd(1), quantity: 1, taxRate: -1 }],
            }),
        ).toThrow("sumLineItems: taxRate must be");
        expect(() =>
            sumLineItems({
                lines: [
                    {
                        unitPrice: usd(-1),
                        quantity: 1,
                        discount: { percent: 1 },
                    },
                ],
            }),
        ).toThrow("price to discount");
    });

    it("adds up for random lines", () => {
        const random = createRandom();
        for (let round = 0; round < 500; round += 1) {
            const lines = Array.from({ length: 1 + random(6) }, () => ({
                unitPrice: usd(random(100_000)),
                quantity: random(40) / 4,
                taxRate: random(4) * 7,
                discount: { percent: random(101) },
            }));
            const discounts = [
                { percent: random(101) },
                { amount: usd(random(5000)) },
            ];
            for (const isTaxIncluded of [false, true]) {
                const result = sumLineItems({
                    lines,
                    isTaxIncluded,
                    discounts,
                });
                let net = 0;
                let tax = 0;
                for (const rate of result.taxes) {
                    net += rate.net.amount;
                    tax += rate.tax.amount;
                }

                expectColumns(result);
                expect([net, tax]).toEqual([
                    result.net.amount,
                    result.tax.amount,
                ]);
                expect(result.net.amount + result.tax.amount).toBe(
                    result.total.amount,
                );
                expect(result.subtotal.amount - result.discount.amount).toBe(
                    isTaxIncluded ? result.total.amount : result.net.amount,
                );
            }
        }
    });

    it("spreads an order discount over the tax rates", () => {
        expect(
            sumLineItems({
                lines: [
                    { unitPrice: usd(3000), quantity: 1, taxRate: 20 },
                    { unitPrice: usd(1000), quantity: 1, taxRate: 5 },
                ],
                discounts: [{ percent: 10 }, { amount: usd(600) }],
            }),
        ).toEqual({
            subtotal: usd(4000),
            discount: usd(1000),
            orderDiscounts: [usd(400), usd(600)],
            lines: [
                row(3000, 750, 2250, 450, 2700),
                row(1000, 250, 750, 38, 788),
            ],
            net: usd(3000),
            tax: usd(488),
            total: usd(3488),
            taxes: [
                { rate: 20, net: usd(2250), tax: usd(450) },
                { rate: 5, net: usd(750), tax: usd(38) },
            ],
            namedTaxes: [],
        });
    });

    it("never takes more than the order", () => {
        const result = sumLineItems({
            lines: [{ unitPrice: usd(500), quantity: 1, taxRate: 20 }],
            discounts: [{ amount: usd(900) }, { percent: 10 }],
        });
        expect(result.total).toEqual(usd(0));
        expect(result.orderDiscounts).toEqual([usd(500), usd(0)]);
    });

    it("refuses an order discount on a rate with a negative sum", () => {
        expect(() =>
            sumLineItems({
                lines: [
                    { unitPrice: usd(500), quantity: 1, taxRate: 20 },
                    { unitPrice: usd(-100), quantity: 1 },
                ],
                discounts: [{ percent: 10 }],
            }),
        ).toThrow("sumLineItems: discounts must be on lines");
    });
});

const gst = { name: "GST", rate: 5 };
const pst = { name: "PST", rate: 7 };

/** A line of one unit with named taxes. */
const taxed = (amount: number, taxes: { name: string; rate: number }[]) => ({
    unitPrice: usd(amount),
    quantity: 1,
    taxes,
});

describe("sumLineItems with named taxes", () => {
    it("works each tax out once on all the lines that carry it", () => {
        expect(
            sumLineItems({
                lines: [taxed(1010, [gst]), taxed(1010, [gst, pst])],
            }),
        ).toEqual({
            subtotal: usd(2020),
            discount: usd(0),
            orderDiscounts: [],
            lines: [
                row(1010, 0, 1010, 51, 1061),
                row(1010, 0, 1010, 121, 1131),
            ],
            net: usd(2020),
            tax: usd(172),
            total: usd(2192),
            taxes: [],
            namedTaxes: [
                { ...gst, net: usd(2020), tax: usd(101) },
                { ...pst, net: usd(1010), tax: usd(71) },
            ],
        });
    });

    it("keeps lines with a rate and lines without tax apart", () => {
        const result = sumLineItems({
            lines: [
                { unitPrice: usd(1000), quantity: 1, taxRate: 5 },
                taxed(1000, [gst]),
                taxed(500, []),
            ],
        });
        expect(result.taxes).toEqual([
            { rate: 5, net: usd(1000), tax: usd(50) },
            { rate: 0, net: usd(500), tax: usd(0) },
        ]);
        expect(result.namedTaxes).toEqual([
            { ...gst, net: usd(1000), tax: usd(50) },
        ]);
        expect([result.net, result.tax]).toEqual([usd(2500), usd(100)]);
    });

    it("gives one entry for each name and rate", () => {
        const { namedTaxes } = sumLineItems({
            lines: [
                taxed(100, [gst]),
                taxed(100, [{ name: "GST", rate: 12 }]),
                taxed(100, [{ name: "VAT", rate: 5 }]),
            ],
        });
        expect(namedTaxes.map((item) => [item.name, item.tax.amount])).toEqual([
            ["GST", 5],
            ["GST", 12],
            ["VAT", 5],
        ]);
    });

    it("adds compound taxes of different lists exactly", () => {
        const compound = { name: "QST", rate: 10, isCompound: true };
        const { namedTaxes } = sumLineItems({
            lines: [
                taxed(1005, [gst, compound]),
                taxed(1005, [compound]),
                taxed(1005, [pst, compound]),
            ],
        });
        // 105.525 + 100.5 + 107.535, rounded once.
        expect(namedTaxes[1]).toEqual({
            name: "QST",
            rate: 10,
            net: usd(3015),
            tax: usd(314),
        });
    });

    it("takes the taxes out of each list of included prices", () => {
        const result = sumLineItems({
            lines: [taxed(1050, [gst]), taxed(1120, [gst, pst])],
            isTaxIncluded: true,
        });
        expect(result).toMatchObject({
            net: usd(2000),
            tax: usd(170),
            total: usd(2170),
            namedTaxes: [
                { ...gst, net: usd(2000), tax: usd(100) },
                { ...pst, net: usd(1000), tax: usd(70) },
            ],
        });
    });

    it("matches extractTaxes for one list, on tiny amounts too", () => {
        const taxes = ["A", "B", "C"].map((name) => ({ name, rate: 100 }));
        for (const amount of [0, 1, 2, 3, 100, -2, -1234]) {
            const one = extractTaxes({ gross: usd(amount), taxes });
            const all = sumLineItems({
                lines: [taxed(amount, taxes)],
                isTaxIncluded: true,
            });
            expect(all.namedTaxes.map((item) => item.tax)).toEqual(
                one.taxes.map((item) => item.amount),
            );
            expect([all.net, all.total]).toEqual([one.net, one.gross]);
            expect(all.namedTaxes.map((item) => item.net)).toEqual(
                taxes.map(() => one.net),
            );
        }
    });

    it("keeps the sign of a returned line", () => {
        const result = sumLineItems({
            lines: [taxed(1000, [gst]), taxed(-1000, [pst])],
            isTaxIncluded: true,
        });
        expect(result.namedTaxes.map((item) => item.tax.amount)).toEqual([
            48, -65,
        ]);
        expect(result.total).toEqual(usd(0));
    });

    it("spreads an order discount over the lists of taxes", () => {
        const result = sumLineItems({
            lines: [taxed(3000, [gst, pst]), taxed(1000, [gst])],
            discounts: [{ percent: 10 }],
        });
        expect(result.namedTaxes).toEqual([
            { ...gst, net: usd(3600), tax: usd(180) },
            { ...pst, net: usd(2700), tax: usd(189) },
        ]);
        expect(result.total).toEqual(usd(3969));
    });

    it("reads one list written in two orders as one", () => {
        const lines = [taxed(5, [gst, pst]), taxed(5, [pst, gst])];
        const result = sumLineItems({
            lines,
            discounts: [{ amount: usd(1) }],
        });
        expect(result.namedTaxes.map((item) => item.net.amount)).toEqual([
            9, 9,
        ]);
        expect(result.namedTaxes.map((item) => item.name)).toEqual([
            "GST",
            "PST",
        ]);
    });

    it("tells apart two orders of a list with a compound tax", () => {
        const compound = { name: "cess", rate: 10, isCompound: true };
        const levy = { name: "levy", rate: 50 };
        const result = sumLineItems({
            lines: [
                taxed(1000, [levy, compound]),
                taxed(1000, [compound, levy]),
            ],
        });
        expect(result.lines.map(({ tax }) => tax.amount)).toEqual([650, 600]);
    });

    it("adds taxes that come to more than the price", () => {
        const { namedTaxes } = sumLineItems({
            lines: [taxed(100, [{ name: "A", rate: 150 }])],
        });
        expect(namedTaxes[0]?.tax).toEqual(usd(150));
    });

    it("discounts a return whose taxes are listed in another order", () => {
        const result = sumLineItems({
            lines: [taxed(1000, [gst, pst]), taxed(-400, [pst, gst])],
            discounts: [{ percent: 10 }],
        });
        expect(result.discount).toEqual(usd(60));
    });

    it("refuses", () => {
        expect(() =>
            sumLineItems({
                lines: [{ ...taxed(1, [gst]), taxRate: 5 }],
            }),
        ).toThrow("sumLineItems: taxes must be left out");
        expect(() => sumLineItems({ lines: [taxed(1, [gst, gst])] })).toThrow(
            "sumLineItems: taxes must list each name and rate once",
        );
        expect(() =>
            sumLineItems({
                lines: [taxed(1, [{ name: "GST", rate: -1 }])],
            }),
        ).toThrow("sumLineItems: rate must be");
        const many = Array.from({ length: 101 }, (_, index) => ({
            name: String(index),
            rate: 1,
        }));
        expect(() => sumLineItems({ lines: [taxed(1, many)] })).toThrow(
            "sumLineItems: taxes must be a list of at most 100",
        );
    });

    it("stays fast with thousands of different lists", () => {
        const lines = Array.from({ length: 5000 }, (_, index) =>
            taxed(1000, [{ name: "A", rate: index / 1000 }, gst]),
        );
        const result = sumLineItems({ lines, isTaxIncluded: true });
        expect(result.total).toEqual(usd(5_000_000));
        expect(result.namedTaxes).toHaveLength(5001);
    });

    it("adds up for random lines", () => {
        const random = createRandom();
        const all = [gst, pst, { name: "QST", rate: 9.975, isCompound: true }];
        for (let round = 0; round < 200; round += 1) {
            const lines = Array.from({ length: 1 + random(6) }, () =>
                taxed(random(100_000), all.slice(random(3))),
            );
            for (const isTaxIncluded of [false, true]) {
                const result = sumLineItems({
                    lines,
                    isTaxIncluded,
                    discounts: [{ percent: random(101) }],
                });
                const tax = result.namedTaxes.reduce(
                    (sum, item) => sum + item.tax.amount,
                    0,
                );
                expectColumns(result);
                expect(tax).toBe(result.tax.amount);
                expect(result.net.amount + tax).toBe(result.total.amount);
            }
        }
    });
});

describe("sumLineItems per line", () => {
    const line = (amount: number, taxRate?: number) => ({
        unitPrice: usd(amount),
        quantity: 1,
        ...(taxRate === undefined ? {} : { taxRate }),
    });
    const read = (
        result: ReturnType<typeof sumLineItems>,
        column: (typeof columns)[number],
    ) => result.lines.map((item) => item[column].amount);

    it("gives the units left over to the earliest of equal lines", () => {
        const result = sumLineItems({
            lines: [line(100, 0), line(100, 0), line(100, 0)],
            discounts: [{ amount: usd(100) }],
        });
        expect(read(result, "discount")).toEqual([34, 33, 33]);
        expectColumns(result);
    });

    it("gives a full return the amounts of the sale, negated", () => {
        for (const isTaxIncluded of [false, true]) {
            const total = (sign: 1 | -1) =>
                sumLineItems({
                    lines: [33, 33, 33, 47].map((amount) =>
                        line(amount * sign, 10),
                    ),
                    isTaxIncluded,
                });
            expect(read(total(-1), "tax")).toEqual(
                read(total(1), "tax").map((amount) => -amount),
            );
        }
        expect(
            read(
                sumLineItems({
                    lines: [line(-33, 10), line(-33, 10), line(-33, 10)],
                }),
                "tax",
            ),
        ).toEqual([-4, -3, -3]);
    });

    it("spreads two taxes of equal lines evenly", () => {
        const taxes = [
            { name: "A", rate: 5 },
            { name: "B", rate: 5 },
        ];
        const result = sumLineItems({
            lines: [taxed(10, taxes), taxed(10, taxes)],
        });
        expect(read(result, "tax")).toEqual([1, 1]);
    });

    it("lets a returned line give back its part of a discount", () => {
        const result = sumLineItems({
            lines: [line(1000, 10), line(-400, 10)],
            discounts: [{ percent: 10 }],
        });
        expect(read(result, "discount")).toEqual([100, -40]);
        expect(read(result, "total")).toEqual([990, -396]);
        expectColumns(result);
    });

    it("keeps the tax of lines that total zero", () => {
        const result = sumLineItems({
            lines: [line(1000, 10), line(-1000, 10), line(0, 10)],
            discounts: [{ percent: 10 }],
        });
        expect(read(result, "tax")).toEqual([100, -100, 0]);
        expect(read(result, "discount")).toEqual([0, 0, 0]);
        expectColumns(result);
    });

    it("gives a line without quantity or tax nothing", () => {
        const result = sumLineItems({
            lines: [{ ...line(999, 18), quantity: 0 }, line(5), line(105, 18)],
            isTaxIncluded: true,
            discounts: [{ amount: usd(10) }],
        });
        expect(result.lines[0]).toEqual(row(0, 0, 0, 0, 0));
        expect(result.lines[1]!.tax).toEqual(usd(0));
        expectColumns(result);
    });

    it("limits a percentage of the order, not of each line", () => {
        const result = sumLineItems({
            lines: [line(3000), line(1000)],
            discounts: [{ percent: 20, maximum: usd(500) }],
        });
        expect(read(result, "discount")).toEqual([375, 125]);
    });

    it("limits the discount of a line", () => {
        const result = sumLineItems({
            lines: [
                { ...line(3000), discount: { percent: 50, maximum: usd(100) } },
            ],
        });
        expect(read(result, "discount")).toEqual([100]);
    });

    it("shares an included tax that is held to the price", () => {
        const taxes = [..."ABCDEFGHI"].map((name) => ({ name, rate: 100 }));
        const result = sumLineItems({
            lines: [taxed(10, taxes), taxed(15, taxes)],
            isTaxIncluded: true,
        });
        // Each is 2.5, rounded to 3, so only 1 of the 25 is left for the last.
        expect(result.namedTaxes.map(({ tax }) => tax.amount)).toEqual([
            3, 3, 3, 3, 3, 3, 3, 3, 1,
        ]);
        // So few minor units leave the second line's tax above its price.
        expect(read(result, "tax")).toEqual([9, 16]);
        expect(read(result, "net")).toEqual([1, -1]);
        expectColumns(result);
    });

    it("gives a line of 0 no part of a tax that is held to the price", () => {
        const taxes = [..."ABCDEF"].map((name) => ({ name, rate: 200 }));
        const result = sumLineItems({
            lines: [taxed(0, taxes), taxed(-10, taxes)],
            isTaxIncluded: true,
        });
        expect(read(result, "tax")).toEqual([0, -10]);
        expectColumns(result);

        // The last tax is held back after the others were rounded up.
        const uneven = [1, 5, 900, 900].map((rate, index) => ({
            name: String(index),
            rate,
        }));
        const rounded = sumLineItems({
            lines: [taxed(0, uneven), taxed(15, uneven)],
            isTaxIncluded: true,
            mode: "ceil",
        });
        expect(read(rounded, "tax")).toEqual([0, 15]);
        expectColumns(rounded);
    });

    it("adds up with returns and included taxes", () => {
        const random = createRandom();
        const all = [gst, pst, { name: "QST", rate: 9.975, isCompound: true }];
        for (let round = 0; round < 500; round += 1) {
            const lines = Array.from({ length: 1 + random(6) }, () =>
                random(2) === 0
                    ? line(random(2000) - 200, random(3) * 9)
                    : taxed(random(2000) - 200, all.slice(random(3))),
            );
            const isTaxIncluded = random(2) === 0;
            const result = sumLineItems({ lines, isTaxIncluded });
            expectColumns(result);
        }
    });
});
