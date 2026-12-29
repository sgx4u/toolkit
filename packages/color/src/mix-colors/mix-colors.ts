import type { RgbColorType } from "../types/color.type.js";
import {
    mixMixableColors,
    readMixableColors,
} from "../utils/interpolate-colors.util.js";
import type { MixColorsArgumentsType } from "./mix-colors.type.js";

/**
 * Mixes two or more colors by weight.
 *
 * The default space is OKLCH, so the mix looks halfway and stays vivid, which
 * is not what CSS `color-mix(in srgb, …)` gives; pass `space: "srgb"` for
 * that. As in CSS, lightness and chroma (the channels in `oklab` and `srgb`)
 * count by alpha, but the OKLCH hue turns by weight alone, so even a fully
 * see-through color shifts the hue of the mix. The hue turns the short way
 * around, and a gray has no hue. With three or more colors the hues are mixed
 * one after the other, so the order can matter when they are far apart. The
 * result is inside sRGB and its channels are not rounded to whole numbers. A
 * call with no answer gives `undefined`. The input is not changed.
 *
 * @example
 * formatColor({ color: mixColors({ colors: ["white", "black"] })!, format: "hex" })
 * // "#636363"
 * @example
 * mixColors({ colors: ["red", "blue"], space: "srgb" })
 * // { red: 127.5, green: 0, blue: 127.5, alpha: 1 }
 * @example
 * mixColors({ colors: ["red", "white"], weights: [1, 3] }) // a light pink
 * @see {@link createColorScale} Makes several steps between colors.
 * @see {@link blendColors} Shows a see-through color over a background.
 */
export function mixColors({
    colors,
    weights = colors.map(() => 1),
    space = "oklch",
}: MixColorsArgumentsType): Required<RgbColorType> | undefined {
    if (colors.length === 0 || !isWeightList(weights, colors.length)) {
        return undefined;
    }

    const mixable = readMixableColors(colors, space);

    return mixable && mixMixableColors(mixable, weights, space);
}

/** Tells whether there is one finite weight of 0 or more per color, with a usable sum. */
function isWeightList(weights: readonly number[], length: number): boolean {
    let total = 0;
    for (const weight of weights) {
        if (!(weight >= 0)) return false;
        total += weight;
    }

    return weights.length === length && total > 0 && Number.isFinite(total);
}
