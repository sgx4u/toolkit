import { describe, expect, it } from "vitest";
import {
    assertCount,
    assertNumber,
    assertPositive,
    assertWait,
} from "./assert.util.js";

const checked = { functionName: "run", name: "limit" };

describe("assert", () => {
    it("accepts what each check allows", () => {
        expect(() => {
            assertCount({ ...checked, value: 1 });
            assertCount({ ...checked, value: Number.POSITIVE_INFINITY });
            assertPositive({ ...checked, value: 0.5 });
            assertNumber({ ...checked, value: -1 });
        }).not.toThrow();
    });

    it("names the function, the argument and the value", () => {
        expect(() => assertCount({ ...checked, value: 1.5 })).toThrow(
            "run: limit must be a positive integer or Infinity, received 1.5",
        );
        expect(() => assertPositive({ ...checked, value: 0 })).toThrow(
            "run: limit must be above 0, received 0",
        );
        expect(() => assertNumber({ ...checked, value: Number.NaN })).toThrow(
            "run: limit must be a number, received NaN",
        );
    });

    it.each([0, 1.5, Number.POSITIVE_INFINITY])(
        "accepts a wait of %s",
        (value) => {
            expect(() => assertWait({ ...checked, value })).not.toThrow();
        },
    );

    it.each([-1, Number.NaN])("rejects a wait of %s", (value) => {
        expect(() => assertWait({ ...checked, value })).toThrow(
            `run: limit must be 0 or more, received ${value}`,
        );
    });

    it("rejects a wait below its minimum", () => {
        expect(() => assertWait({ ...checked, value: 1 }, 2)).toThrow(
            "run: limit must be 2 or more, received 1",
        );
    });
});
