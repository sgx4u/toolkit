import type { ColorInputType } from "../types/color.type.js";

/** The color `desaturate` changes, and by how much. */
export type DesaturateArgumentsType = {
    /**
     * The color to change. A string that is not a color leaves the call
     * without an answer.
     */
    color: ColorInputType;

    /**
     * How much OKLCH chroma to take away. sRGB colors reach about 0.32, so 1
     * always gives a gray. A negative amount saturates.
     */
    amount: number;
};
