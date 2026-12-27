import type { RgbColorType } from "../types/color.type.js";
import { adjustOklch } from "../utils/adjust-oklch.util.js";
import { wrapHue } from "../utils/oklch.util.js";
import type { RotateHueArgumentsType } from "./rotate-hue.type.js";

/**
 * Turns the hue of a color and keeps its lightness.
 *
 * A gray has no hue and stays gray. Some hues cannot be as vivid as others
 * in sRGB, so the chroma may drop.
 *
 * The result is inside sRGB: when the changed color is not, its chroma is
 * lowered as `clampToGamut` does. Alpha is kept, and channels are not rounded
 * to whole numbers. A string that is not a color, or an angle that is not a
 * finite number, gives `undefined`. The input is not changed.
 *
 * @example
 * formatColor({ color: rotateHue({ color: "#336699", degrees: 180 })!, format: "hex" })
 * // "#865815"
 * @see {@link getHarmonyColors} Gives the usual sets of related hues.
 */
export function rotateHue({
    color,
    degrees,
}: RotateHueArgumentsType): Required<RgbColorType> | undefined {
    return adjustOklch(color, degrees, (values) => ({
        ...values,
        hue: wrapHue(values.hue + degrees),
    }));
}
