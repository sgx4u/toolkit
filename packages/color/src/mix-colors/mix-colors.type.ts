import type { ColorInputType } from "../types/color.type.js";
import type { InterpolationSpaceType } from "../types/interpolation.type.js";

/** The colors `mixColors` mixes, how much of each, and where. */
export type MixColorsArgumentsType = {
    /**
     * The colors to mix, usually two. An empty list, or a string that is not
     * a color, leaves the call without an answer.
     */
    colors: readonly ColorInputType[];

    /**
     * How much of each color, in the order of `colors`. Only their ratio
     * counts, so `[3, 1]` and `[75, 25]` are the same. Each is 0 or more and
     * their sum is above 0, and the list is as long as `colors`; otherwise
     * the call has no answer.
     *
     * @defaultValue equal weights
     */
    weights?: readonly number[];

    /**
     * The space to mix in.
     *
     * @defaultValue "oklch"
     */
    space?: InterpolationSpaceType;
};
