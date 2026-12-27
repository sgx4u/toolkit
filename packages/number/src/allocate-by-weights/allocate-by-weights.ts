import type { AllocateByWeightsArgumentsType } from "./allocate-by-weights.type.js";
import { alignDecimals } from "../utils/decimal.util.js";
import { numberError } from "../utils/number.util.js";

/**
 * Splits an integer total into integers, one per weight, that add up to the
 * total exactly.
 *
 * Each part starts at the floor of its exact share `total * weight / sum`, and
 * the units left over go one each to the parts with the largest fractional
 * remainder, the earliest index first on a tie. That is the largest-remainder
 * (Hamilton) method, used to split cents across invoice lines, seats across
 * groups, or percentages so they total 100. A negative `total` is split as its
 * absolute value and each part is negated. A weight of 0 gets 0. Empty
 * `weights` with `total` 0 gives `[]`. A weight is read as the decimal it is
 * written as, so `[0.35, 0.65]` splits like `[35, 65]`, and no rounding can make
 * the parts miss the total. The result is a new array and `weights` is not
 * mutated.
 *
 * @returns One integer per weight, in the same order, adding up to `total`.
 * @throws {@link RangeError} When `total` is not a safe integer, when a weight
 * is negative or not finite, when `weights` is empty and `total` is not 0, or
 * when every weight is 0 and `total` is not 0.
 * @decision Weights are read as decimals, not as their binary values, so percentages split a tie the same way as whole numbers.
 * @example
 * allocateByWeights({ total: 100, weights: [1, 1, 1] }) // [34, 33, 33]
 * allocateByWeights({ total: 5, weights: [1, 2, 3] }) // [1, 2, 2]
 * allocateByWeights({ total: 10, weights: [0.35, 0.65] }) // [4, 6]
 * allocateByWeights({ total: -5, weights: [1, 1, 1] }) // [-2, -2, -1]
 * allocateByWeights({ total: 0, weights: [] }) // []
 */
export function allocateByWeights({
    total,
    weights,
}: AllocateByWeightsArgumentsType): number[] {
    const functionName = "allocateByWeights";
    if (!Number.isSafeInteger(total)) {
        throw numberError(
            { functionName, name: "total", value: total },
            "a safe integer",
        );
    }
    if (weights.length === 0) {
        if (total === 0) return [];

        throw new RangeError(
            "allocateByWeights: weights must hold at least one weight when total is not 0, received 0 weights",
        );
    }

    for (const weight of weights) {
        if (!Number.isFinite(weight) || weight < 0) {
            throw numberError(
                { functionName, name: "each weight", value: weight },
                "a finite number of at least 0",
            );
        }
    }

    // Every weight is finite, so there is always an answer.
    const scaled = alignDecimals(weights)!.digits;
    const weightTotal = scaled.reduce((sum, weight) => sum + weight, 0n);
    if (weightTotal === 0n) {
        if (total === 0) return weights.map(() => 0);

        throw new RangeError(
            "allocateByWeights: the weights must add up to a number above 0 when total is not 0, received 0",
        );
    }

    const absoluteTotal = BigInt(Math.abs(total));
    const shares = scaled.map((weight) => {
        const share = absoluteTotal * weight;

        return {
            part: Number(share / weightTotal),
            remainder: share % weightTotal,
        };
    });
    // The sort is stable, so the earliest index comes first on a tie.
    const largestFirst = [...shares].sort((left, right) =>
        Number(right.remainder - left.remainder),
    );
    const allocated = shares.reduce((sum, { part }) => sum + part, 0);
    const leftover = Math.abs(total) - allocated;
    for (const share of largestFirst.slice(0, leftover)) share.part += 1;

    // `0 - part`, so a part of 0 is not `-0`.
    return shares.map(({ part }) => (total < 0 ? 0 - part : part));
}
