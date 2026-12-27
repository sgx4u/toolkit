import type { ColorInputType } from "../types/color.type.js";
import type { ColorSpaceType } from "../types/color-space.type.js";

/** The color `convertColor` reads, and the color space it writes it in. */
export type ConvertColorArgumentsType<Space extends ColorSpaceType> = {
    /**
     * The color to convert. A string is read as `parseColor` reads it, but
     * an `oklch()` or `oklab()` color outside sRGB is not clipped. A string
     * that is not a color leaves the call without an answer.
     */
    color: ColorInputType;

    /** The space to convert to: `"rgb"`, `"hsl"`, `"hsv"`, `"oklab"` or `"oklch"`. */
    space: Space;
};
