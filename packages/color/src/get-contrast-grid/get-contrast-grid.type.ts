import type { ColorInputType } from "../types/color.type.js";
import type {
    WcagContrastRatingType,
    WcagContrastUsageType,
} from "../types/wcag-contrast.type.js";

/** The two color lists `getContrastGrid` compares, and the usage of each pair. */
export type GetContrastGridArgumentsType = {
    /**
     * The colors drawn on top, such as the text. One that is partly
     * see-through is first blended over each background. A string that is
     * not a color leaves the grid without an answer.
     */
    foregrounds: readonly ColorInputType[];

    /**
     * The colors behind the foregrounds. One that is partly see-through has
     * no answer, because what shows through it is unknown. A string that is
     * not a color leaves the grid without an answer.
     */
    backgrounds: readonly ColorInputType[];

    /**
     * What the colors are used for: `"normal-text"`, `"large-text"` or
     * `"non-text"`. Non-text has no `AAA` criterion, so a pair that reaches 3
     * there is rated `"AAA"`.
     *
     * @defaultValue "normal-text"
     */
    usage?: WcagContrastUsageType;
};

/** One foreground on one background, with its WCAG 2.2 contrast ratio and level. */
export type ContrastGridPairType = {
    /** The foreground, as it was passed. */
    foreground: ColorInputType;

    /** The background, as it was passed. */
    background: ColorInputType;

    /** The WCAG 2.2 contrast ratio of the pair, from 1 to 21 and not rounded. */
    ratio: number;

    /**
     * The strongest WCAG 2.2 level the ratio meets for the usage of the call:
     * `"AAA"`, `"AA"` or `"fail"`.
     */
    level: WcagContrastRatingType;
};
