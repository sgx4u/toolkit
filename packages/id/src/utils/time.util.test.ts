import { describe, expect, it } from "vitest";
import { readTime } from "./time.util.js";

describe("readTime", () => {
    it("cuts to whole milliseconds", () => {
        const options = { functionName: "f", minimum: 0, maximum: 10 };

        expect(readTime({ ...options, now: () => 2.9 })).toBe(2);
        expect(() => readTime({ ...options, now: () => 11 })).toThrow(
            RangeError,
        );
    });
});
