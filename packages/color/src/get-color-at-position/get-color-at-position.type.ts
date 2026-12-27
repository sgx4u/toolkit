import type { ColorInputType } from "../types/color.type.js";
import type { InterpolationSpaceType } from "../types/interpolation.type.js";

/** The stops of a gradient and the place `getColorAtPosition` reads. */
export type GetColorAtPositionArgumentsType = {
    /**
     * The colors of the gradient, in order. An empty list, or a string that
     * is not a color, leaves the call without an answer.
     */
    stops: readonly ColorInputType[];

    /**
     * Where to read, from 0 (the start) to 1 (the end). A place before the
     * first stop gives the first color, and one past the last stop the last.
     * `NaN` leaves the call without an answer.
     */
    position: number;

    /**
     * Where each stop sits, one number for each stop, in ascending order.
     * Two equal numbers make a hard edge. A list of another length, or out
     * of order, leaves the call without an answer.
     *
     * @defaultValue evenly spaced from 0 to 1
     */
    positions?: readonly number[];

    /**
     * The space to mix in.
     *
     * @defaultValue "oklch"
     */
    space?: InterpolationSpaceType;
};
