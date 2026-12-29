import type { RgbChannelsType } from "../types/color.type.js";
import {
    contrastRatio,
    readVisiblePair,
} from "../utils/contrast-ratio.util.js";
import {
    formatHex,
    roundColor,
    toDisplayColor,
} from "../utils/display-color.util.js";
import { srgbToOklab } from "../utils/oklab.util.js";
import type { OklabValuesType } from "../utils/oklab.util.js";
import { dropGrayNoise } from "../utils/oklch.util.js";
import { wcagThreshold } from "../utils/wcag-threshold.util.js";
import type { GetNearestPassingColorArgumentsType } from "./get-nearest-passing-color.type.js";

/** Halvings of the lightness move; enough to settle an 8-bit color. */
const lightnessStepCount = 24;

/** A passing color, and how far its lightness is from the origin's. */
type LightnessCandidateType = {
    color: RgbChannelsType;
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
 * The search halves the lightness range, so it takes contrast to rise all the
 * way. Along a saturated color, such as a strong blue on bright green, contrast
 * can dip, and a passing color about 0.01 of lightness nearer can be missed.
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
 * @see {@link getRelativeLuminance} Gives the luminance of a color.
 * @see {@link getContrastRatio} Gives the contrast ratio of a pair.
 * @see {@link meetsWcagContrast} Checks a pair against a WCAG level.
 * @see {@link getWcagContrastLevel} Names the highest WCAG level a pair meets.
 * @see {@link getMostReadableColor} Chooses among colors you give it instead of changing one.
 * @see {@link createContrastScale} Builds a ramp of shades at given contrast ratios.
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
    const passes = (color: RgbChannelsType): boolean =>
        contrastRatio(color, pair.background) >= threshold;

    const rounded = roundColor(pair.foreground);
    if (passes(rounded)) return formatHex(rounded);

    const origin = dropGrayNoise(srgbToOklab(pair.foreground));
    const towardBlack = searchLightness(origin, 0, passes);
    const towardWhite = searchLightness(origin, 1, passes);

    const nearest = chooseNearer(towardBlack, towardWhite);

    return nearest && formatHex(nearest.color);
}

/**
 * Finds the passing color nearest to the origin on the way to a lightness end,
 * or `undefined` when that end does not pass.
 */
function searchLightness(
    origin: OklabValuesType,
    endLightness: number,
    passes: (color: RgbChannelsType) => boolean,
): LightnessCandidateType | undefined {
    // The end is the last place to pass; the search moves back to the origin.
    let passing = endLightness;
    let color = toDisplayColor({ ...origin, lightness: endLightness });
    if (!passes(color)) return undefined;

    let failing = origin.lightness;
    for (let step = 0; step < lightnessStepCount; step += 1) {
        const lightness = (failing + passing) / 2;
        const middleColor = toDisplayColor({ ...origin, lightness });
        if (passes(middleColor)) {
            passing = lightness;
            color = middleColor;
        } else {
            failing = lightness;
        }
    }

    // Measured on the color that is returned: two 8-bit colors can be in the
    // other order than the two points of the search they were rounded from.
    return {
        color,
        lightnessChange: Math.abs(
            srgbToOklab(color).lightness - origin.lightness,
        ),
    };
}

/** Picks the candidate with the smaller lightness change; the lighter one on a tie. */
function chooseNearer(
    towardBlack: LightnessCandidateType | undefined,
    towardWhite: LightnessCandidateType | undefined,
): LightnessCandidateType | undefined {
    if (!towardBlack || !towardWhite) return towardBlack ?? towardWhite;

    return towardBlack.lightnessChange < towardWhite.lightnessChange
        ? towardBlack
        : towardWhite;
}
