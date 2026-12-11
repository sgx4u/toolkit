import type { PredicateType } from "../types/iteratee.type.js";
import type { PartitionByArgumentsType } from "./partition-by.type.js";
import { typeError } from "../utils/errors.util.js";
import { assertPredicate } from "../utils/iteratee.util.js";
import {
    readArray,
    readArgumentRecord,
} from "../utils/argument-record.util.js";

/**
 * Places each item in the first matching predicate bucket.
 *
 * The result has one array per predicate, in that order, plus a final
 * remainder for items that matched none. An empty predicate list returns
 * one remainder bucket. Each bucket keeps the original order. The input is
 * not mutated.
 *
 * @returns The buckets, or `undefined` when `array` is not an array.
 * @throws {@link TypeError} When `predicates` is not an array, or any entry is not a function. The message names the entry, such as `predicates[1]`.
 */
export function partitionBy<Item>(
    partitionByArguments: PartitionByArgumentsType<Item>,
): Item[][] | undefined;
export function partitionBy(
    partitionByArguments: unknown,
): unknown[][] | undefined;
export function partitionBy(
    partitionByArguments: unknown,
): unknown[][] | undefined {
    const resolved =
        readArgumentRecord<PartitionByArgumentsType<unknown>>(
            partitionByArguments,
        );
    if (resolved === undefined) return undefined;

    const predicates = readPredicates(resolved.predicates);
    const array = readArray<unknown>(resolved.array);
    if (array === undefined) return undefined;

    return placeItems({ array, predicates });
}

/**
 * Checks that every predicate is a function.
 *
 * @throws {@link TypeError} When `predicates` is not an array, or any entry is not a function. The message names the entry, such as `predicates[1]`.
 */
function readPredicates<Item>(
    predicates: unknown,
): readonly PredicateType<Item>[] {
    if (!Array.isArray(predicates)) {
        throw typeError({
            functionName: "partitionBy",
            name: "predicates",
            requirement: "an array of functions",
            received: predicates,
        });
    }

    const checked: PredicateType<Item>[] = [];
    for (let index = 0; index < predicates.length; index += 1) {
        checked.push(
            assertPredicate<Item>({
                functionName: "partitionBy",
                name: `predicates[${index}]`,
                predicate: predicates[index],
            }),
        );
    }

    return checked;
}

/**
 * Copies each item into the first matching bucket.
 *
 * @param predicates - Predicates already checked.
 */
function placeItems<Item>({
    array,
    predicates,
}: {
    array: readonly Item[];
    predicates: readonly PredicateType<Item>[];
}): Item[][] {
    const buckets: Item[][] = [];
    for (let index = 0; index < predicates.length; index += 1) {
        buckets.push([]);
    }

    const remainder: Item[] = [];
    for (let index = 0; index < array.length; index += 1) {
        const item = array[index] as Item;
        let placed = false;
        for (
            let predicateIndex = 0;
            predicateIndex < predicates.length;
            predicateIndex += 1
        ) {
            const predicate = predicates[predicateIndex] as PredicateType<Item>;
            if (predicate(item, index, array)) {
                const bucket = buckets[predicateIndex] as Item[];
                bucket.push(item);
                placed = true;
                break;
            }
        }

        if (!placed) {
            remainder.push(item);
        }
    }

    buckets.push(remainder);
    return buckets;
}
