import type { ColorPairType, RgbColorType } from "../types/color.type.js";
import { relativeLuminance } from "./luminance.util.js";
import { readColor } from "./read-color.util.js";

/** A pair of colors read into channels: an opaque background, and the foreground as it shows over it. */
export type VisiblePairType = {
    foreground: RgbColorType;
    background: RgbColorType;
};

/**
 * Returns the WCAG 2.2 contrast ratio of a pair of color arguments, or
 * `undefined` when the pair has no answer.
 */
export function readContrastRatio(pair: ColorPairType): number | undefined {
    const visible = readVisiblePair(pair);

    return visible && contrastRatio(visible.foreground, visible.background);
}

/**
 * Reads a pair of color arguments, with a see-through foreground blended over
 * the background. Returns `undefined` when a string is not a color or the
 * background is not fully opaque.
 */
export function readVisiblePair(
    pair: ColorPairType,
): VisiblePairType | undefined {
    const foreground = readColor(pair.foreground);
    const background = readColor(pair.background);
    if (!foreground || !background || background.alpha < 1) return undefined;

    const { alpha } = foreground;
    const blend = (top: number, bottom: number): number =>
        top * alpha + bottom * (1 - alpha);

    return {
        foreground: {
            red: blend(foreground.red, background.red),
            green: blend(foreground.green, background.green),
            blue: blend(foreground.blue, background.blue),
        },
        background,
    };
}

/** Returns the WCAG 2.2 contrast ratio of two opaque colors, from 1 to 21 and not rounded. */
export function contrastRatio(
    first: RgbColorType,
    second: RgbColorType,
): number {
    const firstLuminance = relativeLuminance(first);
    const secondLuminance = relativeLuminance(second);

    return (
        (Math.max(firstLuminance, secondLuminance) + 0.05) /
        (Math.min(firstLuminance, secondLuminance) + 0.05)
    );
}
