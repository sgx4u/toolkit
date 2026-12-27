import type { ColorInputType, RgbColorType } from "../types/color.type.js";
import { readOklabColor, toSrgbChannels } from "../utils/read-oklab.util.js";

/**
 * Brings a color into sRGB by lowering its chroma, as CSS Color 4 does.
 *
 * Lightness and hue stay close to the color asked for, where clipping each
 * channel, as `parseColor` does, can change both. The chroma is lowered until
 * clipping what is left makes no noticeable difference. A lightness of 1 is
 * white and of 0 black. A color written in sRGB comes back as it is. Alpha is
 * kept, and the channels are not rounded to whole numbers. A string that is
 * not a color gives `undefined`.
 *
 * @example
 * formatColor({ color: clampToGamut("oklch(0.7 0.4 150)")!, format: "hex" })
 * // "#00c248"
 * clampToGamut("nope") // undefined
 * @see {@link isInGamut} Tells whether a color needs it.
 * @see {@link convertColor} Gives the values of the result.
 */
export function clampToGamut(
    color: ColorInputType,
): Required<RgbColorType> | undefined {
    const source = readOklabColor(color);

    return source && { ...toSrgbChannels(source), alpha: source.alpha };
}
