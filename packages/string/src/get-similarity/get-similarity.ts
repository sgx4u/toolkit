import {
    exceedsComparisonBound,
    levenshteinDistance,
} from "../utils/distance.util.js";
import { splitIntoUnits } from "../utils/units.util.js";
import type { GetSimilarityArgumentsType } from "./get-similarity.type.js";

/**
 * Returns a similarity score from 0 to 1.
 *
 * `"jaro-winkler"`, the default, suits short text such as names. `"dice"` is
 * the Sørensen–Dice coefficient. `"normalized-levenshtein"` is
 * `1 - distance / max(length, length)`. Two empty texts score 1. When the
 * product of the two unit lengths is over the comparison bound, the result is
 * `undefined`. Nothing throws and no input is mutated.
 *
 * @example
 * getSimilarity({ first: "abc", second: "abc" }) // 1
 * getSimilarity({ first: "night", second: "nacht", algorithm: "dice" }) // 0.25
 * getSimilarity({ first: "", second: "" }) // 1
 * @see {@link getLevenshteinDistance} Counts insertions, deletions and substitutions.
 * @see {@link getDamerauLevenshteinDistance} Also counts a transposition of two adjacent units.
 * @see {@link getHammingDistance} Counts substitutions when the lengths match.
 * @see {@link isEqualText} Reports whether two texts are equal after normalization.
 */
export function getSimilarity({
    first,
    second,
    algorithm = "jaro-winkler",
    unit = "grapheme",
}: GetSimilarityArgumentsType): number | undefined {
    const firstUnits = splitIntoUnits(first, unit);
    const secondUnits = splitIntoUnits(second, unit);
    if (exceedsComparisonBound(firstUnits.length, secondUnits.length)) {
        return undefined;
    }

    const units = { first: firstUnits, second: secondUnits };
    if (algorithm === "dice") return diceCoefficient(units);
    if (algorithm === "normalized-levenshtein") {
        return normalizedLevenshteinSimilarity(units);
    }

    return jaroWinklerSimilarity(units);
}

/**
 * Sørensen–Dice coefficient on bigrams, from 0 to 1.
 */
function diceCoefficient({
    first,
    second,
}: {
    first: readonly string[];
    second: readonly string[];
}): number {
    if (first.length < 2 && second.length < 2) {
        return first.length === second.length && first[0] === second[0] ? 1 : 0;
    }

    const firstBigrams = bigramCounts(first);
    const secondBigrams = bigramCounts(second);
    let overlap = 0;
    for (const [bigram, count] of firstBigrams) {
        overlap += Math.min(count, secondBigrams.get(bigram) ?? 0);
    }

    const firstTotal = Math.max(0, first.length - 1);
    const secondTotal = Math.max(0, second.length - 1);

    return (2 * overlap) / (firstTotal + secondTotal);
}

/**
 * Normalized Levenshtein similarity from 0 to 1.
 *
 * Two empty sequences score 1. Otherwise `1 - distance / max(length, length)`.
 */
function normalizedLevenshteinSimilarity({
    first,
    second,
}: {
    first: readonly string[];
    second: readonly string[];
}): number {
    const longest = Math.max(first.length, second.length);
    if (longest === 0) return 1;

    return 1 - levenshteinDistance({ first, second }) / longest;
}

/**
 * Jaro-Winkler similarity from 0 to 1.
 *
 * The prefix scale is 0.1 and the shared prefix is capped at 4 units.
 */
function jaroWinklerSimilarity({
    first,
    second,
}: {
    first: readonly string[];
    second: readonly string[];
}): number {
    if (first.length === 0 && second.length === 0) return 1;

    const jaro = jaroSimilarity({ first, second });
    let prefix = 0;
    const limit = Math.min(4, first.length, second.length);
    while (prefix < limit && first[prefix] === second[prefix]) {
        prefix += 1;
    }

    return jaro + prefix * 0.1 * (1 - jaro);
}

/** Counts adjacent unit pairs. */
function bigramCounts(units: readonly string[]): Map<string, number> {
    const counts = new Map<string, number>();
    for (let index = 0; index < units.length - 1; index += 1) {
        const bigram = `${units[index] as string}\u0000${units[index + 1] as string}`;
        counts.set(bigram, (counts.get(bigram) ?? 0) + 1);
    }

    return counts;
}

/** Jaro similarity from 0 to 1. */
function jaroSimilarity({
    first,
    second,
}: {
    first: readonly string[];
    second: readonly string[];
}): number {
    const matchDistance = Math.max(
        0,
        Math.floor(Math.max(first.length, second.length) / 2) - 1,
    );
    const firstMatches = Array.from({ length: first.length }, () => false);
    const secondMatches = Array.from({ length: second.length }, () => false);
    let matches = 0;
    for (let firstIndex = 0; firstIndex < first.length; firstIndex += 1) {
        const start = Math.max(0, firstIndex - matchDistance);
        const end = Math.min(second.length - 1, firstIndex + matchDistance);
        for (let secondIndex = start; secondIndex <= end; secondIndex += 1) {
            if (
                secondMatches[secondIndex] === true ||
                first[firstIndex] !== second[secondIndex]
            ) {
                continue;
            }

            firstMatches[firstIndex] = true;
            secondMatches[secondIndex] = true;
            matches += 1;
            break;
        }
    }

    if (matches === 0) return 0;

    let transpositions = 0;
    let secondIndex = 0;
    for (let firstIndex = 0; firstIndex < first.length; firstIndex += 1) {
        if (firstMatches[firstIndex] !== true) {
            continue;
        }

        while (secondMatches[secondIndex] !== true) {
            secondIndex += 1;
        }

        if (first[firstIndex] !== second[secondIndex]) {
            transpositions += 1;
        }

        secondIndex += 1;
    }

    const transpositionCount = transpositions / 2;

    return (
        (matches / first.length +
            matches / second.length +
            (matches - transpositionCount) / matches) /
        3
    );
}
