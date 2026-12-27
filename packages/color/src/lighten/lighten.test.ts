import { describe, expect, it } from "vitest";
import { formatColor } from "../format-color/format-color.js";
import type { ColorInputType } from "../types/color.type.js";
import { lighten } from "./lighten.js";

describe("lighten", () => {
    it("changes the color by the amount and keeps the alpha", () => {
        expect(hex(lighten({ color: "#336699", amount: 0.1 }))).toBe("#5084b9");
        expect(lighten({ color: "rgb(0 0 255 / 50%)", amount: 0 })!.alpha).toBe(
            0.5,
        );
    });

    it("gives a gray equal channels", () => {
        const { red, green, blue } = lighten({
            color: "#808080",
            amount: 0.1,
        })!;

        expect(green).toBe(red);
        expect(blue).toBe(red);
    });

    it("stops at white", () => {
        expect(hex(lighten({ color: "red", amount: 2 }))).toBe("#ffffff");
    });

    it("gives undefined for an unreadable color or number", () => {
        expect(lighten({ color: "nope", amount: 0.1 })).toBeUndefined();
        expect(lighten({ color: "red", amount: Number.NaN })).toBeUndefined();
        expect(
            lighten({ color: "red", amount: Number.POSITIVE_INFINITY }),
        ).toBeUndefined();
    });
});

function hex(color: ColorInputType | undefined): string | undefined {
    return color === undefined
        ? undefined
        : formatColor({ color, format: "hex" });
}
