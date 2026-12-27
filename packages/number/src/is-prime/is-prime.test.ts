import { describe, expect, it } from "vitest";
import { isPrime } from "./is-prime.js";

describe("isPrime", () => {
    it.each([2, 3, 5, 17, 97, 2147483647])("%s is prime", (value) => {
        expect(isPrime(value)).toBe(true);
    });

    it.each([0, 1, 4, 9, 25, 49, -5, 1.5, Number.NaN, 2147483649])(
        "%s is not",
        (value) => {
            expect(isPrime(value)).toBe(false);
        },
    );
});
