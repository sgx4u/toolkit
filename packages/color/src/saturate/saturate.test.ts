import { describe, expect, it } from "vitest";
import { formatColor } from "../format-color/format-color.js";
import type { ColorInputType } from "../types/color.type.js";
import { saturate } from "./saturate.js";

describe("saturate", () => {
    it("changes the color by the amount and keeps the alpha", () => {
        expect(hex(saturate({ color: "#336699", amount: 0 }))).toBe("#336699");
        expect(
            saturate({ color: "rgb(0 0 255 / 50%)", amount: 0 })!.alpha,
        ).toBe(0.5);
    });

    it("leaves a gray gray", () => {
        expect(hex(saturate({ color: "#777777", amount: 0.1 }))).toBe(
            "#777777",
        );
    });

    it("makes a muted color more vivid", () => {
        expect(hex(saturate({ color: "#557799", amount: 0.05 }))).toBe(
            "#3678b4",
        );
    });

    it("gives undefined for an unreadable color or number", () => {
        expect(saturate({ color: "nope", amount: 0.1 })).toBeUndefined();
        expect(saturate({ color: "red", amount: Number.NaN })).toBeUndefined();
        expect(
            saturate({ color: "red", amount: Number.POSITIVE_INFINITY }),
        ).toBeUndefined();
    });
});

function hex(color: ColorInputType | undefined): string | undefined {
    return color === undefined
        ? undefined
        : formatColor({ color, format: "hex" });
}
