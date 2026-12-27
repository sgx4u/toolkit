import type { RgbColorType } from "../types/color.type.js";
import { adjustOklch } from "../utils/adjust-oklch.util.js";
import type { LightenArgumentsType } from "./lighten.type.js";

/**
 * Makes a color lighter by a step of OKLCH lightness.
 *
 * Equal amounts look like equal steps for every hue, unlike HSL lightness.
 * Lightness stops at white.
 *
 * The result is inside sRGB: when the changed color is not, its chroma is
 * lowered as `clampToGamut` does. Alpha is kept, and channels are not rounded
 * to whole numbers. A string that is not a color, or an amount that is not a
 * finite number, gives `undefined`. The input is not changed.
 *
 * @example
 * formatColor({ color: lighten({ color: "#336699", amount: 0.1 })!, format: "hex" })
 * // "#5084b9"
 * @see {@link darken} The opposite step.
 * @see {@link createShades} Makes a whole set of steps.
 */
export function lighten({
    color,
    amount,
}: LightenArgumentsType): Required<RgbColorType> | undefined {
    return adjustOklch(color, amount, (values) => ({
        ...values,
        lightness: values.lightness + amount,
    }));
}
