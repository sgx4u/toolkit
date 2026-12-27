import { describe, expect, it } from "vitest";
import { formatColor } from "../format-color/format-color.js";
import type { ColorInputType } from "../types/color.type.js";
import { getColorAtPosition } from "./get-color-at-position.js";

describe("getColorAtPosition", () => {
    const stops = ["red", "lime", "blue"];
    const at = (position: number, positions?: number[]) =>
        hex(
            getColorAtPosition({
                stops,
                position,
                space: "srgb",
                ...(positions && { positions }),
            }),
        );

    it("reads between evenly spaced stops and clamps the ends", () => {
        expect(at(0)).toBe("#ff0000");
        expect(at(0.25)).toBe("#808000");
        expect(at(0.5)).toBe("#00ff00");
        expect(at(1)).toBe("#0000ff");
        expect(at(-3)).toBe("#ff0000");
        expect(at(Number.POSITIVE_INFINITY)).toBe("#0000ff");
    });

    it("follows stop positions, with hard edges", () => {
        expect(at(0.8, [0, 0.8, 1])).toBe("#00ff00");
        expect(at(0.1, [0.2, 0.8, 1])).toBe("#ff0000");
        expect(at(0.5, [0, 0.5, 0.5])).toBe("#0000ff");
    });

    it("mixes in OKLCH by default", () => {
        expect(
            hex(
                getColorAtPosition({
                    stops: ["white", "black"],
                    position: 0.5,
                }),
            ),
        ).toBe("#636363");
    });

    it("gives undefined when there is no answer", () => {
        expect(at(Number.NaN)).toBeUndefined();
        expect(at(0.5, [0, 1])).toBeUndefined();
        expect(at(0.5, [0, 1, 0.5])).toBeUndefined();
        expect(at(0.5, [0, Number.NaN, 1])).toBeUndefined();
        expect(at(0.5, [0, 0.2, Number.POSITIVE_INFINITY])).toBeUndefined();
        expect(getColorAtPosition({ stops: [], position: 0 })).toBeUndefined();
        expect(
            getColorAtPosition({ stops: ["nope"], position: 0 }),
        ).toBeUndefined();
    });
});

function hex(color: ColorInputType | undefined): string | undefined {
    return color === undefined
        ? undefined
        : formatColor({ color, format: "hex" });
}
