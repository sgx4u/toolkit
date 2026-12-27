import type {
    WcagContrastLevelType,
    WcagContrastRatingType,
    WcagContrastUsageType,
} from "../types/wcag-contrast.type.js";

const thresholds: Record<
    WcagContrastUsageType,
    Record<WcagContrastLevelType, number>
> = {
    "normal-text": { AA: 4.5, AAA: 7 },
    "large-text": { AA: 3, AAA: 4.5 },
    "non-text": { AA: 3, AAA: 3 },
};

/**
 * Returns the lowest contrast ratio that meets a WCAG 2.2 level for a usage.
 *
 * @decision `non-text` uses 3 for `AAA` too, because WCAG 2.2 has no enhanced criterion for non-text contrast.
 */
export function wcagThreshold(
    level: WcagContrastLevelType = "AA",
    usage: WcagContrastUsageType = "normal-text",
): number {
    return thresholds[usage][level];
}

/** Names the strongest WCAG 2.2 level a contrast ratio meets for a usage. */
export function wcagRating(
    ratio: number,
    usage?: WcagContrastUsageType,
): WcagContrastRatingType {
    if (ratio >= wcagThreshold("AAA", usage)) return "AAA";

    return ratio >= wcagThreshold("AA", usage) ? "AA" : "fail";
}
