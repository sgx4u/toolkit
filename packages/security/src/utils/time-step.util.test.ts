import { describe, expect, it } from "vitest";
import { getTimeStep } from "./time-step.util.js";

describe("getTimeStep", () => {
    it("counts whole periods since 1970", () => {
        expect(getTimeStep("f", 59_999, 30)).toBe(1);
        expect(() => getTimeStep("f", 0, 0)).toThrow(/^f: period/);
    });
});
