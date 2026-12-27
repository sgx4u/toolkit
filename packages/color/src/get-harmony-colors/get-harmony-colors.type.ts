import type { ColorInputType } from "../types/color.type.js";

/** A color harmony: a set of hues at fixed angles from one color. */
export type ColorHarmonyType =
    | "complementary"
    | "analogous"
    | "triadic"
    | "split-complementary"
    | "tetradic";

/** The color `getHarmonyColors` starts from, and the harmony. */
export type GetHarmonyColorsArgumentsType = {
    /**
     * The color the others are related to. A string that is not a color
     * leaves the call without an answer.
     */
    color: ColorInputType;

    /**
     * The angles to add to the hue of `color`: `"complementary"` 180;
     * `"analogous"` -30 and 30; `"triadic"` 120 and 240;
     * `"split-complementary"` 150 and 210; `"tetradic"` 90, 180 and 270.
     */
    harmony: ColorHarmonyType;
};
