import {
    assertMinimumScore,
    assertPositiveInteger,
} from "../utils/assert.util.js";
import { getUnitSimilarity, toUnitVectors } from "../utils/vector.util.js";
import type {
    GroupBySimilarityArgumentsType,
    SimilarityGroupsType,
} from "./group-by-similarity.type.js";

/**
 * Groups items whose vectors are alike, without a number of groups chosen
 * first.
 *
 * Items with the most alike neighbours go first. Each, when still free, takes
 * every free item with a cosine similarity of `minimumScore` or more to it,
 * and they become a group when there are `minimumSize` of them. So every
 * member is that close to the first item of its group, which can stand for the
 * group; two members may be further from each other. The same input gives the
 * same groups. A zero vector has a similarity of `0` with everything. An empty
 * list gives no groups. The inputs are not mutated.
 *
 * Every pair is compared, so the time grows with the square of the list: 3,000
 * items of 768 numbers take several seconds.
 *
 * @returns `groups`, the largest first, each with its central item first and the rest in input order, and `ungrouped`, the items in no group.
 * @throws {@link RangeError} When the vectors have different lengths, a vector holds `NaN` or `Infinity`, `minimumScore` is `NaN`, or `minimumSize` is not a positive integer.
 * @example
 * groupBySimilarity({
 *     items: [[1, 0], [0, 1], [1, 0.1]],
 *     getVector: (vector) => vector,
 *     minimumScore: 0.9,
 * })
 * // { groups: [[[1, 0], [1, 0.1]]], ungrouped: [[0, 1]] }
 * @see {@link clusterVectors} Puts every item in one of a chosen number of clusters.
 * @see {@link deduplicateBySimilarity} Drops the alike items.
 */
export function groupBySimilarity<Item>({
    items,
    getVector,
    minimumScore,
    minimumSize = 2,
}: GroupBySimilarityArgumentsType<Item>): SimilarityGroupsType<Item> {
    assertMinimumScore("groupBySimilarity", minimumScore);
    assertPositiveInteger({
        functionName: "groupBySimilarity",
        name: "minimumSize",
        value: minimumSize,
    });
    const units = toUnitVectors({
        functionName: "groupBySimilarity",
        items,
        getVector,
    });

    const isGrouped = new Array<boolean>(units.length).fill(false);
    const groups: number[][] = [];
    const neighbours = countNeighbours(units, minimumScore);
    for (const centre of orderByNeighbours(neighbours)) {
        // Too few alike items for a group: no need to look for them again.
        if (isGrouped[centre] || neighbours[centre]! + 1 < minimumSize) {
            continue;
        }

        const members = [centre];
        for (let at = 0; at < units.length; at += 1) {
            if (at === centre || isGrouped[at]) continue;
            const score = getUnitSimilarity(units[centre]!, units[at]!);
            if (score >= minimumScore) members.push(at);
        }

        if (members.length < minimumSize) continue;
        for (const member of members) isGrouped[member] = true;
        groups.push(members);
    }

    return {
        groups: groups
            .sort((first, second) => second.length - first.length)
            .map((members) => members.map((at) => items[at]!)),
        ungrouped: items.filter((_item, at) => !isGrouped[at]),
    };
}

/** How many other vectors are alike for each vector. */
function countNeighbours(
    units: Float64Array[],
    minimumScore: number,
): number[] {
    // Only the counts are kept, so memory does not grow with the pairs.
    const neighbours = new Array<number>(units.length).fill(0);
    for (let first = 0; first < units.length; first += 1) {
        for (let second = first + 1; second < units.length; second += 1) {
            const score = getUnitSimilarity(units[first]!, units[second]!);
            if (score >= minimumScore) {
                neighbours[first]! += 1;
                neighbours[second]! += 1;
            }
        }
    }

    return neighbours;
}

/** The positions, the ones with the most alike neighbours first. */
function orderByNeighbours(neighbours: number[]): number[] {
    return Array.from(neighbours.keys()).sort(
        (first, second) => neighbours[second]! - neighbours[first]!,
    );
}
