import type { RgbChannelsType } from "../types/color.type.js";
import { oklabToLinearSrgb, oklabToSrgb, srgbToOklab } from "./oklab.util.js";
import type { OklabValuesType } from "./oklab.util.js";
import { fromOklch, toOklch } from "./oklch.util.js";

/**
 * How far linear light may leave 0 to 1 and still count as inside sRGB. It
 * covers the rounding of a written color, such as the 5 decimals of
 * `formatColor`, and is under half of one 8-bit step.
 */
const gamutTolerance = 1e-4;

/** The CSS Color 4 just noticeable difference in OKLab, and the search precision. */
const noticeableDifference = 0.02;
const searchPrecision = 0.0001;

/** No color of sRGB comes near this chroma; a larger one is cut to it, so the search stays finite. */
const chromaLimit = 4;

/** Tells whether an OKLab color is inside sRGB, within a tolerance in linear light. */
export function isOklabInGamut(
    color: OklabValuesType,
    tolerance: number = gamutTolerance,
): boolean {
    return oklabToLinearSrgb(color).every(
        (light) => light >= -tolerance && light <= 1 + tolerance,
    );
}

/**
 * Brings an OKLab color into sRGB with the CSS Color 4 gamut mapping: the
 * chroma is lowered at the same lightness and hue until clipping the rest is
 * not noticeable. A lightness of 1 or more is white, and of 0 or less black.
 */
export function mapOklabToSrgb(color: OklabValuesType): RgbChannelsType {
    if (color.lightness >= 1) return { red: 255, green: 255, blue: 255 };
    if (color.lightness <= 0) return { red: 0, green: 0, blue: 0 };
    if (isOklabInGamut(color)) return dropDrift(oklabToSrgb(color));

    const origin = toOklch(color);
    const chroma = Math.min(origin.chroma, chromaLimit);
    let current = fromOklch({ ...origin, chroma });
    let clipped = oklabToSrgb(current);
    if (measureDifference(clipped, current) < noticeableDifference) {
        return clipped;
    }

    let low = 0;
    let high = chroma;
    let isLowInGamut = true;
    while (high - low > searchPrecision) {
        const middle = (low + high) / 2;
        current = fromOklch({ ...origin, chroma: middle });
        if (isLowInGamut && isOklabInGamut(current)) {
            low = middle;
            continue;
        }

        clipped = oklabToSrgb(current);
        const difference = measureDifference(clipped, current);
        if (difference >= noticeableDifference) {
            high = middle;
        } else if (noticeableDifference - difference < searchPrecision) {
            return clipped;
        } else {
            isLowInGamut = false;
            low = middle;
        }
    }

    return clipped;
}

/**
 * Rounds channels to 4 decimals, past what a color can show. The OKLab
 * matrices have about 5 exact decimals, so a gray would come back with
 * channels that differ, and one of them could then round to another whole
 * number.
 */
function dropDrift({ red, green, blue }: RgbChannelsType): RgbChannelsType {
    const clean = (channel: number): number => Math.round(channel * 1e4) / 1e4;

    return { red: clean(red), green: clean(green), blue: clean(blue) };
}

/** Returns the OKLab distance between sRGB channels and an OKLab color. */
function measureDifference(
    rgb: RgbChannelsType,
    color: OklabValuesType,
): number {
    const other = srgbToOklab(rgb);

    return Math.hypot(
        other.lightness - color.lightness,
        other.a - color.a,
        other.b - color.b,
    );
}
