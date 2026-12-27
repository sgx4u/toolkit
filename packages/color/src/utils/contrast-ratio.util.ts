import { blendColors } from "../blend-colors/blend-colors.js";
import type { RgbChannelsType } from "../types/color.type.js";
import type { ColorPairType } from "../types/color-pair.type.js";
import { relativeLuminance } from "./luminance.util.js";
import { readColor } from "./read-color.util.js";

/** A pair of colors read into channels: an opaque background, and the foreground as it shows over it. */
export type VisiblePairType = {
    foreground: RgbChannelsType;
    background: RgbChannelsType;
};

/**
 * Reads a pair of color arguments, with a see-through foreground blended over
 * the background. Returns `undefined` when a string is not a color or the
 * background is not fully opaque.
 */
export function readVisiblePair(
    pair: ColorPairType,
): VisiblePairType | undefined {
    const background = readColor(pair.background);
    if (!background) return undefined;

    const foreground = blendColors({ foreground: pair.foreground, background });

    return foreground && { foreground, background };
}

/** Returns the WCAG 2.2 contrast ratio of two opaque colors, from 1 to 21 and not rounded. */
export function contrastRatio(
    first: RgbChannelsType,
    second: RgbChannelsType,
): number {
    return luminanceContrast(
        relativeLuminance(first),
        relativeLuminance(second),
    );
}

/** Returns the WCAG 2.2 contrast ratio of two relative luminances. */
export function luminanceContrast(first: number, second: number): number {
    return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}
