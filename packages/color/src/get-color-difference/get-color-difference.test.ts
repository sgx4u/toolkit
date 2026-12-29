import { describe, expect, it } from "vitest";
import { ciede2000 } from "../utils/ciede2000.util.js";
import { getColorDifference } from "./get-color-difference.js";

/**
 * Sharma, Wu and Dalal CIEDE2000 test pairs: L1, a1, b1, L2, a2, b2, ΔE00.
 * Source: G. Sharma, W. Wu and E. N. Dalal, "The CIEDE2000 color-difference
 * formula: Implementation notes, supplementary test data, and mathematical
 * observations", Color Research and Application, 2005, and
 * https://hajim.rochester.edu/ece/sites/gsharma/ciede2000/dataNprograms/ciede2000testdata.txt
 */
const sharmaPairs: readonly (readonly [
    number,
    number,
    number,
    number,
    number,
    number,
    number,
])[] = [
    [50.0, 2.6772, -79.7751, 50.0, 0.0, -82.7485, 2.0425],
    [50.0, 3.1571, -77.2803, 50.0, 0.0, -82.7485, 2.8615],
    [50.0, 2.8361, -74.02, 50.0, 0.0, -82.7485, 3.4412],
    [50.0, -1.3802, -84.2814, 50.0, 0.0, -82.7485, 1.0],
    [50.0, -1.1848, -84.8006, 50.0, 0.0, -82.7485, 1.0],
    [50.0, -0.9009, -85.5211, 50.0, 0.0, -82.7485, 1.0],
    [50.0, 0.0, 0.0, 50.0, -1.0, 2.0, 2.3669],
    [50.0, -1.0, 2.0, 50.0, 0.0, 0.0, 2.3669],
    [50.0, 2.49, -0.001, 50.0, -2.49, 0.0009, 7.1792],
    [50.0, 2.49, -0.001, 50.0, -2.49, 0.001, 7.1792],
    [50.0, 2.49, -0.001, 50.0, -2.49, 0.0011, 7.2195],
    [50.0, 2.49, -0.001, 50.0, -2.49, 0.0012, 7.2195],
    [50.0, -0.001, 2.49, 50.0, 0.0009, -2.49, 4.8045],
    [50.0, -0.001, 2.49, 50.0, 0.001, -2.49, 4.8045],
    [50.0, -0.001, 2.49, 50.0, 0.0011, -2.49, 4.7461],
    [50.0, 2.5, 0.0, 50.0, 0.0, -2.5, 4.3065],
    [50.0, 2.5, 0.0, 73.0, 25.0, -18.0, 27.1492],
    [50.0, 2.5, 0.0, 61.0, -5.0, 29.0, 22.8977],
    [50.0, 2.5, 0.0, 56.0, -27.0, -3.0, 31.903],
    [50.0, 2.5, 0.0, 58.0, 24.0, 15.0, 19.4535],
    [50.0, 2.5, 0.0, 50.0, 3.1736, 0.5854, 1.0],
    [50.0, 2.5, 0.0, 50.0, 3.2972, 0.0, 1.0],
    [50.0, 2.5, 0.0, 50.0, 1.8634, 0.5757, 1.0],
    [50.0, 2.5, 0.0, 50.0, 3.2592, 0.335, 1.0],
    [60.2574, -34.0099, 36.2677, 60.4626, -34.1751, 39.4387, 1.2644],
    [63.0109, -31.0961, -5.8663, 62.8187, -29.7946, -4.0864, 1.263],
    [61.2901, 3.7196, -5.3901, 61.4292, 2.248, -4.962, 1.8731],
    [35.0831, -44.1164, 3.7933, 35.0232, -40.0716, 1.5901, 1.8645],
    [22.7233, 20.0904, -46.694, 23.0331, 14.973, -42.5619, 2.0373],
    [36.4612, 47.858, 18.3852, 36.2715, 50.5065, 21.2231, 1.4146],
    [90.8027, -2.0831, 1.441, 91.1528, -1.6435, 0.0447, 1.4441],
    [90.9257, -0.5406, -0.9208, 88.6381, -0.8985, -0.7239, 1.5381],
    [6.7747, -0.2908, -2.4247, 5.8714, -0.0985, -2.2286, 0.6377],
    [2.0776, 0.0795, -1.135, 0.9033, -0.0636, -0.5514, 0.9082],
];

describe("getColorDifference", () => {
    it("matches all 34 Sharma, Wu and Dalal pairs at the Lab level to 4 decimals", () => {
        expect(sharmaPairs).toHaveLength(34);
        for (const [l1, a1, b1, l2, a2, b2, expected] of sharmaPairs) {
            expect(
                ciede2000(
                    { lightness: l1, a: a1, b: b1 },
                    { lightness: l2, a: a2, b: b2 },
                ),
            ).toBeCloseTo(expected, 4);
        }
    });

    it("gives 0 for a color on itself", () => {
        expect(
            getColorDifference({ first: "#336699", second: "#336699" }),
        ).toBeCloseTo(0, 10);
    });

    it("gives 100 for black and white", () => {
        expect(
            getColorDifference({ first: "black", second: "white" }),
        ).toBeCloseTo(100, 4);
    });

    it("does not depend on the order of the two colors", () => {
        const forward = getColorDifference({
            first: "red",
            second: "blue",
        });
        const backward = getColorDifference({
            first: "blue",
            second: "red",
        });

        expect(forward).toBeCloseTo(backward!, 10);
    });

    it("ignores alpha", () => {
        expect(
            getColorDifference({
                first: { red: 10, green: 20, blue: 30, alpha: 0.2 },
                second: { red: 10, green: 20, blue: 30, alpha: 1 },
            }),
        ).toBeCloseTo(0, 10);
    });

    it("gives undefined for a string that is not a color", () => {
        expect(
            getColorDifference({ first: "nope", second: "white" }),
        ).toBeUndefined();
        expect(
            getColorDifference({ first: "black", second: "nope" }),
        ).toBeUndefined();
    });

    it("does not change the colors", () => {
        const first = Object.freeze({ red: 1, green: 2, blue: 3, alpha: 0.5 });
        const second = Object.freeze({
            red: 4,
            green: 5,
            blue: 6,
            alpha: 1,
        });

        getColorDifference({ first, second });
        expect(first).toEqual({ red: 1, green: 2, blue: 3, alpha: 0.5 });
    });
});
