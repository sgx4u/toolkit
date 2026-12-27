import type { ColorPairType } from "../types/color-pair.type.js";
import type {
    WcagContrastLevelType,
    WcagContrastUsageType,
} from "../types/wcag-contrast.type.js";

/** The two colors `getNearestPassingColor` takes, and the WCAG 2.2 threshold the result must meet. */
export type GetNearestPassingColorArgumentsType = ColorPairType & {
    /**
     * The WCAG 2.2 level the result must meet: `"AA"` or `"AAA"`.
     *
     * @defaultValue "AA"
     */
    level?: WcagContrastLevelType;

    /**
     * What the colors are used for: `"normal-text"`, `"large-text"` (at least
     * 18pt, or at least 14pt and bold) or `"non-text"`. Non-text has no AAA
     * criterion, so `AAA` uses 3 there.
     *
     * @defaultValue "normal-text"
     */
    usage?: WcagContrastUsageType;
};
