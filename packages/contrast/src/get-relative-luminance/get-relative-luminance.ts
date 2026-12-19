import type { ColorInputType } from "../types/color.type.js";
import { readColor } from "../utils/read-color.util.js";
import { relativeLuminance } from "../utils/luminance.util.js";

/**
 * Returns the WCAG 2.2 relative luminance of a color.
 *
 * The result runs from `0` for black to `1` for white and is not rounded. The
 * opacity of the color plays no part, so `transparent` gives `0`. A string that
 * is not a color gives `undefined`. The input is not changed.
 *
 * @example
 * getRelativeLuminance("#ffffff") // 1
 * getRelativeLuminance("black") // 0
 * getRelativeLuminance({ red: 255, green: 0, blue: 0 }) // 0.2126
 * getRelativeLuminance("not a color") // undefined
 * @see {@link parseColor} Reads a color string into channels.
 * @see {@link getContrastRatio} Compares the luminance of two colors.
 */
export function getRelativeLuminance(
    color: ColorInputType,
): number | undefined {
    const channels = readColor(color);

    return channels && relativeLuminance(channels);
}
