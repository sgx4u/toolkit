import { describe, expect, it } from "vitest";
import { getCompassDirection } from "./get-compass-direction.js";

describe("getCompassDirection", () => {
    it.each([
        [0, "N"],
        [11.24, "N"],
        [11.25, "NNE"],
        [90, "E"],
        [180, "S"],
        [337.5, "NNW"],
        [359, "N"],
        [-90, "W"],
        [720, "N"],
    ] as const)("names %s as %s", (bearing, name) => {
        expect(getCompassDirection({ bearing })).toBe(name);
    });

    it("can use fewer points", () => {
        expect(getCompassDirection({ bearing: 44, points: 8 })).toBe("NE");
        expect(getCompassDirection({ bearing: 46, points: 4 })).toBe("E");
    });

    it("refuses a bad bearing", () => {
        expect(() => getCompassDirection({ bearing: Number.NaN })).toThrow(
            "getCompassDirection: bearing",
        );
    });
});
