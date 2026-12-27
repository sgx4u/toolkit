/**
 * Adds the parts of a score from the smallest, so that the same parts in
 * another order give exactly the same score.
 *
 * @example
 * addScoreParts([0.3, 0.2, 0.1]) === addScoreParts([0.1, 0.2, 0.3]) // true
 */
export function addScoreParts(parts: readonly number[]): number {
    return [...parts]
        .sort((left, right) => left - right)
        .reduce((sum, part) => sum + part, 0);
}
