import type { RgbChannelsType } from "../types/color.type.js";
import {
    contrastRatio,
    readVisiblePair,
} from "../utils/contrast-ratio.util.js";
import { formatHex, toDisplayColor } from "../utils/display-color.util.js";
import { relativeLuminance } from "../utils/luminance.util.js";
import { srgbToOklab } from "../utils/oklab.util.js";
import type { OklabValuesType } from "../utils/oklab.util.js";
import { dropGrayNoise } from "../utils/oklch.util.js";
import type { CreateContrastScaleArgumentsType } from "./create-contrast-scale.type.js";

const black: RgbChannelsType = { red: 0, green: 0, blue: 0 };
const white: RgbChannelsType = { red: 255, green: 255, blue: 255 };

/** Bisections that settle the lightness whose shade is nearest the background. */
const lightnessStepCount = 24;

/** Lightness steps along the path; about sixteen per 8-bit step. */
const pathStepCount = 4096;

/** An 8-bit shade on the lightness path, with its contrast on the background. */
type ShadeType = {
    color: RgbChannelsType;
    contrast: number;
};

/**
 * Returns shades of a color that reach given WCAG 2.2 contrast ratios on a
 * background.
 *
 * Each result is a lowercase `#rrggbb`, in the order of `ratios`. The shade
 * keeps the hue of `color` and changes OKLCH lightness, lowering chroma only to
 * stay displayable in sRGB, as in `getNearestPassingColor`. A see-through
 * `color` is first blended over the background. Every shade moves away from the
 * background in one direction: darker when black has at least as much contrast
 * on the background as white does, otherwise lighter. The path is read at 4,096
 * even steps of lightness, about sixteen for each 8-bit step, and every shade
 * is kept, because contrast can dip along a saturated color where it meets the
 * edge of sRGB. The result is the shade of that walk whose contrast is at least
 * the ratio and closest to it, the nearest to the background on a tie, so the
 * returned color itself meets the ratio. A ratio below 1 or above 21, or a
 * ratio that direction cannot reach, gives `undefined` at that place. An
 * unusable color or background, or a background that is not fully opaque, gives
 * `undefined` for the whole call. An empty `ratios` list gives an empty list.
 * The input is not changed.
 *
 * @returns The shades, or `undefined` when the call has no answer.
 * @example
 * createContrastScale({ color: "#336699", background: "white", ratios: [3, 4.5, 7] })
 * // ["#6499cf", "#477aae", "#285b8e"]
 * @example
 * createContrastScale({ color: "#336699", background: "black", ratios: [4.5, 7] })
 * // ["#4478ac", "#6599cf"]
 * @example
 * createContrastScale({ color: "red", background: "white", ratios: [4.5, 22] })
 * // ["#ee0000", undefined]
 * @example
 * createContrastScale({ color: "nope", background: "white", ratios: [4.5] }) // undefined
 * @see {@link getContrastRatio} Measures the contrast each shade must reach.
 * @see {@link getNearestPassingColor} Finds one nearby color that meets a WCAG level.
 */
export function createContrastScale({
    color,
    background,
    ratios,
}: CreateContrastScaleArgumentsType): (string | undefined)[] | undefined {
    const pair = readVisiblePair({ foreground: color, background });
    if (!pair) return undefined;

    const source = dropGrayNoise(srgbToOklab(pair.foreground));
    const darker =
        contrastRatio(black, pair.background) >=
        contrastRatio(white, pair.background);
    const origin = {
        ...source,
        lightness: lightnessNearestBackground(source, pair.background),
    };
    const shades = listShades(origin, darker ? 0 : 1, pair.background);

    return ratios.map((ratio) => {
        if (ratio < 1) return undefined;

        let chosen: ShadeType | undefined;
        for (const shade of shades) {
            if (
                shade.contrast >= ratio &&
                (chosen === undefined || shade.contrast < chosen.contrast)
            ) {
                chosen = shade;
            }
        }

        return chosen && formatHex(chosen.color);
    });
}

/**
 * Returns the OKLCH lightness, at the hue and chroma of `color`, whose shade
 * is nearest the background in WCAG luminance.
 */
function lightnessNearestBackground(
    color: OklabValuesType,
    background: RgbChannelsType,
): number {
    const target = relativeLuminance(background);
    let low = 0;
    let high = 1;
    for (let step = 0; step < lightnessStepCount; step += 1) {
        const middle = (low + high) / 2;
        const luminance = relativeLuminance(
            toDisplayColor({ ...color, lightness: middle }),
        );
        if (luminance < target) low = middle;
        else high = middle;
    }

    const lowLuminance = relativeLuminance(
        toDisplayColor({ ...color, lightness: low }),
    );
    const highLuminance = relativeLuminance(
        toDisplayColor({ ...color, lightness: high }),
    );

    return Math.abs(lowLuminance - target) <= Math.abs(highLuminance - target)
        ? low
        : high;
}

/**
 * Lists the 8-bit shades from `origin` to a lightness end, nearest the origin
 * first. Contrast does not always rise along the path, because gamut mapping
 * and rounding can make it dip, so every shade is kept rather than bisected.
 */
function listShades(
    origin: OklabValuesType,
    endLightness: number,
    background: RgbChannelsType,
): ShadeType[] {
    const shades: ShadeType[] = [];
    let previous: RgbChannelsType | undefined;
    for (let step = 0; step <= pathStepCount; step += 1) {
        const color = toDisplayColor({
            ...origin,
            lightness:
                origin.lightness +
                (step / pathStepCount) * (endLightness - origin.lightness),
        });
        if (
            previous !== undefined &&
            previous.red === color.red &&
            previous.green === color.green &&
            previous.blue === color.blue
        ) {
            continue;
        }

        previous = color;
        shades.push({ color, contrast: contrastRatio(color, background) });
    }

    return shades;
}
