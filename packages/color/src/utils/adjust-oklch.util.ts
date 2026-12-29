import type { ColorInputType, RgbColorType } from "../types/color.type.js";
import { mapOklabToSrgb } from "./gamut.util.js";
import { fromOklch, toOklch } from "./oklch.util.js";
import type { OklchValuesType } from "./oklch.util.js";
import { readOklabColor } from "./read-oklab.util.js";

/**
 * Reads a color, changes its OKLCH values and returns it inside sRGB with its
 * alpha: `undefined` for an unreadable color or an amount that is not finite.
 */
export function adjustOklch(
    color: ColorInputType,
    amount: number,
    change: (values: OklchValuesType) => OklchValuesType,
): Required<RgbColorType> | undefined {
    const source = readOklabColor(color);
    if (source === undefined || !Number.isFinite(amount)) return undefined;

    return {
        ...mapOklabToSrgb(fromOklch(change(toOklch(source)))),
        alpha: source.alpha,
    };
}
