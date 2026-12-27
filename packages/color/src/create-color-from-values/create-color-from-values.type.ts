import type {
    ColorSpaceType,
    ColorSpaceValuesType,
} from "../types/color-space.type.js";

/** The color space and the values `createColorFromValues` makes a color from. */
export type CreateColorFromValuesArgumentsType<Space extends ColorSpaceType> = {
    /** The space of the values: `"rgb"`, `"hsl"`, `"hsv"`, `"oklab"` or `"oklch"`. */
    space: Space;

    /**
     * The channels of `space`, on the scales `convertColor` gives. A hue
     * wraps, and a value past the range of another channel counts as the
     * nearest end. `alpha` may be left out, and is then 1. A channel that is
     * not a finite number leaves the call without an answer.
     */
    values: Omit<ColorSpaceValuesType[Space], "alpha"> & { alpha?: number };
};
