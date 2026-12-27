import { blendColors } from "../blend-colors/blend-colors.js";
import { contrastRatio } from "../utils/contrast-ratio.util.js";
import { readColors } from "../utils/read-color.util.js";
import { wcagRating } from "../utils/wcag-threshold.util.js";
import type {
    ContrastGridPairType,
    GetContrastGridArgumentsType,
} from "./get-contrast-grid.type.js";

/**
 * Lists the WCAG 2.2 contrast of every foreground on every background.
 *
 * The result is a flat list, one row per ordered pair, easy to render as a
 * table. Each row holds the two colors as they were passed, the contrast
 * ratio and the strongest WCAG 2.2 level that ratio meets for `usage`. Rows
 * follow the backgrounds in the order given, and for each background the
 * foregrounds in the order given. A color on itself is included. Each color
 * is read once. The result is `undefined` when any string is not a color, and
 * when any background is not fully opaque. Otherwise an empty list on either
 * side gives an empty result. The input is not changed.
 *
 * @returns The pairs, or `undefined` when the grid has no answer.
 * @example
 * getContrastGrid({ foregrounds: ["black", "white"], backgrounds: ["white"] })
 * // [{ foreground: "black", background: "white", ratio: 21, level: "AAA" }, ...]
 * @example
 * getContrastGrid({
 *     foregrounds: ["#767676"],
 *     backgrounds: ["#ffffff"],
 *     usage: "large-text",
 * })
 * // [{ foreground: "#767676", background: "#ffffff", ratio: 4.54..., level: "AAA" }]
 * @example
 * getContrastGrid({ foregrounds: ["nope"], backgrounds: ["white"] }) // undefined
 * @see {@link getContrastRatio} Gives the ratio of one pair.
 * @see {@link getWcagContrastLevel} Names the highest WCAG level one pair meets.
 * @see {@link meetsWcagContrast} Checks one pair against a WCAG level.
 */
export function getContrastGrid({
    foregrounds,
    backgrounds,
    usage,
}: GetContrastGridArgumentsType): ContrastGridPairType[] | undefined {
    const parsedForegrounds = readColors(foregrounds);
    const parsedBackgrounds = readColors(backgrounds);
    if (!parsedForegrounds || !parsedBackgrounds) return undefined;
    if (parsedBackgrounds.some(({ channels }) => channels.alpha < 1)) {
        return undefined;
    }

    const pairs: ContrastGridPairType[] = [];
    for (const background of parsedBackgrounds) {
        for (const foreground of parsedForegrounds) {
            const visible = blendColors({
                foreground: foreground.channels,
                background: background.channels,
            })!;
            const ratio = contrastRatio(visible, background.channels);
            pairs.push({
                foreground: foreground.input,
                background: background.input,
                ratio,
                level: wcagRating(ratio, usage),
            });
        }
    }

    return pairs;
}
