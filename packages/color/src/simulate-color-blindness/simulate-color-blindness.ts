import type { RgbColorType } from "../types/color.type.js";
import { simulateBlindness } from "../utils/color-blindness.util.js";
import { readColor } from "../utils/read-color.util.js";
import type { SimulateColorBlindnessArgumentsType } from "./simulate-color-blindness.type.js";

/**
 * Returns a color as seen with protanopia, deuteranopia, tritanopia or
 * achromatopsia.
 *
 * Protanopia, deuteranopia and tritanopia use the Machado, Oliveira and
 * Fernandes 2009 matrices on linear sRGB. Achromatopsia moves the color toward
 * the gray of the same WCAG relative luminance. Severity 0 returns the color
 * as read; severity 1 is the full deficiency. The result is a color object
 * with the input alpha, and channels are not rounded to whole numbers. A
 * string that is not a color, or a `severity` of `NaN`, gives `undefined`. The
 * input is not changed.
 *
 * @example
 * simulateColorBlindness({ color: "#ff0000", vision: "protanopia" })
 * // { red: 108.78..., green: 95.02..., blue: 0, alpha: 1 }
 * @example
 * simulateColorBlindness({
 *     color: "rgb(0 0 255 / 50%)",
 *     vision: "deuteranopia",
 *     severity: 0.5,
 * })
 * // blue as a mild deuteranomaly, with alpha 0.5
 * @see {@link parseColor} Reads a color string into channels.
 * @see {@link findConfusableColors} Lists palette pairs that a vision type confuses.
 */
export function simulateColorBlindness({
    color,
    vision,
    severity = 1,
}: SimulateColorBlindnessArgumentsType): Required<RgbColorType> | undefined {
    const channels = readColor(color);
    if (!channels || Number.isNaN(severity)) return undefined;

    return simulateBlindness(channels, vision, severity);
}
