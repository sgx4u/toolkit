import { createSeededRandom } from "@sgx4u/number";
import { assertCount, assertPositiveInteger } from "../utils/assert.util.js";
import {
    getUnitDot,
    getUnitSimilarity,
    toUnitVector,
    toUnitVectors,
} from "../utils/vector.util.js";
import type {
    ClusterVectorsArgumentsType,
    VectorClusterType,
} from "./cluster-vectors.type.js";

/**
 * Splits items into a chosen number of clusters of alike vectors, by k-means on
 * cosine similarity.
 *
 * Vectors are compared by direction only. The starting centres are picked far
 * apart with a seeded random source, so a call repeats for the same seed; then
 * each item joins its most alike centre and the centres move to the mean of
 * their items, until nothing moves. Every item is in one cluster. There are
 * fewer than `count` clusters when there are fewer different directions or a
 * cluster empties; a zero vector starts no cluster of its own and joins one of
 * the others. The result is a good split, not always the best one, and another
 * seed may give another. The inputs are not mutated.
 *
 * The work grows with items times clusters times rounds.
 *
 * @returns The clusters, the largest first; of equal ones, the one with the earlier item.
 * @throws {@link RangeError} When the vectors have different lengths, a vector holds `NaN` or `Infinity`, `count` is not a positive integer, or `maximumIterations` is not a positive integer or `Infinity`.
 * @example
 * clusterVectors({
 *     items: [[1, 0], [0, 1], [1, 0]],
 *     getVector: (vector) => vector,
 *     count: 2,
 * })
 * // [
 * //     { items: [[1, 0], [1, 0]], centroid: [1, 0] },
 * //     { items: [[0, 1]], centroid: [0, 1] },
 * // ]
 * @see {@link groupBySimilarity} Groups without a number of clusters, and may leave items out.
 */
export function clusterVectors<Item>({
    items,
    getVector,
    count,
    seed = 0,
    maximumIterations = 100,
}: ClusterVectorsArgumentsType<Item>): VectorClusterType<Item>[] {
    assertSettings(count, maximumIterations);
    const units = toUnitVectors({
        functionName: "clusterVectors",
        items,
        getVector,
    });
    if (units.length === 0) return [];

    let centres = pickCentres(units, count, createSeededRandom(seed));
    let assigned = assignToCentres(units, centres);
    for (let round = 1; round < maximumIterations; round += 1) {
        centres = moveCentres(units, assigned, centres);
        const next = assignToCentres(units, centres);
        const isSettled = next.every((centre, at) => centre === assigned[at]);
        assigned = next;
        if (isSettled) break;
    }

    return buildClusters(
        items,
        assigned,
        moveCentres(units, assigned, centres),
    );
}

/**
 * Checks the two counts.
 *
 * @throws {@link RangeError} When one is not a count.
 */
function assertSettings(count: number, maximumIterations: number): void {
    assertPositiveInteger({
        functionName: "clusterVectors",
        name: "count",
        value: count,
    });
    assertCount({
        functionName: "clusterVectors",
        name: "maximumIterations",
        value: maximumIterations,
    });
}

/**
 * Picks starting centres the k-means++ way: each next one with a chance that
 * grows with its distance from the centres picked before.
 */
function pickCentres(
    units: Float64Array[],
    count: number,
    random: () => number,
): Float64Array[] {
    // A zero vector joins the first centre wherever it is, so it starts none.
    const isZero = units.map((unit) => unit.every((value) => value === 0));
    const directions = units.filter((_unit, at) => !isZero[at]);
    const starts = directions.length > 0 ? directions : units;
    const centres = [starts[Math.floor(random() * starts.length)]!];
    const distances = new Array<number>(units.length).fill(
        Number.POSITIVE_INFINITY,
    );
    const most = Math.min(count, units.length);
    while (centres.length < most) {
        let total = 0;
        for (let at = 0; at < units.length; at += 1) {
            const distance = isZero[at]
                ? 0
                : 1 - getUnitSimilarity(units[at]!, centres.at(-1)!);
            distances[at] = Math.min(distances[at]!, distance);
            total += distances[at]!;
        }

        if (total === 0) break;

        let remaining = random() * total;
        let picked = 0;
        for (let at = 0; at < units.length; at += 1) {
            if (distances[at] === 0) continue;
            picked = at;
            remaining -= distances[at]!;
            if (remaining <= 0) break;
        }

        centres.push(units[picked]!);
    }

    return centres;
}

/** The position of the most alike centre for every vector. */
function assignToCentres(
    units: Float64Array[],
    centres: Float64Array[],
): number[] {
    return units.map((unit) => {
        let best = 0;
        let bestScore = Number.NEGATIVE_INFINITY;
        for (let centre = 0; centre < centres.length; centre += 1) {
            const score = getUnitDot(unit, centres[centre]!);
            if (score > bestScore) {
                best = centre;
                bestScore = score;
            }
        }

        return best;
    });
}

/** Each centre moved to the mean direction of its vectors, if it has any. */
function moveCentres(
    units: Float64Array[],
    assigned: number[],
    centres: Float64Array[],
): Float64Array[] {
    const sums = centres.map((centre) => new Float64Array(centre.length));
    const members = new Array<number>(centres.length).fill(0);
    for (let at = 0; at < units.length; at += 1) {
        const centre = assigned[at]!;
        const sum = sums[centre]!;
        const unit = units[at]!;
        members[centre]! += 1;
        for (let index = 0; index < sum.length; index += 1) {
            sum[index]! += unit[index]!;
        }
    }

    return centres.map((centre, at) =>
        members[at] === 0 ? centre : toUnitVector("clusterVectors", sums[at]!),
    );
}

/** The clusters that hold items, the largest first. */
function buildClusters<Item>(
    items: readonly Item[],
    assigned: number[],
    centres: Float64Array[],
): VectorClusterType<Item>[] {
    // A map keeps the order clusters are first met in, which breaks size ties.
    const clusters = new Map<number, VectorClusterType<Item>>();
    for (let at = 0; at < items.length; at += 1) {
        const centre = assigned[at]!;
        const cluster = clusters.get(centre) ?? {
            items: [],
            centroid: Array.from(centres[centre]!),
        };
        cluster.items.push(items[at]!);
        clusters.set(centre, cluster);
    }

    return Array.from(clusters.values()).sort(
        (first, second) => second.items.length - first.items.length,
    );
}
