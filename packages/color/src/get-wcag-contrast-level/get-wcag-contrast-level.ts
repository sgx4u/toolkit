import { getContrastRatio } from "../get-contrast-ratio/get-contrast-ratio.js";
import type { WcagContrastRatingType } from "../types/wcag-contrast.type.js";
import { wcagRating } from "../utils/wcag-threshold.util.js";
import type { GetWcagContrastLevelArgumentsType } from "./get-wcag-contrast-level.type.js";

/**
 * Gives the strongest WCAG 2.2 level the contrast of two colors meets for a
 * usage.
 *
 * The contrast ratio is compared with each threshold as it is, without
 * rounding. A pair has no answer when a string is not a color or when
 * `background` is not fully opaque, and the call then gives `undefined`. The
 * argument is not changed, and the call does not throw.
 *
 * @returns `"AAA"` when the ratio meets the enhanced threshold, `"AA"` when it
 * meets only the minimum, `"fail"` when it is below the minimum, and
 * `undefined` when the pair has no ratio.
 * @example
 * getWcagContrastLevel({ foreground: "#000000", background: "#ffffff" })
 * // "AAA"
 * @example
 * getWcagContrastLevel({ foreground: "#767676", background: "#ffffff" })
 * // "AA"
 * @example
 * getWcagContrastLevel({ foreground: "#959595", background: "#ffffff" })
 * // "fail"
 * @see {@link meetsWcagContrast} Tells whether a pair meets one level.
 * @see {@link getContrastRatio} Gives the ratio itself.
 * @see {@link getContrastGrid} Lists the contrast and WCAG level of every pair in two lists.
 */
export function getWcagContrastLevel({
    foreground,
    background,
    usage,
}: GetWcagContrastLevelArgumentsType): WcagContrastRatingType | undefined {
    const ratio = getContrastRatio({ foreground, background });

    return ratio === undefined ? undefined : wcagRating(ratio, usage);
}
