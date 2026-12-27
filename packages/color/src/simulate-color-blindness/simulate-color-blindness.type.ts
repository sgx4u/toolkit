import type { ColorInputType } from "../types/color.type.js";

/**
 * A color vision deficiency `simulateColorBlindness` can apply.
 * `"protanopia"`, `"deuteranopia"` and `"tritanopia"` are the three
 * dichromacies. `"achromatopsia"` is seeing no color, only lightness.
 */
export type ColorBlindnessType =
    "protanopia" | "deuteranopia" | "tritanopia" | "achromatopsia";

/** The color to simulate, the vision type, and the severity. */
export type SimulateColorBlindnessArgumentsType = {
    /**
     * The color to simulate. A string that is not a color leaves the call
     * without an answer. Alpha is kept.
     */
    color: ColorInputType;

    /**
     * The vision to simulate: `"protanopia"`, `"deuteranopia"`,
     * `"tritanopia"` or `"achromatopsia"`.
     */
    vision: ColorBlindnessType;

    /**
     * How strong the deficiency is, from 0 (the color as given) to 1 (full
     * dichromacy, or full gray for `"achromatopsia"`). A value between two
     * published Machado steps uses the linear blend of those two matrices. A
     * value outside 0 to 1 is read as the nearer end. `NaN` leaves the call
     * without an answer.
     *
     * @defaultValue 1
     */
    severity?: number;
};
