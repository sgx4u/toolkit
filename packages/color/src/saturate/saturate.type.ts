import type { ColorInputType } from "../types/color.type.js";

/** The color `saturate` changes, and by how much. */
export type SaturateArgumentsType = {
    /**
     * The color to change. A string that is not a color leaves the call
     * without an answer.
     */
    color: ColorInputType;

    /**
     * How much OKLCH chroma to add. sRGB colors reach about 0.32, so 0.05 is
     * a clear step. A negative amount desaturates.
     */
    amount: number;
};
