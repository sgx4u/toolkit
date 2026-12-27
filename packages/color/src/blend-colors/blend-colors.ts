import type { RgbColorType } from "../types/color.type.js";
import { readColor } from "../utils/read-color.util.js";
import type { BlendColorsArgumentsType } from "./blend-colors.type.js";

/**
 * Returns the solid color that a see-through color shows as over a background.
 *
 * Each channel is mixed in sRGB by the alpha of the foreground, as a browser
 * paints it, and is not rounded to whole numbers. The result is a color object
 * with an alpha of 1, and every function of the package takes it as a color, so
 * a see-through surface can be blended before `getContrastRatio` measures a
 * text on it. For several layers, blend the lowest one first and pass each
 * result as the next background. A string that is not a color, or a background
 * that is not fully opaque, gives `undefined`. The input is not changed.
 *
 * @example
 * blendColors({ foreground: "rgb(0 0 0 / 50%)", background: "white" })
 * // { red: 127.5, green: 127.5, blue: 127.5, alpha: 1 }
 * @see {@link parseColor} Reads a color string into channels.
 * @see {@link mixColors} Mixes colors by weight.
 */
export function blendColors({
    foreground,
    background,
}: BlendColorsArgumentsType): Required<RgbColorType> | undefined {
    const top = readColor(foreground);
    const bottom = readColor(background);
    if (!top || !bottom || bottom.alpha < 1) return undefined;

    const blend = (over: number, under: number): number =>
        over * top.alpha + under * (1 - top.alpha);

    return {
        red: blend(top.red, bottom.red),
        green: blend(top.green, bottom.green),
        blue: blend(top.blue, bottom.blue),
        alpha: 1,
    };
}
