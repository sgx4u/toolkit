import type { ColorPairType } from "../types/color-pair.type.js";
import {
    contrastRatio,
    readVisiblePair,
} from "../utils/contrast-ratio.util.js";

/**
 * Returns the WCAG 2.2 contrast ratio of a foreground color on a background
 * color.
 *
 * The result runs from `1` for equal colors to `21` for black and white and
 * is not rounded. Two fully opaque colors give the same ratio when they swap
 * places; a see-through color has a ratio only as the foreground. It is
 * `undefined` when a string is not a color or when the background is not fully
 * opaque. The input is not changed.
 *
 * @example
 * getContrastRatio({ foreground: "black", background: "white" }) // 21
 * getContrastRatio({ foreground: "#767676", background: "#fff" }) // 4.54...
 * getContrastRatio({ foreground: "rgba(0, 0, 0, 0.5)", background: "white" }) // 3.97...
 * getContrastRatio({ foreground: "red", background: "#ffffff80" }) // undefined
 * @see {@link getRelativeLuminance} Gives the luminance each color brings to the ratio.
 * @see {@link meetsWcagContrast} Checks a pair against a WCAG level.
 * @see {@link getWcagContrastLevel} Names the highest WCAG level a pair meets.
 * @see {@link getNearestPassingColor} Finds a nearby color that passes.
 * @see {@link getMostReadableColor} Chooses the color with the highest ratio from a list.
 * @see {@link getContrastGrid} Lists the contrast of every pair in two lists.
 * @see {@link getGradientContrast} Gives the lowest ratio of text on a gradient.
 * @see {@link createContrastScale} Builds shades that reach given ratios.
 */
export function getContrastRatio(pair: ColorPairType): number | undefined {
    const visible = readVisiblePair(pair);

    return visible && contrastRatio(visible.foreground, visible.background);
}
