import type { ColorInputType } from "../types/color.type.js";

/** The two colors `blendColors` lays over each other. */
export type BlendColorsArgumentsType = {
    /** The color drawn on top. It may be partly see-through. A string that is not a color leaves the call without an answer. */
    foreground: ColorInputType;
    /** The color behind `foreground`. It has to be fully opaque; otherwise the call has no answer. */
    background: ColorInputType;
};
