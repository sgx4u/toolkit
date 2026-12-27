import type { ColorBlindnessType } from "../simulate-color-blindness/simulate-color-blindness.type.js";
import type { ColorInputType } from "../types/color.type.js";

/**
 * A vision `findConfusableColors` can compare under: normal vision, or one
 * of the deficiencies `simulateColorBlindness` applies.
 */
export type PaletteVisionType = "normal" | ColorBlindnessType;

/** The palette to scan, the difference threshold, and the vision types. */
export type FindConfusableColorsArgumentsType = {
    /**
     * The palette, as a list of colors. Each pair is named by its indexes
     * in this list. A string that is not a color leaves the call without an
     * answer.
     */
    colors: readonly ColorInputType[];

    /**
     * The CIEDE2000 difference under which a pair is listed. A value of
     * about 1 is a just-noticeable difference under controlled viewing; 10
     * is a difference that is still easy to confuse when the colors are not
     * placed side by side. `NaN` leaves the call without an answer.
     *
     * @defaultValue 10
     */
    threshold?: number;

    /**
     * The vision types to compare under. Each pair is listed once per type
     * that finds it confusable.
     *
     * @defaultValue ["normal", "protanopia", "deuteranopia", "tritanopia", "achromatopsia"]
     */
    visions?: readonly PaletteVisionType[];
};

/** One pair of a palette that a vision type finds confusable. */
export type ConfusableColorPairType = {
    /** The first color, as it was passed. */
    first: ColorInputType;

    /** The second color, as it was passed. */
    second: ColorInputType;

    /** The index of `first` in `colors`. */
    firstIndex: number;

    /** The index of `second` in `colors`. */
    secondIndex: number;

    /** The vision type under which the pair is confusable. */
    vision: PaletteVisionType;

    /** The CIEDE2000 difference of the pair under that vision, not rounded. */
    difference: number;
};
