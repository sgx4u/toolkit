/** What repeats may add to a short input, as cmark limits its references. */
const minimumBudget = 100_000;

/** How much more the repeats of one call may add to its output. */
export type ExpansionBudgetType = {
    /** Takes `size` characters, or returns `false` when they do not fit. */
    take: (size: number) => boolean;
};

/**
 * The limit on what writing one part of the input again and again may add:
 * as many characters as the input has, and at least 100,000.
 *
 * @example
 * createExpansionBudget(10).take(200_000) // false
 */
export function createExpansionBudget(
    inputLength: number,
): ExpansionBudgetType {
    let left = Math.max(inputLength, minimumBudget);

    return {
        take: (size) => {
            if (size > left) return false;
            left -= size;

            return true;
        },
    };
}
