/**
 * A WCAG 2.2 conformance level. `AA` is the minimum contrast and `AAA` the
 * enhanced contrast.
 */
export type WcagContrastLevelType = "AA" | "AAA";

/**
 * What the two colors are used for. `large-text` is text of at least 18pt, or
 * at least 14pt and bold. `non-text` is a user interface component or a
 * graphical object.
 */
export type WcagContrastUsageType = "normal-text" | "large-text" | "non-text";

/**
 * The strongest WCAG 2.2 level a contrast ratio meets. `fail` is a ratio
 * below the `AA` threshold.
 */
export type WcagContrastRatingType = "AAA" | "AA" | "fail";
