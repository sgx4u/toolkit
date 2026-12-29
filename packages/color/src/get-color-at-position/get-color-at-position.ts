import type { RgbColorType } from "../types/color.type.js";
import { readMixableColors } from "../utils/interpolate-colors.util.js";
import {
    sampleGradient,
    spreadPositions,
} from "../utils/sample-gradient.util.js";
import type { GetColorAtPositionArgumentsType } from "./get-color-at-position.type.js";

/**
 * Returns the color at one place of a gradient, such as a heat map scale.
 *
 * Colors are mixed as `mixColors` mixes them, in OKLCH unless `space` says
 * otherwise; a CSS gradient mixes in sRGB by default, so pass `space: "srgb"`
 * to match one. The result is inside sRGB and its channels are not rounded to
 * whole numbers. A call with no answer gives `undefined`. The input is not
 * changed. To read many places of one scale, make them once with
 * `createColorScale`.
 *
 * @example
 * getColorAtPosition({ stops: ["red", "blue"], position: 0.5, space: "srgb" })
 * // { red: 127.5, green: 0, blue: 127.5, alpha: 1 }
 * @example
 * // A value of 90 on a scale where 0 is cold, 70 warm and 100 hot.
 * getColorAtPosition({
 *     stops: ["blue", "yellow", "red"],
 *     positions: [0, 0.7, 1],
 *     position: 90 / 100,
 * })
 * @see {@link createColorScale} Makes evenly spaced colors of a gradient.
 */
export function getColorAtPosition({
    stops,
    position,
    positions = spreadPositions(stops.length),
    space = "oklch",
}: GetColorAtPositionArgumentsType): Required<RgbColorType> | undefined {
    if (
        stops.length === 0 ||
        Number.isNaN(position) ||
        !isAscending(positions, stops.length)
    ) {
        return undefined;
    }

    const mixable = readMixableColors(stops, space);

    return mixable && sampleGradient(mixable, positions, position, space);
}

/** Tells whether there is one finite position per stop, none smaller than the one before. */
function isAscending(positions: readonly number[], length: number): boolean {
    return (
        positions.length === length &&
        positions.every(
            (position, index) =>
                Number.isFinite(position) &&
                (index === 0 || position >= positions[index - 1]!),
        )
    );
}
