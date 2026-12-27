import { describe, expect, it } from "vitest";
import {
    assertCount,
    assertNotNegative,
    assertPositive,
} from "./assert-number.util.js";

describe("assertPositive", () => {
    it.each([0.5, 1, Number.POSITIVE_INFINITY])("accepts %s", (value) => {
        expect(() =>
            assertPositive({ functionName: "fn", name: "delay", value }),
        ).not.toThrow();
    });

    it.each([0, -1, Number.NaN])("refuses %s", (value) => {
        expect(() =>
            assertPositive({ functionName: "fn", name: "delay", value }),
        ).toThrow(
            new RangeError(
                `fn: delay must be a number above 0, received ${value}`,
            ),
        );
    });
});

describe("assertNotNegative", () => {
    it.each([0, 0.5, Number.POSITIVE_INFINITY])("accepts %s", (value) => {
        expect(() =>
            assertNotNegative({ functionName: "fn", name: "size", value }),
        ).not.toThrow();
    });

    it.each([-1, Number.NaN])("refuses %s", (value) => {
        expect(() =>
            assertNotNegative({ functionName: "fn", name: "size", value }),
        ).toThrow(
            new RangeError(`fn: size must be 0 or more, received ${value}`),
        );
    });
});

describe("assertCount", () => {
    it.each([1, 2, Number.POSITIVE_INFINITY])("accepts %s", (value) => {
        expect(() =>
            assertCount({
                functionName: "fn",
                name: "count",
                value,
                minimum: 1,
            }),
        ).not.toThrow();
    });

    it.each([0, 1.5, Number.NaN, Number.NEGATIVE_INFINITY])(
        "refuses %s",
        (value) => {
            expect(() =>
                assertCount({
                    functionName: "fn",
                    name: "count",
                    value,
                    minimum: 1,
                }),
            ).toThrow(
                new RangeError(
                    `fn: count must be a whole number of 1 or more, received ${value}`,
                ),
            );
        },
    );
});
