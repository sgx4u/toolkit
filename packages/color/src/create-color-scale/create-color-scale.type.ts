import type { ColorInputType } from "../types/color.type.js";
import type { InterpolationSpaceType } from "../types/interpolation.type.js";

/** The stops of a scale and the number of colors `createColorScale` takes from it. */
export type CreateColorScaleArgumentsType = {
    /**
     * The colors the scale passes through, in order, evenly spaced. An empty
     * list, or a string that is not a color, leaves the call without an
     * answer.
     */
    stops: readonly ColorInputType[];

    /**
     * How many colors to make: a whole number from 0 to 10,000. Any other
     * value leaves the call without an answer.
     */
    count: number;

    /**
     * The space to mix in.
     *
     * @defaultValue "oklch"
     */
    space?: InterpolationSpaceType;
};
