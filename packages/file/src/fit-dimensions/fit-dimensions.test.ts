import { describe, expect, it } from "vitest";
import { fitDimensions } from "./fit-dimensions.js";

const box = { boxWidth: 800, boxHeight: 600 };

describe("fitDimensions", () => {
    it("stays inside the box or fills it", () => {
        const portrait = { width: 3000, height: 4000, ...box };
        expect(fitDimensions(portrait)).toEqual({ width: 450, height: 600 });
        expect(fitDimensions({ ...portrait, fit: "cover" })).toEqual({
            width: 800,
            height: 1067,
        });
    });

    it("needs only one side of the box, or none", () => {
        const size = { width: 4000, height: 3000 };
        expect(fitDimensions({ ...size, boxWidth: 400 })).toEqual({
            width: 400,
            height: 300,
        });
        expect(fitDimensions({ ...size, boxHeight: 30, fit: "cover" })).toEqual(
            { width: 40, height: 30 },
        );
        expect(fitDimensions(size)).toEqual(size);
    });

    it("makes a small picture larger only when asked", () => {
        const small = { width: 80, height: 40, ...box };
        expect(fitDimensions(small)).toEqual({ width: 80, height: 40 });
        expect(fitDimensions({ ...small, isEnlarging: true })).toEqual({
            width: 800,
            height: 400,
        });
    });

    it("rounds a side to the box when the box is not in whole pixels", () => {
        expect(
            fitDimensions({ width: 4000, height: 3000, boxWidth: 333.6 }),
        ).toEqual({ width: 334, height: 250 });
    });

    it("never gives a side of 0", () => {
        expect(
            fitDimensions({ width: 10_000, height: 1, boxWidth: 100 }),
        ).toEqual({ width: 100, height: 1 });
    });

    it("keeps to the box for every shape", () => {
        for (let width = 1; width < 2000; width += 37) {
            for (let height = 1; height < 2000; height += 41) {
                const inside = fitDimensions({ width, height, ...box });
                expect(inside.width).toBeLessThanOrEqual(800);
                expect(inside.height).toBeLessThanOrEqual(600);
                const filled = fitDimensions({
                    width,
                    height,
                    ...box,
                    fit: "cover",
                    isEnlarging: true,
                });
                expect(filled.width).toBeGreaterThanOrEqual(800);
                expect(filled.height).toBeGreaterThanOrEqual(600);
            }
        }
    });

    it.each([0, -1, Number.NaN, Infinity])("refuses a side of %d", (side) => {
        expect(() => fitDimensions({ width: side, height: 1 })).toThrow(
            `fitDimensions: width must be a finite number above 0, received ${side}`,
        );
        expect(() =>
            fitDimensions({ width: 1, height: 1, boxHeight: side }),
        ).toThrow(RangeError);
    });
});
