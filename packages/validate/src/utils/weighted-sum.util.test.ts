import { describe, expect, it } from "vitest";
import { weightedSum } from "./weighted-sum.util.js";

describe("weightedSum", () => {
    it("adds each character times its weight", () => {
        expect(weightedSum("12", { weights: [3, 4], modulus: 100 })).toBe(11);
        expect(weightedSum("1A", { weights: [3, 4], modulus: 100 })).toBe(43);
        expect(
            weightedSum("123456782", {
                weights: [1, 4, 3, 7, 5, 8, 6, 9, 10],
                modulus: 11,
            }),
        ).toBe(0);
    });

    it("repeats the weights and can start them at the last character", () => {
        const options = { weights: [1, 10], modulus: 1000 };
        expect(weightedSum("123", options)).toBe(24);
        expect(weightedSum("1234", options)).toBe(64);
        expect(weightedSum("1234", { ...options, reverse: true })).toBe(46);
    });

    it("gives no negative result for a negative weight", () => {
        expect(weightedSum("9", { weights: [-1], modulus: 11 })).toBe(2);
        expect(weightedSum("11", { weights: [-1, 1], modulus: 11 })).toBe(0);
    });

    it("counts a character as its place in another alphabet", () => {
        expect(
            weightedSum("BA", { weights: [1, 5], modulus: 9, alphabet: "AB" }),
        ).toBe(1);
    });
});
