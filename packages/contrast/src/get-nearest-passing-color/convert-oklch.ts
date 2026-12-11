import type { RgbColor } from "../parse-color/parse-color.type.js";
import { linearizeSrgbChannel } from "../utils/relative-luminance.util.js";

/**
 * Chroma below this is numerical noise from the OKLab matrices.
 *
 * A neutral gray would otherwise keep a tiny chroma and a meaningless hue,
 * so a later lightness change would tint it.
 */
const neutralChromaLimit = 1e-6;

/** Lets a channel that is on the gamut boundary survive float error. */
const gamutEpsilon = 1e-6;

/** Enough bisections to get chroma under the gamut epsilon. */
const chromaSearchStepCount = 24;

/**
 * Linear sRGB to cone responses, before the cube root.
 *
 * All four tables are Björn Ottosson's published OKLab matrices.
 */
const linearSrgbToCone = {
    long: [0.4122214708, 0.5363325363, 0.0514459929],
    medium: [0.2119034982, 0.6806995451, 0.1073969566],
    short: [0.0883024619, 0.2817188376, 0.6299787005],
} as const;

/** Cube-root cone responses to OKLab. */
const coneToOklab = {
    lightness: [0.2104542553, 0.793617785, -0.0040720468],
    greenRed: [1.9779984951, -2.428592205, 0.4505937099],
    blueYellow: [0.0259040371, 0.7827717662, -0.808675766],
} as const;

/** OKLab to cube-root cone responses. The lightness coefficient is always 1. */
const oklabToCone = {
    greenRed: [0.3963377774, 0.2158037573],
    mediumGreenRed: [-0.1055613458, -0.0638541728],
    shortGreenRed: [-0.0894841775, -1.291485548],
} as const;

/** Cubed cone responses to linear sRGB. */
const coneToLinearSrgb = {
    red: [4.0767416621, -3.3077115913, 0.2309699292],
    green: [-1.2684380046, 2.6097574011, -0.3413193965],
    blue: [-0.0041960863, -0.7034186147, 1.707614701],
} as const;

const encodedSrgbThreshold = 0.0031308;
const encodedSrgbSlope = 12.92;
const encodedSrgbScale = 1.055;
const encodedSrgbGamma = 1 / 2.4;
const encodedSrgbOffset = 0.055;

export type OklchColor = {
    lightness: number;
    chroma: number;
    hue: number;
};

/** Converts an sRGB color to OKLCH. Lightness is clamped to 0–1. */
export function oklchFromSrgb(color: RgbColor): OklchColor {
    const red = linearizeSrgbChannel(color.red);
    const green = linearizeSrgbChannel(color.green);
    const blue = linearizeSrgbChannel(color.blue);
    const longCone = Math.cbrt(
        dotProduct(linearSrgbToCone.long, red, green, blue),
    );
    const mediumCone = Math.cbrt(
        dotProduct(linearSrgbToCone.medium, red, green, blue),
    );
    const shortCone = Math.cbrt(
        dotProduct(linearSrgbToCone.short, red, green, blue),
    );
    const greenRed = dotProduct(
        coneToOklab.greenRed,
        longCone,
        mediumCone,
        shortCone,
    );
    const blueYellow = dotProduct(
        coneToOklab.blueYellow,
        longCone,
        mediumCone,
        shortCone,
    );
    const chroma = Math.hypot(greenRed, blueYellow);
    let hue = (Math.atan2(blueYellow, greenRed) * 180) / Math.PI;
    if (hue < 0) hue += 360;

    return {
        lightness: clampUnitInterval(
            dotProduct(coneToOklab.lightness, longCone, mediumCone, shortCone),
        ),
        chroma: chroma < neutralChromaLimit ? 0 : chroma,
        hue,
    };
}

/**
 * Converts OKLCH to 8-bit sRGB.
 *
 * Chroma is reduced at constant lightness and hue until the color is inside
 * the sRGB gamut. This is not the CSS Color 4 gamut mapping, which also clips
 * a color that is close to the gamut, so its result can differ slightly.
 */
export function srgbFromOklch(color: OklchColor): RgbColor & { alpha: number } {
    const chroma = chromaInsideGamut(color);
    const [red, green, blue] = linearSrgbFromOklch({ ...color, chroma });
    return {
        red: encodeSrgbChannel(red),
        green: encodeSrgbChannel(green),
        blue: encodeSrgbChannel(blue),
        alpha: 1,
    };
}

function chromaInsideGamut(color: OklchColor): number {
    if (isInsideSrgbGamut(color)) return color.chroma;

    let low = 0;
    let high = Math.max(color.chroma, 0);
    let chosen = 0;
    for (let step = 0; step < chromaSearchStepCount; step += 1) {
        const midpoint = (low + high) / 2;
        if (isInsideSrgbGamut({ ...color, chroma: midpoint })) {
            chosen = midpoint;
            low = midpoint;
        } else {
            high = midpoint;
        }
    }

    return chosen;
}

function encodeSrgbChannel(linear: number): number {
    const clamped = clampUnitInterval(linear);
    const encoded =
        clamped <= encodedSrgbThreshold
            ? clamped * encodedSrgbSlope
            : encodedSrgbScale * clamped ** encodedSrgbGamma -
              encodedSrgbOffset;

    return Math.round(encoded * 255);
}

function clampUnitInterval(value: number): number {
    if (value < 0) return 0;
    if (value > 1) return 1;
    return value;
}

function isInsideSrgbGamut(color: OklchColor): boolean {
    const [red, green, blue] = linearSrgbFromOklch(color);
    return (
        red >= -gamutEpsilon &&
        green >= -gamutEpsilon &&
        blue >= -gamutEpsilon &&
        red <= 1 + gamutEpsilon &&
        green <= 1 + gamutEpsilon &&
        blue <= 1 + gamutEpsilon
    );
}

function linearSrgbFromOklch(
    color: OklchColor,
): readonly [number, number, number] {
    const hueRadians = (color.hue * Math.PI) / 180;
    const greenRed = color.chroma * Math.cos(hueRadians);
    const blueYellow = color.chroma * Math.sin(hueRadians);
    const longCone =
        color.lightness +
        oklabToCone.greenRed[0] * greenRed +
        oklabToCone.greenRed[1] * blueYellow;
    const mediumCone =
        color.lightness +
        oklabToCone.mediumGreenRed[0] * greenRed +
        oklabToCone.mediumGreenRed[1] * blueYellow;
    const shortCone =
        color.lightness +
        oklabToCone.shortGreenRed[0] * greenRed +
        oklabToCone.shortGreenRed[1] * blueYellow;
    const longResponse = longCone ** 3;
    const mediumResponse = mediumCone ** 3;
    const shortResponse = shortCone ** 3;

    return [
        dotProduct(
            coneToLinearSrgb.red,
            longResponse,
            mediumResponse,
            shortResponse,
        ),
        dotProduct(
            coneToLinearSrgb.green,
            longResponse,
            mediumResponse,
            shortResponse,
        ),
        dotProduct(
            coneToLinearSrgb.blue,
            longResponse,
            mediumResponse,
            shortResponse,
        ),
    ];
}

function dotProduct(
    coefficients: readonly [number, number, number],
    first: number,
    second: number,
    third: number,
): number {
    return (
        coefficients[0] * first +
        coefficients[1] * second +
        coefficients[2] * third
    );
}
