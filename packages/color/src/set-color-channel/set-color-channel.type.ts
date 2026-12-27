import type { ColorInputType } from "../types/color.type.js";
import type {
    ColorSpaceType,
    ColorSpaceValuesType,
} from "../types/color-space.type.js";

/**
 * The color `setColorChannel` changes, the channel and its value. `channel`
 * is one of the fields of the values of `space`.
 */
export type SetColorChannelArgumentsType = {
    [Space in ColorSpaceType]: {
        /**
         * The color to change. A string that is not a color leaves the call
         * without an answer.
         */
        color: ColorInputType;

        /** The space of the channel: `"rgb"`, `"hsl"`, `"hsv"`, `"oklab"` or `"oklch"`. */
        space: Space;

        /** The channel to set, such as `"lightness"` or `"alpha"`. */
        channel: keyof ColorSpaceValuesType[Space];

        /**
         * The value, on the scale `convertColor` gives for the channel. A
         * hue wraps, and a value past the range of another channel counts as
         * the nearest end.
         */
        value: number;
    };
}[ColorSpaceType];
