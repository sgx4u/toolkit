import type { ArrayConfigType } from "../types/config.type.js";
import type { ArrayToolkitType } from "./create-array.type.js";
import {
    assignConfigDefaults,
    resolveArrayConfig,
    type ResolvedArrayConfigType,
} from "../utils/config.util.js";
import { applyArrayPatch } from "../apply-array-patch/apply-array-patch.js";
import { binItems } from "../bin-items/bin-items.js";
import { binarySearch } from "../binary-search/binary-search.js";
import { chunk } from "../chunk/chunk.js";
import { chunkBy } from "../chunk-by/chunk-by.js";
import { compact } from "../compact/compact.js";
import { compactNullish } from "../compact-nullish/compact-nullish.js";
import { concatArrays } from "../concat-arrays/concat-arrays.js";
import { countBy } from "../count-by/count-by.js";
import { countOccurrences } from "../count-occurrences/count-occurrences.js";
import { createComparator } from "../create-comparator/create-comparator.js";
import { createRange } from "../create-range/create-range.js";
import { createTimes } from "../create-times/create-times.js";
import { createWindows } from "../create-windows/create-windows.js";
import { cycleItems } from "../cycle-items/cycle-items.js";
import { diffArraySequence } from "../diff-array-sequence/diff-array-sequence.js";
import { diffArrays } from "../diff-arrays/diff-arrays.js";
import { diffArraysByKey } from "../diff-arrays-by-key/diff-arrays-by-key.js";
import { drop } from "../drop/drop.js";
import { dropLast } from "../drop-last/drop-last.js";
import { dropLastWhile } from "../drop-last-while/drop-last-while.js";
import { dropWhile } from "../drop-while/drop-while.js";
import { ensureArray } from "../ensure-array/ensure-array.js";
import { fillRange } from "../fill-range/fill-range.js";
import { findDuplicateIndexes } from "../find-duplicate-indexes/find-duplicate-indexes.js";
import { findDuplicateItems } from "../find-duplicate-items/find-duplicate-items.js";
import { findIndexes } from "../find-indexes/find-indexes.js";
import { flatten } from "../flatten/flatten.js";
import { flattenDeep } from "../flatten-deep/flatten-deep.js";
import { flattenTree } from "../flatten-tree/flatten-tree.js";
import { getAt } from "../get-at/get-at.js";
import { getBestItem } from "../get-best-item/get-best-item.js";
import { getDifference } from "../get-difference/get-difference.js";
import { getExtent } from "../get-extent/get-extent.js";
import { getFirst } from "../get-first/get-first.js";
import { getFrequencies } from "../get-frequencies/get-frequencies.js";
import { getIndexOf } from "../get-index-of/get-index-of.js";
import { getInitial } from "../get-initial/get-initial.js";
import { getIntersection } from "../get-intersection/get-intersection.js";
import { getItemsAt } from "../get-items-at/get-items-at.js";
import { getLast } from "../get-last/get-last.js";
import { getLastIndexOf } from "../get-last-index-of/get-last-index-of.js";
import { getLength } from "../get-length/get-length.js";
import { getLongestCommonPrefix } from "../get-longest-common-prefix/get-longest-common-prefix.js";
import { getLongestCommonSubsequence } from "../get-longest-common-subsequence/get-longest-common-subsequence.js";
import { getLongestCommonSuffix } from "../get-longest-common-suffix/get-longest-common-suffix.js";
import { getMax } from "../get-max/get-max.js";
import { getMean } from "../get-mean/get-mean.js";
import { getMedian } from "../get-median/get-median.js";
import { getMin } from "../get-min/get-min.js";
import { getMode } from "../get-mode/get-mode.js";
import { getOffsetItems } from "../get-offset-items/get-offset-items.js";
import { getPageItems } from "../get-page-items/get-page-items.js";
import { getPercentile } from "../get-percentile/get-percentile.js";
import { getProduct } from "../get-product/get-product.js";
import { getRunningTotals } from "../get-running-totals/get-running-totals.js";
import { getSortedInsertIndex } from "../get-sorted-insert-index/get-sorted-insert-index.js";
import { getSortedLastInsertIndex } from "../get-sorted-last-insert-index/get-sorted-last-insert-index.js";
import { getStandardDeviation } from "../get-standard-deviation/get-standard-deviation.js";
import { getSum } from "../get-sum/get-sum.js";
import { getSymmetricDifference } from "../get-symmetric-difference/get-symmetric-difference.js";
import { getTail } from "../get-tail/get-tail.js";
import { getUnion } from "../get-union/get-union.js";
import { getUniqueItems } from "../get-unique-items/get-unique-items.js";
import { getUniqueItemsBy } from "../get-unique-items-by/get-unique-items-by.js";
import { getUniqueSorted } from "../get-unique-sorted/get-unique-sorted.js";
import { getVariance } from "../get-variance/get-variance.js";
import { getWindowAggregates } from "../get-window-aggregates/get-window-aggregates.js";
import { groupBy } from "../group-by/group-by.js";
import { groupByKeys } from "../group-by-keys/group-by-keys.js";
import { hasAtLeast } from "../has-at-least/has-at-least.js";
import { indexBy } from "../index-by/index-by.js";
import { insertItem } from "../insert-item/insert-item.js";
import { insertItems } from "../insert-items/insert-items.js";
import { insertSorted } from "../insert-sorted/insert-sorted.js";
import { interleave } from "../interleave/interleave.js";
import { intersperse } from "../intersperse/intersperse.js";
import { isArrayLike } from "../is-array-like/is-array-like.js";
import { isDisjoint } from "../is-disjoint/is-disjoint.js";
import { isEmptyArray } from "../is-empty-array/is-empty-array.js";
import { isEqualArray } from "../is-equal-array/is-equal-array.js";
import { isNonEmptyArray } from "../is-non-empty-array/is-non-empty-array.js";
import { isPermutationOf } from "../is-permutation-of/is-permutation-of.js";
import { isSorted } from "../is-sorted/is-sorted.js";
import { isSubset } from "../is-subset/is-subset.js";
import { isSuperset } from "../is-superset/is-superset.js";
import { isTypedArray } from "../is-typed-array/is-typed-array.js";
import { isUnique } from "../is-unique/is-unique.js";
import { joinItems } from "../join-items/join-items.js";
import { mergeSorted } from "../merge-sorted/merge-sorted.js";
import { moveItem } from "../move-item/move-item.js";
import { padArrayEnd } from "../pad-array-end/pad-array-end.js";
import { padArrayStart } from "../pad-array-start/pad-array-start.js";
import { paginate } from "../paginate/paginate.js";
import { partition } from "../partition/partition.js";
import { partitionBy } from "../partition-by/partition-by.js";
import { rejectItems } from "../reject-items/reject-items.js";
import { removeAt } from "../remove-at/remove-at.js";
import { removeAtIndexes } from "../remove-at-indexes/remove-at-indexes.js";
import { removeItems } from "../remove-items/remove-items.js";
import { repeatArray } from "../repeat-array/repeat-array.js";
import { repeatItem } from "../repeat-item/repeat-item.js";
import { replaceItem } from "../replace-item/replace-item.js";
import { rotateItems } from "../rotate-items/rotate-items.js";
import { sampleItem } from "../sample-item/sample-item.js";
import { sampleItems } from "../sample-items/sample-items.js";
import { sampleWeighted } from "../sample-weighted/sample-weighted.js";
import { setAt } from "../set-at/set-at.js";
import { shuffleItems } from "../shuffle-items/shuffle-items.js";
import { sliceArray } from "../slice-array/slice-array.js";
import { sortBy } from "../sort-by/sort-by.js";
import { sortNatural } from "../sort-natural/sort-natural.js";
import { splitAt } from "../split-at/split-at.js";
import { splitWhen } from "../split-when/split-when.js";
import { swapItems } from "../swap-items/swap-items.js";
import { take } from "../take/take.js";
import { takeLast } from "../take-last/take-last.js";
import { takeLastWhile } from "../take-last-while/take-last-while.js";
import { takeWhile } from "../take-while/take-while.js";
import { toArray } from "../to-array/to-array.js";
import { toggleItem } from "../toggle-item/toggle-item.js";
import { transpose } from "../transpose/transpose.js";
import { unzip } from "../unzip/unzip.js";
import { unzipWith } from "../unzip-with/unzip-with.js";
import { updateAt } from "../update-at/update-at.js";
import { updateWhere } from "../update-where/update-where.js";
import { withoutValues } from "../without-values/without-values.js";
import { zip } from "../zip/zip.js";
import { zipToObject } from "../zip-to-object/zip-to-object.js";
import { zipWith } from "../zip-with/zip-with.js";

/**
 * Returns a frozen set of root functions with `config` bound in.
 *
 * Standalone functions keep the built-in defaults. This object does not
 * change later calls to those functions, and two instances do not share
 * state. Per-call `equals`, locale options, and `random` replace the
 * bound values. A per-call `seed` still wins over a bound `random`.
 *
 * @param config - Defaults read once. Omit it for the built-in defaults.
 * @returns A frozen toolkit. It is not an array.
 * @throws {@link TypeError} When `config` is not an object, or a field has the wrong type.
 * @throws {@link RangeError} When a field is the right type but not usable, including `concurrency` of `0`.
 */
export function createArray(config?: ArrayConfigType): ArrayToolkitType {
    const resolved = resolveArrayConfig(config, "createArray");
    const toolkit: ArrayToolkitType = {
        applyArrayPatch: bind({
            implementation: applyArrayPatch,
            config: resolved,
            fields: ["equals"],
            acceptsBareArray: false,
        }),
        binItems: binItems,
        binarySearch: bind({
            implementation: binarySearch,
            config: resolved,
            fields: ["locale", "numeric", "sensitivity", "nulls"],
            acceptsBareArray: false,
        }),
        chunk: chunk,
        chunkBy: chunkBy,
        compact: compact,
        compactNullish: compactNullish,
        concatArrays: concatArrays,
        countBy: countBy,
        countOccurrences: bind({
            implementation: countOccurrences,
            config: resolved,
            fields: ["equals"],
            acceptsBareArray: false,
        }),
        createComparator: bind({
            implementation: createComparator,
            config: resolved,
            fields: ["locale", "numeric", "sensitivity", "nulls"],
            acceptsBareArray: false,
        }),
        createRange: createRange,
        createTimes: createTimes,
        createWindows: createWindows,
        cycleItems: cycleItems,
        diffArraySequence: bind({
            implementation: diffArraySequence,
            config: resolved,
            fields: ["equals"],
            acceptsBareArray: false,
        }),
        diffArrays: bind({
            implementation: diffArrays,
            config: resolved,
            fields: ["equals"],
            acceptsBareArray: false,
        }),
        // Not bound: here `equals` decides whether two items with the same
        // key changed, not whether two values are the same value.
        diffArraysByKey: diffArraysByKey,
        drop: drop,
        dropLast: dropLast,
        dropLastWhile: dropLastWhile,
        dropWhile: dropWhile,
        ensureArray: ensureArray,
        fillRange: fillRange,
        findDuplicateIndexes: bind({
            implementation: findDuplicateIndexes,
            config: resolved,
            fields: ["equals"],
            acceptsBareArray: true,
        }),
        findDuplicateItems: bind({
            implementation: findDuplicateItems,
            config: resolved,
            fields: ["equals"],
            acceptsBareArray: true,
        }),
        findIndexes: findIndexes,
        flatten: flatten,
        flattenDeep: flattenDeep,
        flattenTree: flattenTree,
        getAt: getAt,
        getBestItem: getBestItem,
        getDifference: bind({
            implementation: getDifference,
            config: resolved,
            fields: ["equals"],
            acceptsBareArray: false,
        }),
        getExtent: getExtent,
        getFirst: getFirst,
        getFrequencies: getFrequencies,
        getIndexOf: bind({
            implementation: getIndexOf,
            config: resolved,
            fields: ["equals"],
            acceptsBareArray: false,
        }),
        getInitial: getInitial,
        getIntersection: bind({
            implementation: getIntersection,
            config: resolved,
            fields: ["equals"],
            acceptsBareArray: true,
            bareField: "arrays",
        }),
        getItemsAt: getItemsAt,
        getLast: getLast,
        getLastIndexOf: bind({
            implementation: getLastIndexOf,
            config: resolved,
            fields: ["equals"],
            acceptsBareArray: false,
        }),
        getLength: getLength,
        getLongestCommonPrefix: bind({
            implementation: getLongestCommonPrefix,
            config: resolved,
            fields: ["equals"],
            acceptsBareArray: false,
        }),
        getLongestCommonSubsequence: bind({
            implementation: getLongestCommonSubsequence,
            config: resolved,
            fields: ["equals"],
            acceptsBareArray: false,
        }),
        getLongestCommonSuffix: bind({
            implementation: getLongestCommonSuffix,
            config: resolved,
            fields: ["equals"],
            acceptsBareArray: false,
        }),
        getMax: getMax,
        getMean: getMean,
        getMedian: getMedian,
        getMin: getMin,
        getMode: getMode,
        getOffsetItems: getOffsetItems,
        getPageItems: getPageItems,
        getPercentile: getPercentile,
        getProduct: getProduct,
        getRunningTotals: getRunningTotals,
        getSortedInsertIndex: bind({
            implementation: getSortedInsertIndex,
            config: resolved,
            fields: ["locale", "numeric", "sensitivity", "nulls"],
            acceptsBareArray: false,
        }),
        getSortedLastInsertIndex: bind({
            implementation: getSortedLastInsertIndex,
            config: resolved,
            fields: ["locale", "numeric", "sensitivity", "nulls"],
            acceptsBareArray: false,
        }),
        getStandardDeviation: getStandardDeviation,
        getSum: getSum,
        getSymmetricDifference: bind({
            implementation: getSymmetricDifference,
            config: resolved,
            fields: ["equals"],
            acceptsBareArray: true,
            bareField: "arrays",
        }),
        getTail: getTail,
        getUnion: bind({
            implementation: getUnion,
            config: resolved,
            fields: ["equals"],
            acceptsBareArray: true,
            bareField: "arrays",
        }),
        getUniqueItems: bind({
            implementation: getUniqueItems,
            config: resolved,
            fields: ["equals"],
            acceptsBareArray: true,
        }),
        getUniqueItemsBy: getUniqueItemsBy,
        getUniqueSorted: getUniqueSorted,
        getVariance: getVariance,
        getWindowAggregates: getWindowAggregates,
        groupBy: groupBy,
        groupByKeys: groupByKeys,
        hasAtLeast: hasAtLeast,
        indexBy: indexBy,
        insertItem: insertItem,
        insertItems: insertItems,
        insertSorted: bind({
            implementation: insertSorted,
            config: resolved,
            fields: ["locale", "numeric", "sensitivity", "nulls"],
            acceptsBareArray: false,
        }),
        interleave: interleave,
        intersperse: intersperse,
        isArrayLike: isArrayLike,
        isDisjoint: bind({
            implementation: isDisjoint,
            config: resolved,
            fields: ["equals"],
            acceptsBareArray: false,
        }),
        isEmptyArray: isEmptyArray,
        isEqualArray: bind({
            implementation: isEqualArray,
            config: resolved,
            fields: ["equals"],
            acceptsBareArray: false,
        }),
        isNonEmptyArray: isNonEmptyArray,
        isPermutationOf: bind({
            implementation: isPermutationOf,
            config: resolved,
            fields: ["equals"],
            acceptsBareArray: false,
        }),
        isSorted: bind({
            implementation: isSorted,
            config: resolved,
            fields: ["locale", "numeric", "sensitivity", "nulls"],
            acceptsBareArray: true,
        }),
        isSubset: bind({
            implementation: isSubset,
            config: resolved,
            fields: ["equals"],
            acceptsBareArray: false,
        }),
        isSuperset: bind({
            implementation: isSuperset,
            config: resolved,
            fields: ["equals"],
            acceptsBareArray: false,
        }),
        isTypedArray: isTypedArray,
        isUnique: bind({
            implementation: isUnique,
            config: resolved,
            fields: ["equals"],
            acceptsBareArray: true,
        }),
        joinItems: joinItems,
        mergeSorted: bind({
            implementation: mergeSorted,
            config: resolved,
            fields: ["locale", "numeric", "sensitivity", "nulls"],
            acceptsBareArray: false,
        }),
        moveItem: moveItem,
        padArrayEnd: padArrayEnd,
        padArrayStart: padArrayStart,
        paginate: paginate,
        partition: partition,
        partitionBy: partitionBy,
        rejectItems: rejectItems,
        removeAt: removeAt,
        removeAtIndexes: removeAtIndexes,
        removeItems: bind({
            implementation: removeItems,
            config: resolved,
            fields: ["equals"],
            acceptsBareArray: false,
        }),
        repeatArray: repeatArray,
        repeatItem: repeatItem,
        replaceItem: bind({
            implementation: replaceItem,
            config: resolved,
            fields: ["equals"],
            acceptsBareArray: false,
        }),
        rotateItems: rotateItems,
        sampleItem: bind({
            implementation: sampleItem,
            config: resolved,
            fields: ["random"],
            acceptsBareArray: true,
        }),
        sampleItems: bind({
            implementation: sampleItems,
            config: resolved,
            fields: ["random"],
            acceptsBareArray: false,
        }),
        sampleWeighted: bind({
            implementation: sampleWeighted,
            config: resolved,
            fields: ["random"],
            acceptsBareArray: false,
        }),
        setAt: setAt,
        shuffleItems: bind({
            implementation: shuffleItems,
            config: resolved,
            fields: ["random"],
            acceptsBareArray: true,
        }),
        sliceArray: sliceArray,
        sortBy: bind({
            implementation: sortBy,
            config: resolved,
            fields: ["locale", "numeric", "sensitivity", "nulls"],
            acceptsBareArray: false,
        }),
        sortNatural: bind({
            implementation: sortNatural,
            config: resolved,
            fields: ["locale", "numeric", "sensitivity", "nulls"],
            acceptsBareArray: true,
        }),
        splitAt: splitAt,
        splitWhen: splitWhen,
        swapItems: swapItems,
        take: take,
        takeLast: takeLast,
        takeLastWhile: takeLastWhile,
        takeWhile: takeWhile,
        toArray: toArray,
        toggleItem: bind({
            implementation: toggleItem,
            config: resolved,
            fields: ["equals"],
            acceptsBareArray: false,
        }),
        transpose: transpose,
        unzip: unzip,
        unzipWith: unzipWith,
        updateAt: updateAt,
        updateWhere: updateWhere,
        withoutValues: bind({
            implementation: withoutValues,
            config: resolved,
            fields: ["equals"],
            acceptsBareArray: false,
        }),
        zip: zip,
        zipToObject: zipToObject,
        zipWith: zipWith,
    };

    return Object.freeze(toolkit);
}

/**
 * Calls `implementation` with instance defaults filled in.
 *
 * A bare array becomes `{ array }`, or `{ arrays }` when `bareField` says
 * so, when the function has that overload. Fields the call already set are
 * left alone.
 */
function bind<FunctionType extends (input: never) => unknown>({
    implementation,
    config,
    fields,
    acceptsBareArray,
    bareField = "array",
}: {
    implementation: FunctionType;
    config: ResolvedArrayConfigType;
    fields: readonly (keyof ResolvedArrayConfigType)[];
    acceptsBareArray: boolean;
    bareField?: "array" | "arrays";
}): FunctionType {
    if (!fields.some((field) => config[field] !== undefined)) {
        return implementation;
    }

    const call = implementation as unknown as (value: unknown) => unknown;

    return ((input: unknown) => {
        if (acceptsBareArray && Array.isArray(input)) {
            const callArguments: Record<string, unknown> = {
                [bareField]: input,
            };
            assignConfigDefaults({ callArguments, config, fields });
            return call(callArguments);
        }

        if (
            input !== null &&
            typeof input === "object" &&
            !Array.isArray(input)
        ) {
            // A child of the input, not a spread copy, so fields the input
            // inherits (a getter on a class, for example) are still read.
            const callArguments = Object.create(input) as Record<
                string,
                unknown
            >;
            assignConfigDefaults({ callArguments, config, fields });

            return call(callArguments);
        }

        return call(input);
    }) as unknown as FunctionType;
}
