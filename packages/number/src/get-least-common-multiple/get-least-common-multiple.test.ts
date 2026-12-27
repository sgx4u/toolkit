import { describe, expect, it } from "vitest";
import { getLeastCommonMultiple } from "./get-least-common-multiple.js";

describe("getLeastCommonMultiple", () => {
    it.each([
        [[4, 6, 10], 60],
        [[-4, 6], 12],
        [[7], 7],
        [[0, 5], 0],
    ])("of %j", (values, multiple) => {
        expect(getLeastCommonMultiple(Object.freeze(values))).toBe(multiple);
    });

    it("has no answer for an empty list, a fraction or a huge result", () => {
        expect(getLeastCommonMultiple([])).toBeUndefined();
        expect(getLeastCommonMultiple([1.5])).toBeUndefined();
        expect(
            getLeastCommonMultiple([2 ** 40, 3 ** 20, 5 ** 10]),
        ).toBeUndefined();
    });

    it("gives 0 for a list of zeros", () => {
        expect(getLeastCommonMultiple([0, 0])).toBe(0);
    });
});
