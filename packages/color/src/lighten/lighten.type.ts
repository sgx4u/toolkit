import type { ColorInputType } from "../types/color.type.js";

/** The color `lighten` changes, and by how much. */
export type LightenArgumentsType = {
    /**
     * The color to change. A string that is not a color leaves the call
     * without an answer.
     */
    color: ColorInputType;

    /**
     * How much OKLCH lightness to add, on a scale from 0 (black) to 1
     * (white). 0.1 is a clear step. A negative amount darkens.
     */
    amount: number;
};
