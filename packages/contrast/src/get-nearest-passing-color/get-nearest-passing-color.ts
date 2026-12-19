import type { RgbColorType } from "../types/color.type.js";
import {
    contrastRatio,
    readVisiblePair,
} from "../utils/contrast-ratio.util.js";
import {
    oklabToLinearSrgb,
    oklabToSrgb,
    srgbToOklab,
} from "../utils/oklab.util.js";
import { wcagThreshold } from "../utils/wcag-threshold.util.js";
import type { GetNearestPassingColorArgumentsType } from "./get-nearest-passing-color.type.js";

/** Chroma below this is rounding noise, so the color is a neutral gray. */
const neutralChromaLimit = 1e-6;

/** The slack that lets a color on the edge of sRGB count as inside it. */
const gamutTolerance = 1e-6;

/** Bisections of the lightness move and of the chroma; enough to settle an 8-bit color. */
const bisectionStepCount = 24;

/** A color as OKLCH, with the hue as a unit direction on the green-red and blue-yellow plane. */
type OklchType = {
    lightness: number;
    chroma: number;
    directionA: number;
    directionB: number;
};

/** A passing color, and how far its lightness is from the foreground's. */
type CandidateType = {
    color: RgbColorType;
    lightnessChange: number;
};

/**
 * Returns the color nearest to a foreground whose contrast on a background
 * meets a WCAG 2.2 threshold.
 *
 * The result is a lowercase `#rrggbb`. A foreground that already passes comes
 * back as its own `#rrggbb`, after a see-through foreground is blended over
 * the background. Otherwise the result is the passing color with the smallest
 * change in OKLCH lightness, found by searching toward black and toward white.
 * The hue is kept, and the chroma is kept too, lowered only as far as the
 * color needs to stay displayable in sRGB. A neutral gray stays neutral. The
 * returned color itself, as 8-bit channels, meets the threshold. When both
 * directions pass with the same lightness change, the lighter color wins.
 *
 * The result is `undefined` when a string is not a color, when the background
 * is not fully opaque, or when neither black nor white reaches the threshold,
 * as with a mid-gray background at `AAA`. The input is not changed.
 *
 * @example
 * getNearestPassingColor({ foreground: "red", background: "white" }) // "#ee0000"
 * getNearestPassingColor({ foreground: "#c8c8c8", background: "white", level: "AAA" }) // "#595959"
 * getNearestPassingColor({ foreground: "#202020", background: "black" }) // "#757575"
 * getNearestPassingColor({ foreground: "black", background: "white" }) // "#000000"
 * getNearestPassingColor({ foreground: "#808080", background: "#808080", level: "AAA" }) // undefined
 * @see {@link parseColor} Reads a color string into channels.
 * @see {@link getRelativeLuminance} Gives the luminance of a color.
 * @see {@link getContrastRatio} Gives the contrast ratio of a pair.
 * @see {@link meetsWcagContrast} Checks a pair against a WCAG level.
 * @see {@link getWcagContrastLevel} Names the highest WCAG level a pair meets.
 */
export function getNearestPassingColor({
    foreground,
    background,
    level,
    usage,
}: GetNearestPassingColorArgumentsType): string | undefined {
    const pair = readVisiblePair({ foreground, background });
    if (!pair) return undefined;

    const threshold = wcagThreshold(level, usage);
    const passes = (color: RgbColorType): boolean =>
        contrastRatio(color, pair.background) >= threshold;

    const rounded = roundColor(pair.foreground);
    if (passes(rounded)) return formatHex(rounded);

    const origin = readOklch(pair.foreground);
    const towardBlack = searchLightness(origin, 0, passes);
    const towardWhite = searchLightness(origin, 1, passes);

    return formatHex(chooseNearer(towardBlack, towardWhite)?.color);
}

/** Rounds each channel to a whole number from 0 to 255. */
function roundColor(color: RgbColorType): RgbColorType {
    return {
        red: Math.round(color.red),
        green: Math.round(color.green),
        blue: Math.round(color.blue),
    };
}

/** Writes 8-bit channels as a lowercase `#rrggbb`, or gives `undefined` for no color. */
function formatHex(color: RgbColorType | undefined): string | undefined {
    if (!color) return undefined;

    return `#${[color.red, color.green, color.blue]
        .map((channel) => channel.toString(16).padStart(2, "0"))
        .join("")}`;
}

/** Reads the OKLCH lightness and chroma of a color and the direction of its hue; a neutral gray gets no chroma. */
function readOklch(color: RgbColorType): OklchType {
    const { lightness, a, b } = srgbToOklab(color);
    const chroma = Math.hypot(a, b);
    if (chroma < neutralChromaLimit) {
        return { lightness, chroma: 0, directionA: 0, directionB: 0 };
    }

    return {
        lightness,
        chroma,
        directionA: a / chroma,
        directionB: b / chroma,
    };
}

/**
 * Finds the passing color nearest to the origin on the way to a lightness end,
 * or `undefined` when that end does not pass.
 */
function searchLightness(
    origin: OklchType,
    endLightness: number,
    passes: (color: RgbColorType) => boolean,
): CandidateType | undefined {
    const colorAt = (fraction: number): RgbColorType =>
        toDisplayColor({
            ...origin,
            lightness:
                origin.lightness + fraction * (endLightness - origin.lightness),
        });

    // A lower fraction is nearer the origin; the end is the last place to pass.
    let passingFraction = 1;
    let passingColor = colorAt(1);
    if (!passes(passingColor)) return undefined;

    let failingFraction = 0;
    for (let step = 0; step < bisectionStepCount; step += 1) {
        const fraction = (failingFraction + passingFraction) / 2;
        const color = colorAt(fraction);
        if (passes(color)) {
            passingFraction = fraction;
            passingColor = color;
        } else {
            failingFraction = fraction;
        }
    }

    // Measured on the color that is returned: two 8-bit colors can be in the
    // other order than the two points of the search they were rounded from.
    return {
        color: passingColor,
        lightnessChange: Math.abs(
            srgbToOklab(passingColor).lightness - origin.lightness,
        ),
    };
}

/** Picks the candidate with the smaller lightness change; the lighter one on a tie. */
function chooseNearer(
    towardBlack: CandidateType | undefined,
    towardWhite: CandidateType | undefined,
): CandidateType | undefined {
    if (!towardBlack || !towardWhite) return towardBlack ?? towardWhite;

    return towardBlack.lightnessChange < towardWhite.lightnessChange
        ? towardBlack
        : towardWhite;
}

/** Turns an OKLCH color into 8-bit sRGB channels, lowering the chroma only as far as the color needs to be inside sRGB. */
function toDisplayColor(color: OklchType): RgbColorType {
    const chroma = chromaInsideGamut(color);

    return roundColor(
        oklabToSrgb({
            lightness: color.lightness,
            a: chroma * color.directionA,
            b: chroma * color.directionB,
        }),
    );
}

/** Returns the chroma of a color, or the largest smaller chroma, at the same lightness and hue, that is inside sRGB. */
function chromaInsideGamut(color: OklchType): number {
    if (isInsideGamut(color, color.chroma)) return color.chroma;

    let inside = 0;
    let outside = color.chroma;
    for (let step = 0; step < bisectionStepCount; step += 1) {
        const middle = (inside + outside) / 2;
        if (isInsideGamut(color, middle)) inside = middle;
        else outside = middle;
    }

    return inside;
}

/** Tells whether a color with the given chroma is inside sRGB, within a small tolerance. */
function isInsideGamut(color: OklchType, chroma: number): boolean {
    return oklabToLinearSrgb({
        lightness: color.lightness,
        a: chroma * color.directionA,
        b: chroma * color.directionB,
    }).every(
        (light) => light >= -gamutTolerance && light <= 1 + gamutTolerance,
    );
}
