import { describe, expect, it } from "vitest";
import { calculateGst } from "./calculate-gst.js";
import type { CalculateGstArgumentsType } from "./calculate-gst.type.js";

const sale: CalculateGstArgumentsType = {
    amount: 1000,
    rate: 18,
    supplierStateCode: "27",
    placeOfSupplyStateCode: "27",
};
const none = {
    centralTax: 0,
    stateTax: 0,
    unionTerritoryTax: 0,
    integratedTax: 0,
};

describe("calculateGst", () => {
    it("splits a supply inside a state", () => {
        expect(calculateGst(sale)).toEqual({
            ...none,
            taxableAmount: 1000,
            centralTax: 90,
            stateTax: 90,
            total: 1180,
        });
    });

    it("charges integrated tax between states", () => {
        expect(calculateGst({ ...sale, placeOfSupplyStateCode: "29" })).toEqual(
            {
                ...none,
                taxableAmount: 1000,
                integratedTax: 180,
                total: 1180,
            },
        );
    });

    it.each(["04", "26", "31", "35", "38", "97"])(
        "charges union territory tax inside %s",
        (code) => {
            expect(
                calculateGst({
                    ...sale,
                    supplierStateCode: code,
                    placeOfSupplyStateCode: code,
                }),
            ).toMatchObject({ unionTerritoryTax: 90, stateTax: 0 });
        },
    );

    it.each(["01", "07", "34"])(
        "charges state tax inside %s, which has a legislature",
        (code) => {
            expect(
                calculateGst({
                    ...sale,
                    supplierStateCode: code,
                    placeOfSupplyStateCode: code,
                }),
            ).toMatchObject({ stateTax: 90, unionTerritoryTax: 0 });
        },
    );

    it("treats 25 and 26 as one territory", () => {
        expect(
            calculateGst({
                ...sale,
                supplierStateCode: "25",
                placeOfSupplyStateCode: "26",
            }),
        ).toMatchObject({ unionTerritoryTax: 90, integratedTax: 0 });
    });

    it("charges integrated tax when told to", () => {
        expect(calculateGst({ ...sale, isInterState: true })).toMatchObject({
            integratedTax: 180,
            centralTax: 0,
        });
        expect(
            calculateGst({
                ...sale,
                placeOfSupplyStateCode: "96",
                isInterState: true,
            }),
        ).toMatchObject({ integratedTax: 180 });
    });

    it("takes the tax out of an inclusive amount", () => {
        expect(
            calculateGst({ ...sale, amount: 1180, isInclusive: true }),
        ).toMatchObject({ taxableAmount: 1000, stateTax: 90, total: 1180 });
    });

    it("rounds half a paisa away from zero", () => {
        const half = { ...sale, placeOfSupplyStateCode: "29", rate: 100 };

        expect(calculateGst({ ...half, amount: 1.005 })).toMatchObject({
            taxableAmount: 1.01,
        });
        expect(calculateGst({ ...half, amount: -1.005 })).toMatchObject({
            taxableAmount: -1.01,
            integratedTax: -1.01,
            total: -2.02,
        });
        expect(Object.is(calculateGst({ ...sale, amount: -0 })?.total, 0)).toBe(
            true,
        );
    });

    it("is exact on a very large amount", () => {
        expect(
            calculateGst({
                ...sale,
                amount: 555555648690.36,
                placeOfSupplyStateCode: "29",
            }),
        ).toMatchObject({
            integratedTax: 100000016764.26,
            total: 655555665454.62,
        });
    });

    it("reads the largest amount below ten trillion rupees", () => {
        expect(
            calculateGst({
                ...sale,
                amount: 9_999_999_999_999.99,
                placeOfSupplyStateCode: "29",
            }),
        ).toMatchObject({
            integratedTax: 1_800_000_000_000,
            total: 11_799_999_999_999.99,
        });
    });

    it("takes a rate with decimals", () => {
        expect(calculateGst({ ...sale, amount: 2, rate: 0.25 })).toMatchObject({
            centralTax: 0,
            total: 2,
        });
        expect(calculateGst({ ...sale, rate: 0.25 })).toMatchObject({
            centralTax: 1.25,
            total: 1002.5,
        });
    });

    it("uses the rate to six decimals", () => {
        const large = { ...sale, amount: 1e9, placeOfSupplyStateCode: "29" };

        expect(calculateGst({ ...large, rate: 0.000_001 })).toMatchObject({
            integratedTax: 10,
        });
        expect(calculateGst({ ...large, rate: 0.000_000_4 })).toMatchObject({
            integratedTax: 0,
        });
    });

    it("keeps the parts equal to the total to the paisa", () => {
        for (let paise = 1; paise <= 3000; paise += 1) {
            for (const isInclusive of [false, true]) {
                for (const placeOfSupplyStateCode of ["27", "29"]) {
                    const result = calculateGst({
                        ...sale,
                        amount: paise / 100,
                        rate: 5,
                        placeOfSupplyStateCode,
                        isInclusive,
                    })!;
                    const sum = [
                        result.taxableAmount,
                        result.centralTax,
                        result.stateTax,
                        result.integratedTax,
                    ].reduce(
                        (total, part) => total + Math.round(part * 100),
                        0,
                    );

                    expect(sum).toBe(Math.round(result.total * 100));
                    expect(result.centralTax).toBe(result.stateTax);
                    if (isInclusive) expect(result.total).toBe(paise / 100);
                }
            }
        }
    });

    it.each<Partial<CalculateGstArgumentsType>>([
        { supplierStateCode: "28" },
        { placeOfSupplyStateCode: "28" },
        { supplierStateCode: "constructor" },
        { placeOfSupplyStateCode: "__proto__" },
        { placeOfSupplyStateCode: "x", isInterState: true },
        { amount: Number.NaN },
        { amount: Number.POSITIVE_INFINITY },
        { amount: 1e13 },
        { rate: -1 },
        { rate: 1000.000001 },
        { rate: Number.NaN },
        { rate: Number.MAX_VALUE },
    ])("gives nothing for %j", (change) => {
        expect(calculateGst({ ...sale, ...change })).toBeUndefined();
    });
});
