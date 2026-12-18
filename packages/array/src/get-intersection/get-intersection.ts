import type { GetIntersectionArgumentsType } from "./get-intersection.type.js";
import { readArraysArguments } from "../utils/arguments.util.js";
import {
    createMembershipFrom,
    resolveComparison,
} from "../utils/comparison.util.js";
import { createMembership } from "../utils/equality.util.js";

/**
 * Keeps the unique items of the first array that appear in every other array.
 *
 * The result is unique, keeps the first-seen order and holds the items of the
 * first array. One array returns its unique items. An empty list returns `[]`,
 * and so does any empty array in the list. With the default equality items
 * match under SameValueZero, and the work is linear. A custom `equals` compares
 * each item with the items of the other arrays. Arrays of different item types
 * give a result typed as the union of those types. A bare list of arrays is the
 * same as `{ arrays }`. The inputs are not mutated, and the result is a new
 * array.
 *
 * @decision When both `by` and `equals` are given, `by` wins and the keys are compared with SameValueZero.
 * @example
 * getIntersection([[1, 2, 3], [2, 3, 4]]) // [2, 3]
 * getIntersection({ arrays: [[1, 2, 2], [2, 3], [2, 4]] }) // [2]
 * @see {@link getUnion} Keeps every item of every array.
 * @see {@link getDifference} Keeps the items of one array that the others lack.
 */
export function getIntersection<Arrays extends readonly (readonly unknown[])[]>(
    arrays: Arrays,
): Arrays[number][number][];
export function getIntersection<Arrays extends readonly (readonly unknown[])[]>(
    getIntersectionArguments: GetIntersectionArgumentsType<
        Arrays[number][number]
    > & { arrays: Arrays },
): Arrays[number][number][];
export function getIntersection(
    input:
        readonly (readonly unknown[])[] | GetIntersectionArgumentsType<unknown>,
): unknown[] {
    const { arrays, by, equals } =
        readArraysArguments<GetIntersectionArgumentsType<unknown>>(input);
    const [first = [], ...others] = arrays;
    const comparison = resolveComparison({ by, equals });
    const otherMemberships = others.map((other) =>
        createMembershipFrom({
            items: comparison.keysOf(other),
            equals: comparison.equals,
            membersAreLater: true,
        }),
    );
    const firstKeys = comparison.keysOf(first);
    const kept = createMembership(comparison.equals);
    const result: unknown[] = [];

    for (let index = 0; index < first.length; index += 1) {
        const key = firstKeys[index];
        if (kept.has(key)) continue;
        if (!otherMemberships.every((membership) => membership.has(key))) {
            continue;
        }

        kept.add(key);
        result.push(first[index]);
    }

    return result;
}
