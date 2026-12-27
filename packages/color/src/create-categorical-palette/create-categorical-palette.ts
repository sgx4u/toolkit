import type { RgbColorType } from "../types/color.type.js";
import { mapOklabToSrgb } from "../utils/gamut.util.js";
import { fromOklch, wrapHue } from "../utils/oklch.util.js";
import { isColorCount } from "../utils/sample-gradient.util.js";
import type { CreateCategoricalPaletteArgumentsType } from "./create-categorical-palette.type.js";

/** The golden angle in degrees, which spreads any number of hues apart. */
const goldenAngle = 137.507764;

/**
 * Colors whose pairs all differ by 15 or more in CIEDE2000, for normal
 * vision, protanopia, deuteranopia and tritanopia, each with a contrast of at
 * least 3:1 on white and on black. The order keeps the first few far apart.
 */
const colorBlindSafeColors: readonly (readonly [number, number, number])[] = [
    [105, 15, 255],
    [180, 15, 0],
    [0, 165, 150],
    [165, 150, 0],
    [30, 120, 90],
    [165, 120, 255],
    [240, 60, 120],
    [165, 30, 120],
];

/**
 * Returns clearly different colors, for chart series.
 *
 * By default the colors have equal lightness. Each hue is the golden angle past
 * the one before, so a larger palette starts with the same colors as a smaller
 * one, and a series keeps its color when more are added. Equal lightness keeps
 * one series from standing out. About eight colors are easy to tell apart; past
 * that, neighbors in hue get close. Equal lightness is also hard for
 * color-blind eyes.
 *
 * With `colorBlindSafe` the colors are the first `count` of a fixed list of
 * eight that differ in lightness as well as hue. Every pair of them passes
 * `findConfusableColors` at its default threshold for normal vision,
 * protanopia, deuteranopia and tritanopia, and each has a contrast of at
 * least 3:1 on white and on black. Achromatopsia is not covered, so label
 * series by more than color where it matters. A count above 8 gives
 * `undefined`.
 *
 * Every color is inside sRGB and opaque, and its channels are not rounded to
 * whole numbers. A count of 0 gives an empty list. An unusable count, or an
 * option that is not a finite number, gives `undefined`.
 *
 * @example
 * createCategoricalPalette({ count: 3 })
 *     ?.map((color) => formatColor({ color, format: "hex" }))
 * // ["#3a93e6", "#db665a", "#00ab78"]
 * @example
 * createCategoricalPalette({ count: 3, colorBlindSafe: true })
 *     ?.map((color) => formatColor({ color, format: "hex" }))
 * // ["#690fff", "#b40f00", "#00a596"]
 * @see {@link findConfusableColors} Checks a palette for color blindness.
 * @see {@link getHarmonyColors} Gives hues related to one color.
 */
export function createCategoricalPalette({
    count,
    lightness = 0.65,
    chroma = 0.15,
    hue = 250,
    colorBlindSafe = false,
}: CreateCategoricalPaletteArgumentsType):
    Required<RgbColorType>[] | undefined {
    if (!isColorCount(count) || !Number.isFinite(lightness + chroma + hue)) {
        return undefined;
    }
    if (colorBlindSafe) return takeColorBlindSafe(count);

    return Array.from({ length: count }, (_, index) => ({
        ...mapOklabToSrgb(
            fromOklch({
                lightness,
                chroma: Math.max(chroma, 0),
                hue: wrapHue(hue + index * goldenAngle),
            }),
        ),
        alpha: 1,
    }));
}

/** Copies the first `count` color-blind safe colors, or gives `undefined` past the end of the list. */
function takeColorBlindSafe(
    count: number,
): Required<RgbColorType>[] | undefined {
    if (count > colorBlindSafeColors.length) return undefined;

    return colorBlindSafeColors
        .slice(0, count)
        .map(([red, green, blue]) => ({ red, green, blue, alpha: 1 }));
}
