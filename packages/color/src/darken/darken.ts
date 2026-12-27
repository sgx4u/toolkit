import type { RgbColorType } from "../types/color.type.js";
import { adjustOklch } from "../utils/adjust-oklch.util.js";
import type { DarkenArgumentsType } from "./darken.type.js";

/**
 * Makes a color darker by a step of OKLCH lightness.
 *
 * Equal amounts look like equal steps for every hue, unlike HSL lightness.
 * Lightness stops at black.
 *
 * The result is inside sRGB: when the changed color is not, its chroma is
 * lowered as `clampToGamut` does. Alpha is kept, and channels are not rounded
 * to whole numbers. A string that is not a color, or an amount that is not a
 * finite number, gives `undefined`. The input is not changed.
 *
 * @example
 * formatColor({ color: darken({ color: "#336699", amount: 0.1 })!, format: "hex" })
 * // "#14497a"
 * @see {@link lighten} The opposite step.
 * @see {@link createShades} Makes a whole set of steps.
 */
export function darken({
    color,
    amount,
}: DarkenArgumentsType): Required<RgbColorType> | undefined {
    return adjustOklch(color, amount, (values) => ({
        ...values,
        lightness: values.lightness - amount,
    }));
}
