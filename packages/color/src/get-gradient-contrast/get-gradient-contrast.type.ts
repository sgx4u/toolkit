import type { ColorInputType } from "../types/color.type.js";

/** The text color and the gradient stops `getGradientContrast` measures. */
export type GetGradientContrastArgumentsType = {
    /**
     * The text color. One that is partly see-through is first blended over
     * the gradient color at each point. A string that is not a color leaves
     * the call without an answer.
     */
    foreground: ColorInputType;

    /**
     * The gradient's color stops, in order. Positions are not needed: the
     * lowest contrast is the same wherever the stops sit, as long as each
     * segment is drawn. A stop that is partly see-through has no answer,
     * because what shows through it is unknown. A string that is not a
     * color leaves the call without an answer.
     */
    stops: readonly ColorInputType[];
};

/** The lowest WCAG 2.2 contrast of a text color over a gradient, and where it happens. */
export type GradientContrastType = {
    /** The lowest WCAG 2.2 contrast ratio along the gradient, from 1 to 21 and not rounded. */
    ratio: number;

    /**
     * The index of the stop at the start of the segment where the lowest
     * contrast happens. For a single stop this is 0.
     */
    stop: number;

    /**
     * Where on that segment the lowest contrast happens, from 0 at `stop`
     * to 1 at the next stop.
     */
    fraction: number;
};
