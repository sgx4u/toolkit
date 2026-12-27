import { describe, expect, it } from "vitest";
import { isCalendarUnit } from "./unit.util.js";

describe("isCalendarUnit", () => {
    it("recognises a calendar unit", () => {
        expect(isCalendarUnit("month")).toBe(true);
        expect(isCalendarUnit("hour")).toBe(false);
    });
});
