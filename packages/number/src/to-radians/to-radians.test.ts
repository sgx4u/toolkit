import { describe, expect, it } from "vitest";
import { toRadians } from "./to-radians.js";

describe("toRadians", () => {
    it("converts degrees", () => {
        expect(toRadians(180)).toBe(Math.PI);
        expect(toRadians(0)).toBe(0);
        expect(toRadians(Infinity)).toBeUndefined();
    });
});
