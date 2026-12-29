import type { RgbColorType } from "../types/color.type.js";
import type { InterpolationSpaceType } from "../types/interpolation.type.js";
import { mixMixableColors } from "./interpolate-colors.util.js";
import type { MixableColorType } from "./interpolate-colors.util.js";

/** The most colors a list result can hold. */
const colorCountLimit = 10_000;

/** Tells whether a count of colors to make is a whole number from 0 to the limit. */
export function isColorCount(count: number): boolean {
    return Number.isInteger(count) && count >= 0 && count <= colorCountLimit;
}

/**
 * Returns the color at a position of a gradient whose stops sit at
 * ascending positions; a position past an end gives that end.
 */
export function sampleGradient(
    stops: readonly MixableColorType[],
    positions: readonly number[],
    position: number,
    space: InterpolationSpaceType,
): Required<RgbColorType> {
    let after = 0;
    while (after < positions.length && positions[after]! <= position) {
        after += 1;
    }

    if (after === 0 || after === positions.length) {
        return mixMixableColors([stops[Math.max(after - 1, 0)]!], [1], space);
    }

    const start = positions[after - 1]!;
    const fraction = (position - start) / (positions[after]! - start);

    return mixMixableColors(
        [stops[after - 1]!, stops[after]!],
        [1 - fraction, fraction],
        space,
    );
}

/** Returns evenly spaced positions from 0 to 1, one for each stop. */
export function spreadPositions(length: number): number[] {
    return Array.from({ length }, (_, index) =>
        length === 1 ? 0 : index / (length - 1),
    );
}
