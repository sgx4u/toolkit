import type { RgbColorType } from "../types/color.type.js";
import { readMixableColors } from "../utils/interpolate-colors.util.js";
import {
    isColorCount,
    sampleGradient,
    spreadPositions,
} from "../utils/sample-gradient.util.js";
import type { CreateColorScaleArgumentsType } from "./create-color-scale.type.js";

/**
 * Returns evenly spaced colors along two or more stops.
 *
 * The first color is the first stop and the last is the last stop. A count of
 * 1 gives the first stop, and 0 an empty list. Colors are mixed as `mixColors`
 * mixes them, in OKLCH unless `space` says otherwise, so the steps look even.
 * Every color is inside sRGB, with channels not rounded to whole numbers. A
 * call with no answer gives `undefined`. The input is not changed.
 *
 * @example
 * createColorScale({ stops: ["white", "black"], count: 3 })
 *     ?.map((color) => formatColor({ color, format: "hex" }))
 * // ["#ffffff", "#636363", "#000000"]
 * @see {@link getColorAtPosition} Gives one color of a scale.
 * @see {@link createShades} Makes the steps of one color.
 */
export function createColorScale({
    stops,
    count,
    space = "oklch",
}: CreateColorScaleArgumentsType): Required<RgbColorType>[] | undefined {
    if (stops.length === 0 || !isColorCount(count)) return undefined;
    const mixable = readMixableColors(stops, space);
    if (mixable === undefined) return undefined;

    const positions = spreadPositions(mixable.length);

    return spreadPositions(count).map((position) =>
        sampleGradient(mixable, positions, position, space),
    );
}
