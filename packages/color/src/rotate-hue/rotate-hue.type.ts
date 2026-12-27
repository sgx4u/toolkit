import type { ColorInputType } from "../types/color.type.js";

/** The color `rotateHue` changes, and by how much. */
export type RotateHueArgumentsType = {
    /**
     * The color to change. A string that is not a color leaves the call
     * without an answer.
     */
    color: ColorInputType;

    /**
     * How far to turn the OKLCH hue, in degrees. A negative value turns the
     * other way, and a value past 360 wraps.
     */
    degrees: number;
};
