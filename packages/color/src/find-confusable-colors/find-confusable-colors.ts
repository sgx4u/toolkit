import { ciede2000 } from "../utils/ciede2000.util.js";
import { simulateBlindness } from "../utils/color-blindness.util.js";
import { srgbToLab } from "../utils/lab.util.js";
import { readColors } from "../utils/read-color.util.js";
import type {
    ConfusableColorPairType,
    FindConfusableColorsArgumentsType,
    PaletteVisionType,
} from "./find-confusable-colors.type.js";

const defaultVisions: readonly PaletteVisionType[] = [
    "normal",
    "protanopia",
    "deuteranopia",
    "tritanopia",
    "achromatopsia",
];

/**
 * Lists the pairs of a palette whose CIEDE2000 difference is under a
 * threshold, for normal vision and for simulated color blindness.
 *
 * Each unordered pair is compared once. A pair is listed when its difference is
 * strictly under `threshold`. Rows follow the vision types in the order given,
 * and for each type the pairs in index order, the lower index first. The result
 * is `undefined` when any string is not a color, or when `threshold` is `NaN`.
 * An empty palette, or a palette of one color, gives an empty list. Alpha plays
 * no part, as for `getColorDifference`. The input is not changed.
 *
 * Every pair is compared, so a palette of n colors costs n(n − 1)/2
 * comparisons per vision type.
 *
 * @returns The confusable pairs, or `undefined` when a color cannot be read or
 * `threshold` is `NaN`.
 * @example
 * findConfusableColors({ colors: ["#ff0000", "#fe0000", "#0000ff"] })
 * // the two reds, for each vision type that still sees them as close
 * @example
 * findConfusableColors({
 *     colors: ["red", "green"],
 *     visions: ["deuteranopia"],
 *     threshold: 20,
 * })
 * @see {@link getColorDifference} Gives the CIEDE2000 difference of one pair.
 * @see {@link simulateColorBlindness} Gives one color as a vision type sees it.
 * @see {@link createCategoricalPalette} Makes a palette for chart series.
 */
export function findConfusableColors({
    colors,
    threshold = 10,
    visions = defaultVisions,
}: FindConfusableColorsArgumentsType): ConfusableColorPairType[] | undefined {
    const parsed = readColors(colors);
    if (!parsed || Number.isNaN(threshold)) return undefined;

    const pairs: ConfusableColorPairType[] = [];
    for (const vision of visions) {
        // Converted once per color, not once per pair.
        const seen = parsed.map(({ input, channels }) => ({
            input,
            lab: srgbToLab(
                vision === "normal"
                    ? channels
                    : simulateBlindness(channels, vision, 1),
            ),
        }));
        for (const [firstIndex, first] of seen.entries()) {
            for (
                let secondIndex = firstIndex + 1;
                secondIndex < seen.length;
                secondIndex += 1
            ) {
                const second = seen[secondIndex]!;
                const difference = ciede2000(first.lab, second.lab);
                if (difference < threshold) {
                    pairs.push({
                        first: first.input,
                        second: second.input,
                        firstIndex,
                        secondIndex,
                        vision,
                        difference,
                    });
                }
            }
        }
    }

    return pairs;
}
