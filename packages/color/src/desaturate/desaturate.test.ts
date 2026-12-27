import { describe, expect, it } from "vitest";
import { formatColor } from "../format-color/format-color.js";
import type { ColorInputType } from "../types/color.type.js";
import { desaturate } from "./desaturate.js";

describe("desaturate", () => {
    it("changes the color by the amount and keeps the alpha", () => {
        expect(hex(desaturate({ color: "#336699", amount: 1 }))).toBe(
            "#636363",
        );
        expect(
            desaturate({ color: "rgb(0 0 255 / 50%)", amount: 0 })!.alpha,
        ).toBe(0.5);
    });

    it("adds chroma for a negative amount", () => {
        expect(hex(desaturate({ color: "#557799", amount: -0.05 }))).toBe(
            "#3678b4",
        );
    });

    it("leaves a gray gray for a negative amount", () => {
        expect(hex(desaturate({ color: "#777777", amount: -0.1 }))).toBe(
            "#777777",
        );
    });

    it("gives undefined for an unreadable color or number", () => {
        expect(desaturate({ color: "nope", amount: 0.1 })).toBeUndefined();
        expect(
            desaturate({ color: "red", amount: Number.NaN }),
        ).toBeUndefined();
        expect(
            desaturate({ color: "red", amount: Number.POSITIVE_INFINITY }),
        ).toBeUndefined();
    });
});

function hex(color: ColorInputType | undefined): string | undefined {
    return color === undefined
        ? undefined
        : formatColor({ color, format: "hex" });
}
