import { describe, expect, it } from "vitest";
import { getLinearRegression } from "./get-linear-regression.js";

describe("getLinearRegression", () => {
    it("fits a perfect line", () => {
        expect(
            getLinearRegression({
                array: [
                    { x: 1, y: 2 },
                    { x: 2, y: 4 },
                    { x: 3, y: 6 },
                ],
                x: "x",
                y: "y",
            }),
        ).toEqual({ slope: 2, intercept: 0, rSquared: 1 });
    });

    it("returns undefined for fewer than two items", () => {
        expect(
            getLinearRegression({ array: [], x: "x", y: "y" }),
        ).toBeUndefined();
        expect(
            getLinearRegression({
                array: [{ x: 1, y: 1 }],
                x: "x",
                y: "y",
            }),
        ).toBeUndefined();
    });

    it("returns undefined when x has no spread", () => {
        expect(
            getLinearRegression({
                array: [
                    { x: 1, y: 2 },
                    { x: 1, y: 3 },
                ],
                x: "x",
                y: "y",
            }),
        ).toBeUndefined();
    });

    it("gives rSquared 1 when y has no spread and the line fits exactly", () => {
        expect(
            getLinearRegression({
                array: [
                    { x: 1, y: 5 },
                    { x: 2, y: 5 },
                    { x: 3, y: 5 },
                ],
                x: "x",
                y: "y",
            }),
        ).toEqual({ slope: 0, intercept: 5, rSquared: 1 });
    });

    it("stays accurate for values that share a large offset", () => {
        const result = getLinearRegression({
            array: [
                { x: 1e9 + 1, y: 1e9 + 3 },
                { x: 1e9 + 2, y: 1e9 + 5 },
                { x: 1e9 + 3, y: 1e9 + 7 },
            ],
            x: "x",
            y: "y",
        });

        expect(result?.slope).toBeCloseTo(2, 8);
        expect(result?.rSquared).toBeCloseTo(1, 8);
    });

    it("matches a straightforward formula on random data", () => {
        const array = Array.from({ length: 20 }, (_, index) => ({
            x: index + 1,
            y: ((index * 17) % 13) + index * 0.5,
        }));
        const count = array.length;
        let sumX = 0;
        let sumY = 0;
        let sumXY = 0;
        let sumX2 = 0;
        let sumY2 = 0;
        for (const item of array) {
            sumX += item.x;
            sumY += item.y;
            sumXY += item.x * item.y;
            sumX2 += item.x * item.x;
            sumY2 += item.y * item.y;
        }
        const slope =
            (count * sumXY - sumX * sumY) / (count * sumX2 - sumX * sumX);
        const intercept = (sumY - slope * sumX) / count;
        const rSquared =
            (count * sumXY - sumX * sumY) ** 2 /
            ((count * sumX2 - sumX * sumX) * (count * sumY2 - sumY * sumY));
        const result = getLinearRegression({ array, x: "x", y: "y" });

        expect(result?.slope).toBeCloseTo(slope, 10);
        expect(result?.intercept).toBeCloseTo(intercept, 10);
        expect(result?.rSquared).toBeCloseTo(rSquared, 10);
    });

    it("does not mutate the input", () => {
        const array = [
            { x: 1, y: 2 },
            { x: 2, y: 3 },
        ];

        getLinearRegression({ array, x: "x", y: "y" });

        expect(array).toEqual([
            { x: 1, y: 2 },
            { x: 2, y: 3 },
        ]);
    });

    it("does not compile for a key that does not hold a number", () => {
        const items = [{ n: 1, at: new Date() }];
        const compileOnly = (): void => {
            // @ts-expect-error -- `x` must name a number
            getLinearRegression({ array: items, x: "at", y: "n" });
            // @ts-expect-error -- `y` must name a number
            getLinearRegression({ array: items, x: "n", y: "typo" });
        };

        expect(compileOnly).toBeTypeOf("function");
    });

    it("keeps rSquared at most 1", () => {
        const array = [
            [1, 0.6],
            [2, 0.8999999999999999],
            [3, 1.2],
            [4, 1.5],
        ] as const;

        expect(getLinearRegression({ array, x: 0, y: 1 })?.rSquared).toBe(1);
    });
});
