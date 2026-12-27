import type { RgbColorType } from "../types/color.type.js";
import { adjustOklch } from "../utils/adjust-oklch.util.js";
import type { DesaturateArgumentsType } from "./desaturate.type.js";

/**
 * Makes a color more muted by a step of OKLCH chroma.
 *
 * Lightness and hue are kept. Chroma stops at 0, which is the gray of the
 * same perceived lightness.
 *
 * The result is inside sRGB: when the changed color is not, its chroma is
 * lowered as `clampToGamut` does. Alpha is kept, and channels are not rounded
 * to whole numbers. A string that is not a color, or an amount that is not a
 * finite number, gives `undefined`. The input is not changed.
 *
 * @example
 * formatColor({ color: desaturate({ color: "#336699", amount: 1 })!, format: "hex" })
 * // "#636363"
 * @see {@link saturate} The opposite step.
 */
export function desaturate({
    color,
    amount,
}: DesaturateArgumentsType): Required<RgbColorType> | undefined {
    return adjustOklch(color, amount, (values) => ({
        ...values,
        chroma: values.chroma === 0 ? 0 : Math.max(values.chroma - amount, 0),
    }));
}
