import type { applyArrayPatch } from "../apply-array-patch/apply-array-patch.js";
import type { binItems } from "../bin-items/bin-items.js";
import type { binarySearch } from "../binary-search/binary-search.js";
import type { chunk } from "../chunk/chunk.js";
import type { chunkBy } from "../chunk-by/chunk-by.js";
import type { compact } from "../compact/compact.js";
import type { compactNullish } from "../compact-nullish/compact-nullish.js";
import type { concatArrays } from "../concat-arrays/concat-arrays.js";
import type { countBy } from "../count-by/count-by.js";
import type { countOccurrences } from "../count-occurrences/count-occurrences.js";
import type { createComparator } from "../create-comparator/create-comparator.js";
import type { createRange } from "../create-range/create-range.js";
import type { createTimes } from "../create-times/create-times.js";
import type { createWindows } from "../create-windows/create-windows.js";
import type { cycleItems } from "../cycle-items/cycle-items.js";
import type { diffArraySequence } from "../diff-array-sequence/diff-array-sequence.js";
import type { diffArrays } from "../diff-arrays/diff-arrays.js";
import type { diffArraysByKey } from "../diff-arrays-by-key/diff-arrays-by-key.js";
import type { drop } from "../drop/drop.js";
import type { dropLast } from "../drop-last/drop-last.js";
import type { dropLastWhile } from "../drop-last-while/drop-last-while.js";
import type { dropWhile } from "../drop-while/drop-while.js";
import type { ensureArray } from "../ensure-array/ensure-array.js";
import type { fillRange } from "../fill-range/fill-range.js";
import type { findDuplicateIndexes } from "../find-duplicate-indexes/find-duplicate-indexes.js";
import type { findDuplicateItems } from "../find-duplicate-items/find-duplicate-items.js";
import type { findIndexes } from "../find-indexes/find-indexes.js";
import type { flatten } from "../flatten/flatten.js";
import type { flattenDeep } from "../flatten-deep/flatten-deep.js";
import type { flattenTree } from "../flatten-tree/flatten-tree.js";
import type { getAt } from "../get-at/get-at.js";
import type { getBestItem } from "../get-best-item/get-best-item.js";
import type { getDifference } from "../get-difference/get-difference.js";
import type { getExtent } from "../get-extent/get-extent.js";
import type { getFirst } from "../get-first/get-first.js";
import type { getFrequencies } from "../get-frequencies/get-frequencies.js";
import type { getIndexOf } from "../get-index-of/get-index-of.js";
import type { getInitial } from "../get-initial/get-initial.js";
import type { getIntersection } from "../get-intersection/get-intersection.js";
import type { getItemsAt } from "../get-items-at/get-items-at.js";
import type { getLast } from "../get-last/get-last.js";
import type { getLastIndexOf } from "../get-last-index-of/get-last-index-of.js";
import type { getLength } from "../get-length/get-length.js";
import type { getLongestCommonPrefix } from "../get-longest-common-prefix/get-longest-common-prefix.js";
import type { getLongestCommonSubsequence } from "../get-longest-common-subsequence/get-longest-common-subsequence.js";
import type { getLongestCommonSuffix } from "../get-longest-common-suffix/get-longest-common-suffix.js";
import type { getMax } from "../get-max/get-max.js";
import type { getMean } from "../get-mean/get-mean.js";
import type { getMedian } from "../get-median/get-median.js";
import type { getMin } from "../get-min/get-min.js";
import type { getMode } from "../get-mode/get-mode.js";
import type { getOffsetItems } from "../get-offset-items/get-offset-items.js";
import type { getPageItems } from "../get-page-items/get-page-items.js";
import type { getPercentile } from "../get-percentile/get-percentile.js";
import type { getProduct } from "../get-product/get-product.js";
import type { getRunningTotals } from "../get-running-totals/get-running-totals.js";
import type { getSortedInsertIndex } from "../get-sorted-insert-index/get-sorted-insert-index.js";
import type { getSortedLastInsertIndex } from "../get-sorted-last-insert-index/get-sorted-last-insert-index.js";
import type { getStandardDeviation } from "../get-standard-deviation/get-standard-deviation.js";
import type { getSum } from "../get-sum/get-sum.js";
import type { getSymmetricDifference } from "../get-symmetric-difference/get-symmetric-difference.js";
import type { getTail } from "../get-tail/get-tail.js";
import type { getUnion } from "../get-union/get-union.js";
import type { getUniqueItems } from "../get-unique-items/get-unique-items.js";
import type { getUniqueItemsBy } from "../get-unique-items-by/get-unique-items-by.js";
import type { getUniqueSorted } from "../get-unique-sorted/get-unique-sorted.js";
import type { getVariance } from "../get-variance/get-variance.js";
import type { getWindowAggregates } from "../get-window-aggregates/get-window-aggregates.js";
import type { groupBy } from "../group-by/group-by.js";
import type { groupByKeys } from "../group-by-keys/group-by-keys.js";
import type { hasAtLeast } from "../has-at-least/has-at-least.js";
import type { indexBy } from "../index-by/index-by.js";
import type { insertItem } from "../insert-item/insert-item.js";
import type { insertItems } from "../insert-items/insert-items.js";
import type { insertSorted } from "../insert-sorted/insert-sorted.js";
import type { interleave } from "../interleave/interleave.js";
import type { intersperse } from "../intersperse/intersperse.js";
import type { isArrayLike } from "../is-array-like/is-array-like.js";
import type { isDisjoint } from "../is-disjoint/is-disjoint.js";
import type { isEmptyArray } from "../is-empty-array/is-empty-array.js";
import type { isEqualArray } from "../is-equal-array/is-equal-array.js";
import type { isNonEmptyArray } from "../is-non-empty-array/is-non-empty-array.js";
import type { isPermutationOf } from "../is-permutation-of/is-permutation-of.js";
import type { isSorted } from "../is-sorted/is-sorted.js";
import type { isSubset } from "../is-subset/is-subset.js";
import type { isSuperset } from "../is-superset/is-superset.js";
import type { isTypedArray } from "../is-typed-array/is-typed-array.js";
import type { isUnique } from "../is-unique/is-unique.js";
import type { joinItems } from "../join-items/join-items.js";
import type { mergeSorted } from "../merge-sorted/merge-sorted.js";
import type { moveItem } from "../move-item/move-item.js";
import type { padArrayEnd } from "../pad-array-end/pad-array-end.js";
import type { padArrayStart } from "../pad-array-start/pad-array-start.js";
import type { paginate } from "../paginate/paginate.js";
import type { partition } from "../partition/partition.js";
import type { partitionBy } from "../partition-by/partition-by.js";
import type { rejectItems } from "../reject-items/reject-items.js";
import type { removeAt } from "../remove-at/remove-at.js";
import type { removeAtIndexes } from "../remove-at-indexes/remove-at-indexes.js";
import type { removeItems } from "../remove-items/remove-items.js";
import type { repeatArray } from "../repeat-array/repeat-array.js";
import type { repeatItem } from "../repeat-item/repeat-item.js";
import type { replaceItem } from "../replace-item/replace-item.js";
import type { rotateItems } from "../rotate-items/rotate-items.js";
import type { sampleItem } from "../sample-item/sample-item.js";
import type { sampleItems } from "../sample-items/sample-items.js";
import type { sampleWeighted } from "../sample-weighted/sample-weighted.js";
import type { setAt } from "../set-at/set-at.js";
import type { shuffleItems } from "../shuffle-items/shuffle-items.js";
import type { sliceArray } from "../slice-array/slice-array.js";
import type { sortBy } from "../sort-by/sort-by.js";
import type { sortNatural } from "../sort-natural/sort-natural.js";
import type { splitAt } from "../split-at/split-at.js";
import type { splitWhen } from "../split-when/split-when.js";
import type { swapItems } from "../swap-items/swap-items.js";
import type { take } from "../take/take.js";
import type { takeLast } from "../take-last/take-last.js";
import type { takeLastWhile } from "../take-last-while/take-last-while.js";
import type { takeWhile } from "../take-while/take-while.js";
import type { toArray } from "../to-array/to-array.js";
import type { toggleItem } from "../toggle-item/toggle-item.js";
import type { transpose } from "../transpose/transpose.js";
import type { unzip } from "../unzip/unzip.js";
import type { unzipWith } from "../unzip-with/unzip-with.js";
import type { updateAt } from "../update-at/update-at.js";
import type { updateWhere } from "../update-where/update-where.js";
import type { withoutValues } from "../without-values/without-values.js";
import type { zip } from "../zip/zip.js";
import type { zipToObject } from "../zip-to-object/zip-to-object.js";
import type { zipWith } from "../zip-with/zip-with.js";

/**
 * Every root function, with instance defaults already applied.
 *
 * Config fields stay optional on each method. A per-call value replaces the
 * instance value. `createArray` itself is not included.
 */
export type ArrayToolkitType = {
    /** `applyArrayPatch` with the instance defaults applied where that function reads them. */
    readonly applyArrayPatch: typeof applyArrayPatch;
    /** `binItems` with the instance defaults applied where that function reads them. */
    readonly binItems: typeof binItems;
    /** `binarySearch` with the instance defaults applied where that function reads them. */
    readonly binarySearch: typeof binarySearch;
    /** `chunk` with the instance defaults applied where that function reads them. */
    readonly chunk: typeof chunk;
    /** `chunkBy` with the instance defaults applied where that function reads them. */
    readonly chunkBy: typeof chunkBy;
    /** `compact` with the instance defaults applied where that function reads them. */
    readonly compact: typeof compact;
    /** `compactNullish` with the instance defaults applied where that function reads them. */
    readonly compactNullish: typeof compactNullish;
    /** `concatArrays` with the instance defaults applied where that function reads them. */
    readonly concatArrays: typeof concatArrays;
    /** `countBy` with the instance defaults applied where that function reads them. */
    readonly countBy: typeof countBy;
    /** `countOccurrences` with the instance defaults applied where that function reads them. */
    readonly countOccurrences: typeof countOccurrences;
    /** `createComparator` with the instance defaults applied where that function reads them. */
    readonly createComparator: typeof createComparator;
    /** `createRange` with the instance defaults applied where that function reads them. */
    readonly createRange: typeof createRange;
    /** `createTimes` with the instance defaults applied where that function reads them. */
    readonly createTimes: typeof createTimes;
    /** `createWindows` with the instance defaults applied where that function reads them. */
    readonly createWindows: typeof createWindows;
    /** `cycleItems` with the instance defaults applied where that function reads them. */
    readonly cycleItems: typeof cycleItems;
    /** `diffArraySequence` with the instance defaults applied where that function reads them. */
    readonly diffArraySequence: typeof diffArraySequence;
    /** `diffArrays` with the instance defaults applied where that function reads them. */
    readonly diffArrays: typeof diffArrays;
    /** `diffArraysByKey`, unchanged: its `equals` compares items that share a key, so the instance `equals` is not bound. */
    readonly diffArraysByKey: typeof diffArraysByKey;
    /** `drop` with the instance defaults applied where that function reads them. */
    readonly drop: typeof drop;
    /** `dropLast` with the instance defaults applied where that function reads them. */
    readonly dropLast: typeof dropLast;
    /** `dropLastWhile` with the instance defaults applied where that function reads them. */
    readonly dropLastWhile: typeof dropLastWhile;
    /** `dropWhile` with the instance defaults applied where that function reads them. */
    readonly dropWhile: typeof dropWhile;
    /** `ensureArray` with the instance defaults applied where that function reads them. */
    readonly ensureArray: typeof ensureArray;
    /** `fillRange` with the instance defaults applied where that function reads them. */
    readonly fillRange: typeof fillRange;
    /** `findDuplicateIndexes` with the instance defaults applied where that function reads them. */
    readonly findDuplicateIndexes: typeof findDuplicateIndexes;
    /** `findDuplicateItems` with the instance defaults applied where that function reads them. */
    readonly findDuplicateItems: typeof findDuplicateItems;
    /** `findIndexes` with the instance defaults applied where that function reads them. */
    readonly findIndexes: typeof findIndexes;
    /** `flatten` with the instance defaults applied where that function reads them. */
    readonly flatten: typeof flatten;
    /** `flattenDeep` with the instance defaults applied where that function reads them. */
    readonly flattenDeep: typeof flattenDeep;
    /** `flattenTree` with the instance defaults applied where that function reads them. */
    readonly flattenTree: typeof flattenTree;
    /** `getAt` with the instance defaults applied where that function reads them. */
    readonly getAt: typeof getAt;
    /** `getBestItem` with the instance defaults applied where that function reads them. */
    readonly getBestItem: typeof getBestItem;
    /** `getDifference` with the instance defaults applied where that function reads them. */
    readonly getDifference: typeof getDifference;
    /** `getExtent` with the instance defaults applied where that function reads them. */
    readonly getExtent: typeof getExtent;
    /** `getFirst` with the instance defaults applied where that function reads them. */
    readonly getFirst: typeof getFirst;
    /** `getFrequencies` with the instance defaults applied where that function reads them. */
    readonly getFrequencies: typeof getFrequencies;
    /** `getIndexOf` with the instance defaults applied where that function reads them. */
    readonly getIndexOf: typeof getIndexOf;
    /** `getInitial` with the instance defaults applied where that function reads them. */
    readonly getInitial: typeof getInitial;
    /** `getIntersection` with the instance defaults applied where that function reads them. */
    readonly getIntersection: typeof getIntersection;
    /** `getItemsAt` with the instance defaults applied where that function reads them. */
    readonly getItemsAt: typeof getItemsAt;
    /** `getLast` with the instance defaults applied where that function reads them. */
    readonly getLast: typeof getLast;
    /** `getLastIndexOf` with the instance defaults applied where that function reads them. */
    readonly getLastIndexOf: typeof getLastIndexOf;
    /** `getLength` with the instance defaults applied where that function reads them. */
    readonly getLength: typeof getLength;
    /** `getLongestCommonPrefix` with the instance defaults applied where that function reads them. */
    readonly getLongestCommonPrefix: typeof getLongestCommonPrefix;
    /** `getLongestCommonSubsequence` with the instance defaults applied where that function reads them. */
    readonly getLongestCommonSubsequence: typeof getLongestCommonSubsequence;
    /** `getLongestCommonSuffix` with the instance defaults applied where that function reads them. */
    readonly getLongestCommonSuffix: typeof getLongestCommonSuffix;
    /** `getMax` with the instance defaults applied where that function reads them. */
    readonly getMax: typeof getMax;
    /** `getMean` with the instance defaults applied where that function reads them. */
    readonly getMean: typeof getMean;
    /** `getMedian` with the instance defaults applied where that function reads them. */
    readonly getMedian: typeof getMedian;
    /** `getMin` with the instance defaults applied where that function reads them. */
    readonly getMin: typeof getMin;
    /** `getMode` with the instance defaults applied where that function reads them. */
    readonly getMode: typeof getMode;
    /** `getOffsetItems` with the instance defaults applied where that function reads them. */
    readonly getOffsetItems: typeof getOffsetItems;
    /** `getPageItems` with the instance defaults applied where that function reads them. */
    readonly getPageItems: typeof getPageItems;
    /** `getPercentile` with the instance defaults applied where that function reads them. */
    readonly getPercentile: typeof getPercentile;
    /** `getProduct` with the instance defaults applied where that function reads them. */
    readonly getProduct: typeof getProduct;
    /** `getRunningTotals` with the instance defaults applied where that function reads them. */
    readonly getRunningTotals: typeof getRunningTotals;
    /** `getSortedInsertIndex` with the instance defaults applied where that function reads them. */
    readonly getSortedInsertIndex: typeof getSortedInsertIndex;
    /** `getSortedLastInsertIndex` with the instance defaults applied where that function reads them. */
    readonly getSortedLastInsertIndex: typeof getSortedLastInsertIndex;
    /** `getStandardDeviation` with the instance defaults applied where that function reads them. */
    readonly getStandardDeviation: typeof getStandardDeviation;
    /** `getSum` with the instance defaults applied where that function reads them. */
    readonly getSum: typeof getSum;
    /** `getSymmetricDifference` with the instance defaults applied where that function reads them. */
    readonly getSymmetricDifference: typeof getSymmetricDifference;
    /** `getTail` with the instance defaults applied where that function reads them. */
    readonly getTail: typeof getTail;
    /** `getUnion` with the instance defaults applied where that function reads them. */
    readonly getUnion: typeof getUnion;
    /** `getUniqueItems` with the instance defaults applied where that function reads them. */
    readonly getUniqueItems: typeof getUniqueItems;
    /** `getUniqueItemsBy` with the instance defaults applied where that function reads them. */
    readonly getUniqueItemsBy: typeof getUniqueItemsBy;
    /** `getUniqueSorted` with the instance defaults applied where that function reads them. */
    readonly getUniqueSorted: typeof getUniqueSorted;
    /** `getVariance` with the instance defaults applied where that function reads them. */
    readonly getVariance: typeof getVariance;
    /** `getWindowAggregates` with the instance defaults applied where that function reads them. */
    readonly getWindowAggregates: typeof getWindowAggregates;
    /** `groupBy` with the instance defaults applied where that function reads them. */
    readonly groupBy: typeof groupBy;
    /** `groupByKeys` with the instance defaults applied where that function reads them. */
    readonly groupByKeys: typeof groupByKeys;
    /** `hasAtLeast` with the instance defaults applied where that function reads them. */
    readonly hasAtLeast: typeof hasAtLeast;
    /** `indexBy` with the instance defaults applied where that function reads them. */
    readonly indexBy: typeof indexBy;
    /** `insertItem` with the instance defaults applied where that function reads them. */
    readonly insertItem: typeof insertItem;
    /** `insertItems` with the instance defaults applied where that function reads them. */
    readonly insertItems: typeof insertItems;
    /** `insertSorted` with the instance defaults applied where that function reads them. */
    readonly insertSorted: typeof insertSorted;
    /** `interleave` with the instance defaults applied where that function reads them. */
    readonly interleave: typeof interleave;
    /** `intersperse` with the instance defaults applied where that function reads them. */
    readonly intersperse: typeof intersperse;
    /** `isArrayLike` with the instance defaults applied where that function reads them. */
    readonly isArrayLike: typeof isArrayLike;
    /** `isDisjoint` with the instance defaults applied where that function reads them. */
    readonly isDisjoint: typeof isDisjoint;
    /** `isEmptyArray` with the instance defaults applied where that function reads them. */
    readonly isEmptyArray: typeof isEmptyArray;
    /** `isEqualArray` with the instance defaults applied where that function reads them. */
    readonly isEqualArray: typeof isEqualArray;
    /** `isNonEmptyArray` with the instance defaults applied where that function reads them. */
    readonly isNonEmptyArray: typeof isNonEmptyArray;
    /** `isPermutationOf` with the instance defaults applied where that function reads them. */
    readonly isPermutationOf: typeof isPermutationOf;
    /** `isSorted` with the instance defaults applied where that function reads them. */
    readonly isSorted: typeof isSorted;
    /** `isSubset` with the instance defaults applied where that function reads them. */
    readonly isSubset: typeof isSubset;
    /** `isSuperset` with the instance defaults applied where that function reads them. */
    readonly isSuperset: typeof isSuperset;
    /** `isTypedArray` with the instance defaults applied where that function reads them. */
    readonly isTypedArray: typeof isTypedArray;
    /** `isUnique` with the instance defaults applied where that function reads them. */
    readonly isUnique: typeof isUnique;
    /** `joinItems` with the instance defaults applied where that function reads them. */
    readonly joinItems: typeof joinItems;
    /** `mergeSorted` with the instance defaults applied where that function reads them. */
    readonly mergeSorted: typeof mergeSorted;
    /** `moveItem` with the instance defaults applied where that function reads them. */
    readonly moveItem: typeof moveItem;
    /** `padArrayEnd` with the instance defaults applied where that function reads them. */
    readonly padArrayEnd: typeof padArrayEnd;
    /** `padArrayStart` with the instance defaults applied where that function reads them. */
    readonly padArrayStart: typeof padArrayStart;
    /** `paginate` with the instance defaults applied where that function reads them. */
    readonly paginate: typeof paginate;
    /** `partition` with the instance defaults applied where that function reads them. */
    readonly partition: typeof partition;
    /** `partitionBy` with the instance defaults applied where that function reads them. */
    readonly partitionBy: typeof partitionBy;
    /** `rejectItems` with the instance defaults applied where that function reads them. */
    readonly rejectItems: typeof rejectItems;
    /** `removeAt` with the instance defaults applied where that function reads them. */
    readonly removeAt: typeof removeAt;
    /** `removeAtIndexes` with the instance defaults applied where that function reads them. */
    readonly removeAtIndexes: typeof removeAtIndexes;
    /** `removeItems` with the instance defaults applied where that function reads them. */
    readonly removeItems: typeof removeItems;
    /** `repeatArray` with the instance defaults applied where that function reads them. */
    readonly repeatArray: typeof repeatArray;
    /** `repeatItem` with the instance defaults applied where that function reads them. */
    readonly repeatItem: typeof repeatItem;
    /** `replaceItem` with the instance defaults applied where that function reads them. */
    readonly replaceItem: typeof replaceItem;
    /** `rotateItems` with the instance defaults applied where that function reads them. */
    readonly rotateItems: typeof rotateItems;
    /** `sampleItem` with the instance defaults applied where that function reads them. */
    readonly sampleItem: typeof sampleItem;
    /** `sampleItems` with the instance defaults applied where that function reads them. */
    readonly sampleItems: typeof sampleItems;
    /** `sampleWeighted` with the instance defaults applied where that function reads them. */
    readonly sampleWeighted: typeof sampleWeighted;
    /** `setAt` with the instance defaults applied where that function reads them. */
    readonly setAt: typeof setAt;
    /** `shuffleItems` with the instance defaults applied where that function reads them. */
    readonly shuffleItems: typeof shuffleItems;
    /** `sliceArray` with the instance defaults applied where that function reads them. */
    readonly sliceArray: typeof sliceArray;
    /** `sortBy` with the instance defaults applied where that function reads them. */
    readonly sortBy: typeof sortBy;
    /** `sortNatural` with the instance defaults applied where that function reads them. */
    readonly sortNatural: typeof sortNatural;
    /** `splitAt` with the instance defaults applied where that function reads them. */
    readonly splitAt: typeof splitAt;
    /** `splitWhen` with the instance defaults applied where that function reads them. */
    readonly splitWhen: typeof splitWhen;
    /** `swapItems` with the instance defaults applied where that function reads them. */
    readonly swapItems: typeof swapItems;
    /** `take` with the instance defaults applied where that function reads them. */
    readonly take: typeof take;
    /** `takeLast` with the instance defaults applied where that function reads them. */
    readonly takeLast: typeof takeLast;
    /** `takeLastWhile` with the instance defaults applied where that function reads them. */
    readonly takeLastWhile: typeof takeLastWhile;
    /** `takeWhile` with the instance defaults applied where that function reads them. */
    readonly takeWhile: typeof takeWhile;
    /** `toArray` with the instance defaults applied where that function reads them. */
    readonly toArray: typeof toArray;
    /** `toggleItem` with the instance defaults applied where that function reads them. */
    readonly toggleItem: typeof toggleItem;
    /** `transpose` with the instance defaults applied where that function reads them. */
    readonly transpose: typeof transpose;
    /** `unzip` with the instance defaults applied where that function reads them. */
    readonly unzip: typeof unzip;
    /** `unzipWith` with the instance defaults applied where that function reads them. */
    readonly unzipWith: typeof unzipWith;
    /** `updateAt` with the instance defaults applied where that function reads them. */
    readonly updateAt: typeof updateAt;
    /** `updateWhere` with the instance defaults applied where that function reads them. */
    readonly updateWhere: typeof updateWhere;
    /** `withoutValues` with the instance defaults applied where that function reads them. */
    readonly withoutValues: typeof withoutValues;
    /** `zip` with the instance defaults applied where that function reads them. */
    readonly zip: typeof zip;
    /** `zipToObject` with the instance defaults applied where that function reads them. */
    readonly zipToObject: typeof zipToObject;
    /** `zipWith` with the instance defaults applied where that function reads them. */
    readonly zipWith: typeof zipWith;
};
