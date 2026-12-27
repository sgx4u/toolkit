import type { RgbColorType } from "../types/color.type.js";
import { adjustOklch } from "../utils/adjust-oklch.util.js";
import type { SaturateArgumentsType } from "./saturate.type.js";

/**
 * Makes a color more vivid by a step of OKLCH chroma.
 *
 * Lightness and hue are kept. A gray has no hue and stays gray.
 *
 * The result is inside sRGB: when the changed color is not, its chroma is
 * lowered as `clampToGamut` does. Alpha is kept, and channels are not rounded
 * to whole numbers. A string that is not a color, or an amount that is not a
 * finite number, gives `undefined`. The input is not changed.
 *
 * @example
 * formatColor({ color: saturate({ color: "#557799", amount: 0.05 })!, format: "hex" })
 * // "#3678b4"
 * @see {@link desaturate} The opposite step.
 */
export function saturate({
    color,
    amount,
}: SaturateArgumentsType): Required<RgbColorType> | undefined {
    return adjustOklch(color, amount, (values) => ({
        ...values,
        chroma: values.chroma === 0 ? 0 : Math.max(values.chroma + amount, 0),
    }));
}
