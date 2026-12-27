import type { ColorPairType } from "../types/color-pair.type.js";
import type {
    WcagContrastLevelType,
    WcagContrastUsageType,
} from "../types/wcag-contrast.type.js";

/** The colors to compare, and the WCAG 2.2 criterion to hold their contrast ratio to. */
export type MeetsWcagContrastArgumentsType = ColorPairType & {
    /**
     * The conformance level to meet: `"AA"` or `"AAA"`.
     *
     * @defaultValue "AA"
     */
    level?: WcagContrastLevelType;

    /**
     * What the colors are used for: `"normal-text"`, `"large-text"` or
     * `"non-text"`. Non-text has no `AAA` criterion, so `"AAA"` uses 3 there,
     * the same as `"AA"`.
     *
     * @defaultValue "normal-text"
     */
    usage?: WcagContrastUsageType;
};
