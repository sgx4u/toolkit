import { describe, expect, it } from "vitest";
import { toDegrees } from "./to-degrees.js";

describe("toDegrees", () => {
    it("converts radians", () => {
        expect(toDegrees(Math.PI)).toBe(180);
        expect(toDegrees(-Math.PI / 2)).toBe(-90);
        expect(toDegrees(Number.NaN)).toBeUndefined();
    });
});
