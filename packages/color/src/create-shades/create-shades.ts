import type { ColorInputType, RgbColorType } from "../types/color.type.js";
import { mapOklabToSrgb } from "../utils/gamut.util.js";
import { fromOklch, toOklch } from "../utils/oklch.util.js";
import { readOklabColor, toSrgbChannels } from "../utils/read-oklab.util.js";
import type { ColorShadesType, ShadeStepType } from "./create-shades.type.js";

/**
 * The step, OKLCH lightness and chroma of each shade, taken from the blue of
 * Tailwind CSS v4, MIT, © Tailwind Labs, Inc.
 */
const shadeProfile: readonly (readonly [ShadeStepType, number, number])[] = [
    [50, 0.97, 0.014],
    [100, 0.932, 0.032],
    [200, 0.882, 0.059],
    [300, 0.809, 0.105],
    [400, 0.707, 0.165],
    [500, 0.623, 0.214],
    [600, 0.546, 0.245],
    [700, 0.488, 0.243],
    [800, 0.424, 0.199],
    [900, 0.379, 0.146],
    [950, 0.282, 0.091],
];

/** The most a shade's chroma exceeds the chroma of the color, as a factor. */
const chromaGrowthLimit = 1.25;

/**
 * Returns the eleven shades, 50 to 950, of one color, as design systems use.
 *
 * The color itself is the step whose lightness is nearest its own. The other
 * steps have fixed OKLCH lightness and the hue of the color, so two sets line
 * up step by step and each step is darker than the one before. Their chroma
 * falls off toward white and black, but is at most 1.25 times that of the
 * color, so a muted color gives muted shades, and a pale color keeps that
 * capped chroma on the darker steps. Every shade is inside sRGB, keeps the
 * alpha, and is not rounded to whole numbers. A string that is not a color
 * gives `undefined`.
 *
 * @example
 * formatColor({ color: createShades("#336699")![50], format: "hex" })
 * // "#f2f5f9"
 * @see {@link createColorScale} Makes a scale between colors of your own.
 */
export function createShades(
    color: ColorInputType,
): ColorShadesType | undefined {
    const source = readOklabColor(color);
    if (source === undefined) return undefined;

    const base = toOklch(source);
    const nearest = findNearestStep(base.lightness);
    const entries = shadeProfile.map(
        ([step, lightness, chroma]): [
            ShadeStepType,
            Required<RgbColorType>,
        ] => {
            const channels =
                step === nearest[0]
                    ? toSrgbChannels(source)
                    : mapOklabToSrgb(
                          fromOklch({
                              lightness,
                              chroma:
                                  base.chroma *
                                  Math.min(
                                      chroma / nearest[2],
                                      chromaGrowthLimit,
                                  ),
                              hue: base.hue,
                          }),
                      );

            return [step, { ...channels, alpha: source.alpha }];
        },
    );

    return Object.fromEntries(entries) as ColorShadesType;
}

/** Returns the shade whose lightness is nearest a lightness. */
function findNearestStep(
    lightness: number,
): readonly [ShadeStepType, number, number] {
    return shadeProfile.reduce((nearest, shade) =>
        Math.abs(shade[1] - lightness) < Math.abs(nearest[1] - lightness)
            ? shade
            : nearest,
    );
}
