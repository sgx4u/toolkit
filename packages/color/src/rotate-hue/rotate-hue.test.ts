import { describe, expect, it } from "vitest";
import { formatColor } from "../format-color/format-color.js";
import type { ColorInputType } from "../types/color.type.js";
import { rotateHue } from "./rotate-hue.js";

describe("rotateHue", () => {
    it("changes the color by the amount and keeps the alpha", () => {
        expect(hex(rotateHue({ color: "#336699", degrees: 180 }))).toBe(
            "#865815",
        );
        expect(
            rotateHue({ color: "rgb(0 0 255 / 50%)", degrees: 0 })!.alpha,
        ).toBe(0.5);
    });

    it("comes back after a full turn and leaves a gray", () => {
        expect(hex(rotateHue({ color: "#336699", degrees: 360 }))).toBe(
            "#336699",
        );
        expect(hex(rotateHue({ color: "#777777", degrees: 90 }))).toBe(
            "#777777",
        );
    });

    it("gives undefined for an unreadable color or number", () => {
        expect(rotateHue({ color: "nope", degrees: 0.1 })).toBeUndefined();
        expect(
            rotateHue({ color: "red", degrees: Number.NaN }),
        ).toBeUndefined();
        expect(
            rotateHue({ color: "red", degrees: Number.POSITIVE_INFINITY }),
        ).toBeUndefined();
    });
});

function hex(color: ColorInputType | undefined): string | undefined {
    return color === undefined
        ? undefined
        : formatColor({ color, format: "hex" });
}
