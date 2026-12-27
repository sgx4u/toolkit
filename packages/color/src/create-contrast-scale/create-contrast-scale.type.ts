import type { ColorInputType } from "../types/color.type.js";

/** The color, the background and the contrast ratios `createContrastScale` builds shades for. */
export type CreateContrastScaleArgumentsType = {
    /**
     * The color whose hue the shades keep. A see-through color is first
     * blended over `background`. A string that is not a color leaves the
     * call without an answer.
     */
    color: ColorInputType;

    /**
     * The color behind the shades. One that is partly see-through has no
     * answer, because what shows through it is unknown.
     */
    background: ColorInputType;

    /**
     * The WCAG 2.2 contrast ratios the shades should reach, in the order the
     * result follows. A ratio below 1 or above 21 has no shade.
     */
    ratios: readonly number[];
};
