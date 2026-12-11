import type { RgbColor } from "../parse-color/parse-color.type.js";
import type {
    WcagContrastLevelType,
    WcagContrastUsageType,
} from "../types/wcag-contrast.type.js";

/** The foreground `getNearestPassingColor` moves until the contrast passes. */
export type GetNearestPassingColorArgumentsType = {
    /** The color to adjust. A translucent foreground is composited first. */
    foreground: string | RgbColor;

    /**
     * The color that stays put.
     *
     * A translucent background returns `undefined`, because the backdrop
     * behind it is unknown.
     */
    background: string | RgbColor;

    /**
     * WCAG 2.2 level the result must meet.
     *
     * @defaultValue "AA"
     */
    level?: WcagContrastLevelType;

    /**
     * How the contrast is used. Large text is at least 18pt, or at least
     * 14pt and bold.
     *
     * Non-text has no AAA criterion, so AAA non-text uses 3:1.
     *
     * @defaultValue "normal-text"
     */
    usage?: WcagContrastUsageType;
};
