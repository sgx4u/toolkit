import { describe, expect, it } from "vitest";
import { getProportionInterval } from "./get-proportion-interval.js";

describe("getProportionInterval", () => {
    // Newcombe (1998), Statistics in Medicine 17, Table I, score method
    // without continuity correction, 95%.
    it.each([
        [81, 263, 0.2553, 0.3662],
        [15, 148, 0.0624, 0.1605],
        [0, 20, 0, 0.1611],
        [1, 29, 0.0061, 0.1718],
    ])(
        "matches the published interval of %i in %i",
        (successes, total, lower, upper) => {
            const interval = getProportionInterval({ successes, total })!;

            expect(interval.lower).toBeCloseTo(lower, 4);
            expect(interval.upper).toBeCloseTo(upper, 4);
        },
    );

    // The quantile for confidence c is the z of the normal table: the interval
    // of 0 successes in n trials ends at z² / (n + z²).
    it.each([
        [0.5, 0.6744897501960817],
        [0.9, 1.6448536269514722],
        [0.95, 1.959963984540054],
        [0.99, 2.5758293035489004],
        [0.999, 3.2905267314919255],
    ])("uses the normal quantile of confidence %s", (confidence, z) => {
        const interval = getProportionInterval({
            successes: 0,
            total: 10,
            confidence,
        })!;

        expect(interval.upper).toBeCloseTo((z * z) / (10 + z * z), 8);
    });

    it("mirrors for successes and failures", () => {
        const few = getProportionInterval({ successes: 3, total: 40 })!;
        const many = getProportionInterval({ successes: 37, total: 40 })!;

        expect(many.lower).toBeCloseTo(1 - few.upper, 12);
        expect(many.upper).toBeCloseTo(1 - few.lower, 12);
    });

    it("ends exactly at 0 and 1", () => {
        for (let total = 1; total <= 100; total += 1) {
            const none = getProportionInterval({ successes: 0, total })!;
            const all = getProportionInterval({ successes: total, total })!;

            expect([none.lower, all.upper]).toEqual([0, 1]);
        }
    });

    it("ranks many good votes above one good vote", () => {
        const one = getProportionInterval({ successes: 1, total: 1 })!;
        const many = getProportionInterval({ successes: 95, total: 100 })!;

        expect(many.lower).toBeGreaterThan(one.lower);
    });

    it("returns undefined for no trials", () => {
        expect(
            getProportionInterval({ successes: 0, total: 0 }),
        ).toBeUndefined();
    });

    it.each([-1, 1.5, Number.NaN, Number.POSITIVE_INFINITY])(
        "throws for a total of %s",
        (total) => {
            expect(() =>
                getProportionInterval({ successes: 0, total }),
            ).toThrow(
                `getProportionInterval: total must be a whole number of at least 0, received ${total}`,
            );
        },
    );

    it.each([-1, 0.8, 11, Number.NaN])(
        "throws for %s successes in 10",
        (successes) => {
            expect(() =>
                getProportionInterval({ successes, total: 10 }),
            ).toThrow(
                `getProportionInterval: successes must be a whole number from 0 through total 10, received ${successes}`,
            );
        },
    );

    it.each([0, 1, 95, -0.5, Number.NaN])(
        "throws for a confidence of %s",
        (confidence) => {
            expect(() =>
                getProportionInterval({
                    successes: 1,
                    total: 2,
                    confidence,
                }),
            ).toThrow(
                `getProportionInterval: confidence must be a number above 0 and below 1, received ${confidence}`,
            );
        },
    );
});
