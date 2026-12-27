import type { ColorInputType } from "../types/color.type.js";

/** The two colors `getColorDifference` compares. */
export type GetColorDifferenceArgumentsType = {
    /**
     * The first color. A string that is not a color leaves the call without
     * an answer. Alpha plays no part.
     */
    first: ColorInputType;

    /**
     * The second color. A string that is not a color leaves the call without
     * an answer. Alpha plays no part.
     */
    second: ColorInputType;
};
