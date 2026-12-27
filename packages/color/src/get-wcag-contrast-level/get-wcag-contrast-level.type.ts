import type { ColorPairType } from "../types/color-pair.type.js";
import type { WcagContrastUsageType } from "../types/wcag-contrast.type.js";

/** The colors to compare, and what they are used for. */
export type GetWcagContrastLevelArgumentsType = ColorPairType & {
    /**
     * What the colors are used for: `"normal-text"`, `"large-text"` or
     * `"non-text"`. Non-text has no `AAA` criterion, so a pair that reaches 3
     * there is rated `"AAA"`.
     *
     * @defaultValue "normal-text"
     */
    usage?: WcagContrastUsageType;
};
