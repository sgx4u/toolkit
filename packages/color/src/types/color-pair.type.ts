import type { ColorInputType } from "./color.type.js";

/** The two colors a contrast function compares. */
export type ColorPairType = {
    /**
     * The color drawn on top, such as the text. One that is partly
     * see-through is first blended over `background`.
     */
    foreground: ColorInputType;

    /**
     * The color behind `foreground`. One that is partly see-through has no
     * answer, because what shows through it is unknown.
     */
    background: ColorInputType;
};
