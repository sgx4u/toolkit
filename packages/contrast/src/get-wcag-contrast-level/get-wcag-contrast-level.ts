import type { GetWcagContrastLevelArgumentsType } from "./get-wcag-contrast-level.type.js";
import type { WcagContrastRatingType } from "../types/wcag-contrast.type.js";
import { contrastRatio } from "../utils/contrast-ratio.util.js";
import {
    assertOptionsObject,
    readColorPair,
} from "../utils/read-color.util.js";
import { readContrastUsage } from "../utils/read-wcag-options.util.js";
import { wcagContrastThreshold } from "../utils/wcag-contrast-threshold.util.js";

/**
 * Returns the strongest WCAG 2.2 contrast level a foreground and background meet.
 *
 * Non-text uses 3:1 for both levels, so a passing non-text pair is `"AAA"`.
 *
 * @returns `"fail"` when the ratio is below AA, or `undefined` when a color is unrecognized or the background is translucent.
 * @throws {TypeError} When the argument is not a non-array object, a color has the wrong type, or `usage` is not a known value.
 * @example
 * getWcagContrastLevel({ foreground: "black", background: "white" }); // "AAA"
 */
export function getWcagContrastLevel(
    options: GetWcagContrastLevelArgumentsType,
): WcagContrastRatingType | undefined {
    assertOptionsObject(options, "getWcagContrastLevel");

    const usage = readContrastUsage(options.usage, "getWcagContrastLevel");
    const colors = readColorPair(options, "getWcagContrastLevel");
    if (colors === undefined) return undefined;

    const ratio = contrastRatio(colors.foreground, colors.background);
    if (ratio === undefined) return undefined;
    if (ratio >= wcagContrastThreshold("AAA", usage)) return "AAA";
    if (ratio >= wcagContrastThreshold("AA", usage)) return "AA";

    return "fail";
}
