import { getContrastRatio } from "../get-contrast-ratio/get-contrast-ratio.js";
import { wcagThreshold } from "../utils/wcag-threshold.util.js";
import type { MeetsWcagContrastArgumentsType } from "./meets-wcag-contrast.type.js";

/**
 * Tells whether two colors have enough contrast for a WCAG 2.2 level and usage.
 *
 * The contrast ratio is compared with the threshold as it is, without
 * rounding, so a ratio of 4.499 does not meet 4.5. A pair has no answer when a
 * string is not a color or when `background` is not fully opaque, and the call
 * then gives `undefined`. The argument is not changed, and the call does not
 * throw.
 *
 * @returns `true` when the ratio is at least the threshold, `false` when it is
 * lower, and `undefined` when the pair has no ratio.
 * @example
 * meetsWcagContrast({ foreground: "#767676", background: "#ffffff" })
 * // true
 * @example
 * meetsWcagContrast({ foreground: "#777777", background: "#ffffff" })
 * // false
 * @example
 * meetsWcagContrast({ foreground: "#777777", background: "#ffffff", usage: "large-text" })
 * // true
 * @see {@link getContrastRatio} Gives the ratio itself.
 * @see {@link getWcagContrastLevel} Gives the strongest level a pair meets.
 * @see {@link getNearestPassingColor} Finds a color close to one that meets the level.
 * @see {@link getMostReadableColor} Chooses the color with the highest contrast from a list.
 * @see {@link getContrastGrid} Lists the contrast and WCAG level of every pair in two lists.
 */
export function meetsWcagContrast({
    foreground,
    background,
    level,
    usage,
}: MeetsWcagContrastArgumentsType): boolean | undefined {
    const ratio = getContrastRatio({ foreground, background });

    return ratio === undefined
        ? undefined
        : ratio >= wcagThreshold(level, usage);
}
