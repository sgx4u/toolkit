import { describe, expect, it } from "vitest";
import { formatColor } from "../format-color/format-color.js";
import type { ColorInputType } from "../types/color.type.js";
import { darken } from "./darken.js";

describe("darken", () => {
    it("changes the color by the amount and keeps the alpha", () => {
        expect(hex(darken({ color: "#336699", amount: 0.1 }))).toBe("#14497a");
        expect(darken({ color: "rgb(0 0 255 / 50%)", amount: 0 })!.alpha).toBe(
            0.5,
        );
    });

    it("stops at black", () => {
        expect(hex(darken({ color: "red", amount: 2 }))).toBe("#000000");
    });

    it("gives undefined for an unreadable color or number", () => {
        expect(darken({ color: "nope", amount: 0.1 })).toBeUndefined();
        expect(darken({ color: "red", amount: Number.NaN })).toBeUndefined();
        expect(
            darken({ color: "red", amount: Number.POSITIVE_INFINITY }),
        ).toBeUndefined();
    });
});

function hex(color: ColorInputType | undefined): string | undefined {
    return color === undefined
        ? undefined
        : formatColor({ color, format: "hex" });
}
