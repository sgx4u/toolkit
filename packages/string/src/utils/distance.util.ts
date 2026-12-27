import { maximumComparisonCells } from "../constants/limits.constant.js";

/**
 * Whether two unit lengths fill more cells than a comparison may fill.
 *
 * @example
 * exceedsComparisonBound(2, 2) // false
 */
export function exceedsComparisonBound(
    firstLength: number,
    secondLength: number,
): boolean {
    return firstLength * secondLength > maximumComparisonCells;
}

/**
 * Levenshtein distance between two unit sequences.
 *
 * A substitution, insertion, or deletion costs 1. Equal sequences return 0.
 */
export function levenshteinDistance({
    first,
    second,
}: {
    first: readonly string[];
    second: readonly string[];
}): number {
    const differing = removeSharedEnds({ first, second });
    if (differing.first.length === 0) return differing.second.length;
    if (differing.second.length === 0) return differing.first.length;

    let previous = Array.from(
        { length: differing.second.length + 1 },
        (_, index) => index,
    );
    for (
        let firstIndex = 0;
        firstIndex < differing.first.length;
        firstIndex += 1
    ) {
        const current = [firstIndex + 1];
        const firstUnit = differing.first[firstIndex];
        for (
            let secondIndex = 0;
            secondIndex < differing.second.length;
            secondIndex += 1
        ) {
            const substitution =
                (previous[secondIndex] as number) +
                (firstUnit === differing.second[secondIndex] ? 0 : 1);
            const deletion = (current[secondIndex] as number) + 1;
            const insertion = (previous[secondIndex + 1] as number) + 1;
            current.push(Math.min(substitution, deletion, insertion));
        }

        previous = current;
    }

    return previous[differing.second.length] as number;
}

/**
 * Removes the prefix and suffix both sequences share. Edits never need to
 * touch them, so the distance of what is left is the distance of the whole.
 */
export function removeSharedEnds({
    first,
    second,
}: {
    first: readonly string[];
    second: readonly string[];
}): { first: readonly string[]; second: readonly string[] } {
    let start = 0;
    while (
        start < first.length &&
        start < second.length &&
        first[start] === second[start]
    ) {
        start += 1;
    }

    let firstEnd = first.length;
    let secondEnd = second.length;
    while (
        firstEnd > start &&
        secondEnd > start &&
        first[firstEnd - 1] === second[secondEnd - 1]
    ) {
        firstEnd -= 1;
        secondEnd -= 1;
    }

    return {
        first: first.slice(start, firstEnd),
        second: second.slice(start, secondEnd),
    };
}
