import { blendColors } from "../blend-colors/blend-colors.js";
import type { RgbColorType } from "../types/color.type.js";
import {
    contrastRatio,
    luminanceContrast,
} from "../utils/contrast-ratio.util.js";
import { relativeLuminance } from "../utils/luminance.util.js";
import { readColor } from "../utils/read-color.util.js";
import type {
    GetGradientContrastArgumentsType,
    GradientContrastType,
} from "./get-gradient-contrast.type.js";

/** Search steps, enough to settle a fraction of a gradient segment. */
const searchStepCount = 40;

/** Stretches of a segment searched one by one for a see-through text. */
const stretchCount = 64;

/** A lowest contrast on one segment, with the fraction along that segment. */
type SegmentMinimumType = {
    ratio: number;
    fraction: number;
};

/**
 * Returns the lowest WCAG 2.2 contrast of a text color over a gradient.
 *
 * The gradient interpolates in sRGB, in a straight line between each pair of
 * neighbouring stops. That is what CSS paints for stops written as hex,
 * `rgb()`, `hsl()` or a name when the gradient names no color space. A
 * gradient with an `oklch()` or `oklab()` stop, or one that says `in oklab` or
 * `in oklch`, runs through other colors, so its lowest contrast can be lower.
 * Stop positions are not needed: the lowest contrast is the same
 * wherever the stops sit, as long as each segment is drawn. On each segment
 * the search finds the true minimum, including a point inside the segment
 * where the text luminance is crossed and the contrast is 1. A see-through
 * foreground is blended over the gradient color at each point. The result
 * is `undefined` when there is no stop, when a string is not a color, or
 * when a stop is not fully opaque. The input is not changed.
 *
 * @returns The lowest ratio and where it happens, or `undefined` when the
 * gradient has no answer.
 * @example
 * getGradientContrast({ foreground: "black", stops: ["white", "white"] })
 * // { ratio: 21, stop: 0, fraction: 0 }
 * @example
 * getGradientContrast({
 *     foreground: "#777777",
 *     stops: ["#000000", "#ffffff"],
 * })
 * // { ratio: 1, stop: 0, fraction: 0.466... }
 * @see {@link getContrastRatio} Gives the ratio of text on one background.
 * @see {@link meetsWcagContrast} Checks one pair against a WCAG level.
 */
export function getGradientContrast({
    foreground,
    stops,
}: GetGradientContrastArgumentsType): GradientContrastType | undefined {
    const text = readColor(foreground);
    if (!text || stops.length === 0) return undefined;

    const parsed: Required<RgbColorType>[] = [];
    for (const stop of stops) {
        const channels = readColor(stop);
        if (!channels || channels.alpha < 1) return undefined;
        parsed.push(channels);
    }

    let best: GradientContrastType = {
        ratio: Number.POSITIVE_INFINITY,
        stop: 0,
        fraction: 0,
    };
    // A single stop is a segment that starts and ends on it.
    for (let stop = 0; stop < Math.max(parsed.length - 1, 1); stop += 1) {
        const start = parsed[stop]!;
        const end = parsed[stop + 1] ?? start;
        const found =
            text.alpha === 1
                ? lowestOpaqueOnSegment(text, start, end)
                : lowestSeeThroughOnSegment(text, start, end);
        if (found.ratio < best.ratio) {
            best = { ratio: found.ratio, stop, fraction: found.fraction };
        }
    }

    return best;
}

/**
 * Finds the lowest contrast of an opaque text on a segment from the
 * background luminance: that luminance is convex along an sRGB blend, so its
 * range runs from its minimum to the brighter end.
 */
function lowestOpaqueOnSegment(
    text: RgbColorType,
    start: RgbColorType,
    end: RgbColorType,
): SegmentMinimumType {
    const textLuminance = relativeLuminance(text);
    const luminanceAt = (fraction: number): number =>
        relativeLuminance(interpolate(start, end, fraction));
    const brightest = luminanceAt(0) >= luminanceAt(1) ? 0 : 1;
    const darkest = findDarkest(luminanceAt);

    let fraction: number;
    if (textLuminance > luminanceAt(brightest)) fraction = brightest;
    else if (textLuminance < luminanceAt(darkest)) fraction = darkest;
    else {
        return {
            ratio: 1,
            fraction: findCrossing(luminanceAt, textLuminance, darkest),
        };
    }

    return {
        ratio: luminanceContrast(textLuminance, luminanceAt(fraction)),
        fraction,
    };
}

/**
 * Finds the lowest contrast of a see-through text, whose visible color
 * changes with the gradient. The contrast can have several low points, so
 * each short stretch is searched on its own.
 */
function lowestSeeThroughOnSegment(
    text: Required<RgbColorType>,
    start: RgbColorType,
    end: RgbColorType,
): SegmentMinimumType {
    const contrastAt = (fraction: number): number => {
        const background = interpolate(start, end, fraction);

        return contrastRatio(
            blendColors({ foreground: text, background })!,
            background,
        );
    };

    let best = { ratio: contrastAt(0), fraction: 0 };
    for (let stretch = 0; stretch < stretchCount; stretch += 1) {
        const left = stretch / stretchCount;
        const right = (stretch + 1) / stretchCount;
        for (const fraction of [findLowest(contrastAt, left, right), right]) {
            const ratio = contrastAt(fraction);
            if (ratio < best.ratio) best = { ratio, fraction };
        }
    }

    return best;
}

/** Returns the sRGB color a straight blend reaches at `fraction`. */
function interpolate(
    start: RgbColorType,
    end: RgbColorType,
    fraction: number,
): RgbColorType {
    return {
        red: start.red + (end.red - start.red) * fraction,
        green: start.green + (end.green - start.green) * fraction,
        blue: start.blue + (end.blue - start.blue) * fraction,
    };
}

/** Finds the fraction of the lowest luminance on a segment, an exact end when it is there. */
function findDarkest(luminanceAt: (fraction: number) => number): number {
    const inside = findLowest(luminanceAt, 0, 1);
    const end = luminanceAt(0) <= luminanceAt(1) ? 0 : 1;

    return luminanceAt(end) <= luminanceAt(inside) ? end : inside;
}

/**
 * Finds a fraction where the background luminance equals the text luminance.
 * A convex luminance crosses that value at most once on each side of its
 * darkest point.
 */
function findCrossing(
    luminanceAt: (fraction: number) => number,
    textLuminance: number,
    darkest: number,
): number {
    if (luminanceAt(0) === textLuminance) return 0;
    if (luminanceAt(1) === textLuminance) return 1;

    let brighter = luminanceAt(0) > textLuminance ? 0 : 1;
    let darker = darkest;
    for (let step = 0; step < searchStepCount; step += 1) {
        const middle = (brighter + darker) / 2;
        if (luminanceAt(middle) > textLuminance) brighter = middle;
        else darker = middle;
    }

    return (brighter + darker) / 2;
}

/** Finds the fraction of the lowest value on a stretch with one low point, by ternary search. */
function findLowest(
    valueAt: (fraction: number) => number,
    left: number,
    right: number,
): number {
    let low = left;
    let high = right;
    for (let step = 0; step < searchStepCount; step += 1) {
        const first = low + (high - low) / 3;
        const second = high - (high - low) / 3;
        if (valueAt(first) < valueAt(second)) high = second;
        else low = first;
    }

    return (low + high) / 2;
}
