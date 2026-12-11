/**
 * Public entry for `@sgx4u/array`. Re-exports only.
 */
export type { IterateeType, PredicateType } from "./types/iteratee.type.js";
export type { EqualsType } from "./types/equals.type.js";
export type { NonEmptyArrayType } from "./types/non-empty-array.type.js";
export type { DirectionType, SortKeyType } from "./types/sort.type.js";
export type { PageResultType } from "./types/page.type.js";
export type { ArrayPatchType, KeyedArrayDiffType } from "./types/patch.type.js";
export type {
    HistogramBinType,
    WindowAggregateType,
} from "./types/aggregate.type.js";
export type { ArrayConfigType } from "./types/config.type.js";

export { applyArrayPatch } from "./apply-array-patch/apply-array-patch.js";
export type { ApplyArrayPatchArgumentsType } from "./apply-array-patch/apply-array-patch.type.js";
export { binarySearch } from "./binary-search/binary-search.js";
export type { BinarySearchArgumentsType } from "./binary-search/binary-search.type.js";
export { binItems } from "./bin-items/bin-items.js";
export type { BinItemsArgumentsType } from "./bin-items/bin-items.type.js";
export { chunk } from "./chunk/chunk.js";
export type { ChunkArgumentsType } from "./chunk/chunk.type.js";
export { chunkBy } from "./chunk-by/chunk-by.js";
export type { ChunkByArgumentsType } from "./chunk-by/chunk-by.type.js";
export { compact } from "./compact/compact.js";
export type { FalsyType } from "./compact/compact.type.js";
export { compactNullish } from "./compact-nullish/compact-nullish.js";
export { concatArrays } from "./concat-arrays/concat-arrays.js";
export type { ConcatArraysArgumentsType } from "./concat-arrays/concat-arrays.type.js";
export { countBy } from "./count-by/count-by.js";
export type { CountByArgumentsType } from "./count-by/count-by.type.js";
export { countOccurrences } from "./count-occurrences/count-occurrences.js";
export type { CountOccurrencesArgumentsType } from "./count-occurrences/count-occurrences.type.js";
export { createArray } from "./create-array/create-array.js";
export type { ArrayToolkitType } from "./create-array/create-array.type.js";
export { createComparator } from "./create-comparator/create-comparator.js";
export type { CreateComparatorArgumentsType } from "./create-comparator/create-comparator.type.js";
export { createRange } from "./create-range/create-range.js";
export type { CreateRangeArgumentsType } from "./create-range/create-range.type.js";
export { createTimes } from "./create-times/create-times.js";
export type { CreateTimesArgumentsType } from "./create-times/create-times.type.js";
export { createWindows } from "./create-windows/create-windows.js";
export type { CreateWindowsArgumentsType } from "./create-windows/create-windows.type.js";
export { cycleItems } from "./cycle-items/cycle-items.js";
export type { CycleItemsArgumentsType } from "./cycle-items/cycle-items.type.js";
export { diffArrays } from "./diff-arrays/diff-arrays.js";
export type {
    ArrayMultisetDiffType,
    DiffArraysArgumentsType,
} from "./diff-arrays/diff-arrays.type.js";
export { diffArraysByKey } from "./diff-arrays-by-key/diff-arrays-by-key.js";
export type { DiffArraysByKeyArgumentsType } from "./diff-arrays-by-key/diff-arrays-by-key.type.js";
export { diffArraySequence } from "./diff-array-sequence/diff-array-sequence.js";
export type { DiffArraySequenceArgumentsType } from "./diff-array-sequence/diff-array-sequence.type.js";
export { drop } from "./drop/drop.js";
export type { DropArgumentsType } from "./drop/drop.type.js";
export { dropLast } from "./drop-last/drop-last.js";
export type { DropLastArgumentsType } from "./drop-last/drop-last.type.js";
export { dropLastWhile } from "./drop-last-while/drop-last-while.js";
export type { DropLastWhileArgumentsType } from "./drop-last-while/drop-last-while.type.js";
export { dropWhile } from "./drop-while/drop-while.js";
export type { DropWhileArgumentsType } from "./drop-while/drop-while.type.js";
export { ensureArray } from "./ensure-array/ensure-array.js";
export { fillRange } from "./fill-range/fill-range.js";
export type { FillRangeArgumentsType } from "./fill-range/fill-range.type.js";
export { findDuplicateIndexes } from "./find-duplicate-indexes/find-duplicate-indexes.js";
export type { FindDuplicateIndexesArgumentsType } from "./find-duplicate-indexes/find-duplicate-indexes.type.js";
export { findDuplicateItems } from "./find-duplicate-items/find-duplicate-items.js";
export type { FindDuplicateItemsArgumentsType } from "./find-duplicate-items/find-duplicate-items.type.js";
export { findIndexes } from "./find-indexes/find-indexes.js";
export type { FindIndexesArgumentsType } from "./find-indexes/find-indexes.type.js";
export { flatten } from "./flatten/flatten.js";
export type { FlattenArgumentsType } from "./flatten/flatten.type.js";
export { flattenDeep } from "./flatten-deep/flatten-deep.js";
export type { FlattenDeepInputType } from "./flatten-deep/flatten-deep.type.js";
export { flattenTree } from "./flatten-tree/flatten-tree.js";
export type { FlattenTreeArgumentsType } from "./flatten-tree/flatten-tree.type.js";
export { getAt } from "./get-at/get-at.js";
export type { GetAtArgumentsType } from "./get-at/get-at.type.js";
export { getBestItem } from "./get-best-item/get-best-item.js";
export type { GetBestItemArgumentsType } from "./get-best-item/get-best-item.type.js";
export { getDifference } from "./get-difference/get-difference.js";
export type { GetDifferenceArgumentsType } from "./get-difference/get-difference.type.js";
export { getExtent } from "./get-extent/get-extent.js";
export type {
    ExtentType,
    GetExtentArgumentsType,
} from "./get-extent/get-extent.type.js";
export { getFirst } from "./get-first/get-first.js";
export type { GetFirstArgumentsType } from "./get-first/get-first.type.js";
export { getFrequencies } from "./get-frequencies/get-frequencies.js";
export type {
    FrequencyEntryType,
    GetFrequenciesArgumentsType,
} from "./get-frequencies/get-frequencies.type.js";
export { getIndexOf } from "./get-index-of/get-index-of.js";
export type { GetIndexOfArgumentsType } from "./get-index-of/get-index-of.type.js";
export { getInitial } from "./get-initial/get-initial.js";
export { getIntersection } from "./get-intersection/get-intersection.js";
export type { GetIntersectionArgumentsType } from "./get-intersection/get-intersection.type.js";
export { getItemsAt } from "./get-items-at/get-items-at.js";
export type { GetItemsAtArgumentsType } from "./get-items-at/get-items-at.type.js";
export { getLast } from "./get-last/get-last.js";
export type { GetLastArgumentsType } from "./get-last/get-last.type.js";
export { getLastIndexOf } from "./get-last-index-of/get-last-index-of.js";
export type { GetLastIndexOfArgumentsType } from "./get-last-index-of/get-last-index-of.type.js";
export { getLength } from "./get-length/get-length.js";
export { getLongestCommonPrefix } from "./get-longest-common-prefix/get-longest-common-prefix.js";
export type { GetLongestCommonPrefixArgumentsType } from "./get-longest-common-prefix/get-longest-common-prefix.type.js";
export { getLongestCommonSubsequence } from "./get-longest-common-subsequence/get-longest-common-subsequence.js";
export type { GetLongestCommonSubsequenceArgumentsType } from "./get-longest-common-subsequence/get-longest-common-subsequence.type.js";
export { getLongestCommonSuffix } from "./get-longest-common-suffix/get-longest-common-suffix.js";
export type { GetLongestCommonSuffixArgumentsType } from "./get-longest-common-suffix/get-longest-common-suffix.type.js";
export { getMax } from "./get-max/get-max.js";
export type { GetMaxArgumentsType } from "./get-max/get-max.type.js";
export { getMean } from "./get-mean/get-mean.js";
export type { GetMeanArgumentsType } from "./get-mean/get-mean.type.js";
export { getMedian } from "./get-median/get-median.js";
export type { GetMedianArgumentsType } from "./get-median/get-median.type.js";
export { getMin } from "./get-min/get-min.js";
export type { GetMinArgumentsType } from "./get-min/get-min.type.js";
export { getMode } from "./get-mode/get-mode.js";
export type { GetModeArgumentsType } from "./get-mode/get-mode.type.js";
export { getOffsetItems } from "./get-offset-items/get-offset-items.js";
export type { GetOffsetItemsArgumentsType } from "./get-offset-items/get-offset-items.type.js";
export { getPageItems } from "./get-page-items/get-page-items.js";
export type { GetPageItemsArgumentsType } from "./get-page-items/get-page-items.type.js";
export { getPercentile } from "./get-percentile/get-percentile.js";
export type {
    PercentileMethodType,
    GetPercentileArgumentsType,
} from "./get-percentile/get-percentile.type.js";
export { getProduct } from "./get-product/get-product.js";
export type { GetProductArgumentsType } from "./get-product/get-product.type.js";
export { getRunningTotals } from "./get-running-totals/get-running-totals.js";
export type { GetRunningTotalsArgumentsType } from "./get-running-totals/get-running-totals.type.js";
export { getSortedInsertIndex } from "./get-sorted-insert-index/get-sorted-insert-index.js";
export type { GetSortedInsertIndexArgumentsType } from "./get-sorted-insert-index/get-sorted-insert-index.type.js";
export { getSortedLastInsertIndex } from "./get-sorted-last-insert-index/get-sorted-last-insert-index.js";
export type { GetSortedLastInsertIndexArgumentsType } from "./get-sorted-last-insert-index/get-sorted-last-insert-index.type.js";
export { getStandardDeviation } from "./get-standard-deviation/get-standard-deviation.js";
export type { GetStandardDeviationArgumentsType } from "./get-standard-deviation/get-standard-deviation.type.js";
export { getSum } from "./get-sum/get-sum.js";
export type { GetSumArgumentsType } from "./get-sum/get-sum.type.js";
export { getSymmetricDifference } from "./get-symmetric-difference/get-symmetric-difference.js";
export type { GetSymmetricDifferenceArgumentsType } from "./get-symmetric-difference/get-symmetric-difference.type.js";
export { getTail } from "./get-tail/get-tail.js";
export { getUnion } from "./get-union/get-union.js";
export type { GetUnionArgumentsType } from "./get-union/get-union.type.js";
export { getUniqueItems } from "./get-unique-items/get-unique-items.js";
export type {
    UniqueKeepType,
    GetUniqueItemsArgumentsType,
} from "./get-unique-items/get-unique-items.type.js";
export { getUniqueItemsBy } from "./get-unique-items-by/get-unique-items-by.js";
export type { GetUniqueItemsByArgumentsType } from "./get-unique-items-by/get-unique-items-by.type.js";
export { getUniqueSorted } from "./get-unique-sorted/get-unique-sorted.js";
export type { GetUniqueSortedArgumentsType } from "./get-unique-sorted/get-unique-sorted.type.js";
export { getVariance } from "./get-variance/get-variance.js";
export type { GetVarianceArgumentsType } from "./get-variance/get-variance.type.js";
export { getWindowAggregates } from "./get-window-aggregates/get-window-aggregates.js";
export type {
    WindowAggregateNameType,
    GetWindowAggregatesArgumentsType,
} from "./get-window-aggregates/get-window-aggregates.type.js";
export { groupBy } from "./group-by/group-by.js";
export type { GroupByArgumentsType } from "./group-by/group-by.type.js";
export { groupByKeys } from "./group-by-keys/group-by-keys.js";
export type { GroupByKeysArgumentsType } from "./group-by-keys/group-by-keys.type.js";
export { hasAtLeast } from "./has-at-least/has-at-least.js";
export type { HasAtLeastArgumentsType } from "./has-at-least/has-at-least.type.js";
export { indexBy } from "./index-by/index-by.js";
export type {
    IndexByConflictType,
    IndexByArgumentsType,
} from "./index-by/index-by.type.js";
export { insertItem } from "./insert-item/insert-item.js";
export type { InsertItemArgumentsType } from "./insert-item/insert-item.type.js";
export { insertItems } from "./insert-items/insert-items.js";
export type { InsertItemsArgumentsType } from "./insert-items/insert-items.type.js";
export { insertSorted } from "./insert-sorted/insert-sorted.js";
export type { InsertSortedArgumentsType } from "./insert-sorted/insert-sorted.type.js";
export { interleave } from "./interleave/interleave.js";
export type { InterleaveArgumentsType } from "./interleave/interleave.type.js";
export { intersperse } from "./intersperse/intersperse.js";
export type { IntersperseArgumentsType } from "./intersperse/intersperse.type.js";
export { isArrayLike } from "./is-array-like/is-array-like.js";
export { isDisjoint } from "./is-disjoint/is-disjoint.js";
export type { IsDisjointArgumentsType } from "./is-disjoint/is-disjoint.type.js";
export { isEmptyArray } from "./is-empty-array/is-empty-array.js";
export { isEqualArray } from "./is-equal-array/is-equal-array.js";
export type { IsEqualArrayArgumentsType } from "./is-equal-array/is-equal-array.type.js";
export { isNonEmptyArray } from "./is-non-empty-array/is-non-empty-array.js";
export { isPermutationOf } from "./is-permutation-of/is-permutation-of.js";
export type { IsPermutationOfArgumentsType } from "./is-permutation-of/is-permutation-of.type.js";
export { isSorted } from "./is-sorted/is-sorted.js";
export type { IsSortedArgumentsType } from "./is-sorted/is-sorted.type.js";
export { isSubset } from "./is-subset/is-subset.js";
export type { IsSubsetArgumentsType } from "./is-subset/is-subset.type.js";
export { isSuperset } from "./is-superset/is-superset.js";
export type { IsSupersetArgumentsType } from "./is-superset/is-superset.type.js";
export { isTypedArray } from "./is-typed-array/is-typed-array.js";
export { isUnique } from "./is-unique/is-unique.js";
export type { IsUniqueArgumentsType } from "./is-unique/is-unique.type.js";
export { joinItems } from "./join-items/join-items.js";
export type { JoinItemsArgumentsType } from "./join-items/join-items.type.js";
export { mergeSorted } from "./merge-sorted/merge-sorted.js";
export type { MergeSortedArgumentsType } from "./merge-sorted/merge-sorted.type.js";
export { moveItem } from "./move-item/move-item.js";
export type { MoveItemArgumentsType } from "./move-item/move-item.type.js";
export { padArrayEnd } from "./pad-array-end/pad-array-end.js";
export type { PadArrayEndArgumentsType } from "./pad-array-end/pad-array-end.type.js";
export { padArrayStart } from "./pad-array-start/pad-array-start.js";
export type { PadArrayStartArgumentsType } from "./pad-array-start/pad-array-start.type.js";
export { paginate } from "./paginate/paginate.js";
export type { PaginateArgumentsType } from "./paginate/paginate.type.js";
export { partition } from "./partition/partition.js";
export type { PartitionArgumentsType } from "./partition/partition.type.js";
export { partitionBy } from "./partition-by/partition-by.js";
export type { PartitionByArgumentsType } from "./partition-by/partition-by.type.js";
export { rejectItems } from "./reject-items/reject-items.js";
export type { RejectItemsArgumentsType } from "./reject-items/reject-items.type.js";
export { removeAt } from "./remove-at/remove-at.js";
export type { RemoveAtArgumentsType } from "./remove-at/remove-at.type.js";
export { removeAtIndexes } from "./remove-at-indexes/remove-at-indexes.js";
export type { RemoveAtIndexesArgumentsType } from "./remove-at-indexes/remove-at-indexes.type.js";
export { removeItems } from "./remove-items/remove-items.js";
export type { RemoveItemsArgumentsType } from "./remove-items/remove-items.type.js";
export { repeatArray } from "./repeat-array/repeat-array.js";
export type { RepeatArrayArgumentsType } from "./repeat-array/repeat-array.type.js";
export { repeatItem } from "./repeat-item/repeat-item.js";
export type { RepeatItemArgumentsType } from "./repeat-item/repeat-item.type.js";
export { replaceItem } from "./replace-item/replace-item.js";
export type { ReplaceItemArgumentsType } from "./replace-item/replace-item.type.js";
export { rotateItems } from "./rotate-items/rotate-items.js";
export type { RotateItemsArgumentsType } from "./rotate-items/rotate-items.type.js";
export { sampleItem } from "./sample-item/sample-item.js";
export type { SampleItemArgumentsType } from "./sample-item/sample-item.type.js";
export { sampleItems } from "./sample-items/sample-items.js";
export type { SampleItemsArgumentsType } from "./sample-items/sample-items.type.js";
export { sampleWeighted } from "./sample-weighted/sample-weighted.js";
export type { SampleWeightedArgumentsType } from "./sample-weighted/sample-weighted.type.js";
export { setAt } from "./set-at/set-at.js";
export type { SetAtArgumentsType } from "./set-at/set-at.type.js";
export { shuffleItems } from "./shuffle-items/shuffle-items.js";
export type { ShuffleItemsArgumentsType } from "./shuffle-items/shuffle-items.type.js";
export { sliceArray } from "./slice-array/slice-array.js";
export type { SliceArrayArgumentsType } from "./slice-array/slice-array.type.js";
export { sortBy } from "./sort-by/sort-by.js";
export type { SortByArgumentsType } from "./sort-by/sort-by.type.js";
export { sortNatural } from "./sort-natural/sort-natural.js";
export type { SortNaturalArgumentsType } from "./sort-natural/sort-natural.type.js";
export { splitAt } from "./split-at/split-at.js";
export type { SplitAtArgumentsType } from "./split-at/split-at.type.js";
export { splitWhen } from "./split-when/split-when.js";
export type { SplitWhenArgumentsType } from "./split-when/split-when.type.js";
export { swapItems } from "./swap-items/swap-items.js";
export type { SwapItemsArgumentsType } from "./swap-items/swap-items.type.js";
export { take } from "./take/take.js";
export type { TakeArgumentsType } from "./take/take.type.js";
export { takeLast } from "./take-last/take-last.js";
export type { TakeLastArgumentsType } from "./take-last/take-last.type.js";
export { takeLastWhile } from "./take-last-while/take-last-while.js";
export type { TakeLastWhileArgumentsType } from "./take-last-while/take-last-while.type.js";
export { takeWhile } from "./take-while/take-while.js";
export type { TakeWhileArgumentsType } from "./take-while/take-while.type.js";
export { toArray } from "./to-array/to-array.js";
export { toggleItem } from "./toggle-item/toggle-item.js";
export type {
    TogglePlacementType,
    ToggleItemArgumentsType,
} from "./toggle-item/toggle-item.type.js";
export { transpose } from "./transpose/transpose.js";
export type { TransposeMatrixType } from "./transpose/transpose.type.js";
export { unzip } from "./unzip/unzip.js";
export type { UnzipRowsType } from "./unzip/unzip.type.js";
export { unzipWith } from "./unzip-with/unzip-with.js";
export type { UnzipWithArgumentsType } from "./unzip-with/unzip-with.type.js";
export { updateAt } from "./update-at/update-at.js";
export type { UpdateAtArgumentsType } from "./update-at/update-at.type.js";
export { updateWhere } from "./update-where/update-where.js";
export type { UpdateWhereArgumentsType } from "./update-where/update-where.type.js";
export { withoutValues } from "./without-values/without-values.js";
export type { WithoutValuesArgumentsType } from "./without-values/without-values.type.js";
export { zip } from "./zip/zip.js";
export type { ZipModeType, ZipArgumentsType } from "./zip/zip.type.js";
export { zipWith } from "./zip-with/zip-with.js";
export type { ZipWithArgumentsType } from "./zip-with/zip-with.type.js";
