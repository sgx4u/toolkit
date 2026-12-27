import type { EqualsType } from "../types/equals.type.js";
import { sameValueZero } from "./equality.util.js";

/** Index pairs of a common subsequence: `first[firstIndexes[n]]` matches `second[secondIndexes[n]]`. */
export type CommonIndexesType = {
    /** Indexes into `first`, in increasing order. */
    firstIndexes: number[];
    /** Indexes into `second`, in increasing order. */
    secondIndexes: number[];
};

/**
 * Finds one longest common subsequence as index pairs, in increasing order.
 *
 * Myers' diff in linear space: the shared prefix and suffix are trimmed, then
 * the middle snake splits the rest in two, which are solved the same way. Time
 * is O((n + m) * d) for `d` edits and extra memory is O(n + m), so long arrays
 * do not need a table of `n * m` cells. `equals` receives an item of `first` as
 * `left` and an item of `second` as `right`.
 *
 * Under the default equality, an item that is missing from the other array can
 * never be matched, so it is set aside first with two `Set`s and Myers runs
 * only on the rest. Unrelated arrays then cost O(n + m). A custom `equals`
 * cannot be hashed and runs on the whole arrays.
 *
 * @decision Under the default equality, items that appear in only one input are filtered out with a `Set` before the diff, because without it two unrelated 100,000-item arrays take 17 seconds.
 */
export function findCommonIndexes<Item>({
    first,
    second,
    equals,
}: {
    first: readonly Item[];
    second: readonly Item[];
    equals: EqualsType<Item>;
}): CommonIndexesType {
    if (equals !== sameValueZero)
        return findMyersIndexes({ first, second, equals });

    const firstKept = indexesPresentIn(first, new Set(second));
    const secondKept = indexesPresentIn(second, new Set(first));
    const kept = findMyersIndexes({
        first: firstKept.map((index) => first[index] as Item),
        second: secondKept.map((index) => second[index] as Item),
        equals,
    });

    return {
        firstIndexes: kept.firstIndexes.map((index) => firstKept[index]!),
        secondIndexes: kept.secondIndexes.map((index) => secondKept[index]!),
    };
}

/** The indexes of the items that are in `members`, in order. */
function indexesPresentIn<Item>(
    items: readonly Item[],
    members: ReadonlySet<Item>,
): number[] {
    const indexes: number[] = [];
    for (let index = 0; index < items.length; index += 1) {
        if (members.has(items[index] as Item)) indexes.push(index);
    }

    return indexes;
}

/** Myers' diff over the whole of both arrays, with `equals` on every pair. */
function findMyersIndexes<Item>({
    first,
    second,
    equals,
}: {
    first: readonly Item[];
    second: readonly Item[];
    equals: EqualsType<Item>;
}): CommonIndexesType {
    const firstIndexes: number[] = [];
    const secondIndexes: number[] = [];
    collect(0, first.length, 0, second.length);

    return { firstIndexes, secondIndexes };

    /** Whether the items at two indexes are equal. */
    function isMatch(firstIndex: number, secondIndex: number): boolean {
        return equals({
            left: first[firstIndex]!,
            right: second[secondIndex]!,
        });
    }

    /** Adds the common indexes of one range pair, trimming and splitting. */
    function collect(
        firstStart: number,
        firstEnd: number,
        secondStart: number,
        secondEnd: number,
    ): void {
        while (
            firstStart < firstEnd &&
            secondStart < secondEnd &&
            isMatch(firstStart, secondStart)
        ) {
            firstIndexes.push(firstStart++);
            secondIndexes.push(secondStart++);
        }

        let suffixLength = 0;
        while (
            firstStart < firstEnd &&
            secondStart < secondEnd &&
            isMatch(firstEnd - 1, secondEnd - 1)
        ) {
            firstEnd--;
            secondEnd--;
            suffixLength++;
        }

        if (firstStart < firstEnd && secondStart < secondEnd) {
            const [splitFirst, splitSecond] = findSplit(
                firstStart,
                firstEnd,
                secondStart,
                secondEnd,
            );
            collect(firstStart, splitFirst, secondStart, splitSecond);
            collect(splitFirst, firstEnd, splitSecond, secondEnd);
        }

        for (let offset = 0; offset < suffixLength; offset += 1) {
            firstIndexes.push(firstEnd + offset);
            secondIndexes.push(secondEnd + offset);
        }
    }

    /**
     * The start of the middle snake: a point on an optimal path that has fewer
     * edits on each side than the whole range. Both ranges are non-empty and
     * share no first or last item, so at least two edits exist.
     */
    function findSplit(
        firstStart: number,
        firstEnd: number,
        secondStart: number,
        secondEnd: number,
    ): [number, number] {
        const firstLength = firstEnd - firstStart;
        const secondLength = secondEnd - secondStart;
        const delta = firstLength - secondLength;
        const isOdd = (delta & 1) !== 0;
        const half = Math.ceil((firstLength + secondLength) / 2);
        const offset = half + 1;
        // Furthest x per diagonal k = x - y, forward from the start and
        // backward from the end (backward x counts from the end).
        const forward = new Int32Array(2 * half + 3);
        const backward = new Int32Array(2 * half + 3);

        for (let edits = 0; ; edits += 1) {
            for (let k = -edits; k <= edits; k += 2) {
                let x =
                    k === -edits ||
                    (k !== edits &&
                        forward[offset + k - 1]! < forward[offset + k + 1]!)
                        ? forward[offset + k + 1]!
                        : forward[offset + k - 1]! + 1;
                const startX = x;
                while (
                    x < firstLength &&
                    x - k < secondLength &&
                    isMatch(firstStart + x, secondStart + x - k)
                ) {
                    x += 1;
                }

                forward[offset + k] = x;
                const reverseK = delta - k;
                if (
                    isOdd &&
                    reverseK >= 1 - edits &&
                    reverseK <= edits - 1 &&
                    x + backward[offset + reverseK]! >= firstLength
                ) {
                    return [firstStart + startX, secondStart + startX - k];
                }
            }

            for (let k = -edits; k <= edits; k += 2) {
                let x =
                    k === -edits ||
                    (k !== edits &&
                        backward[offset + k - 1]! < backward[offset + k + 1]!)
                        ? backward[offset + k + 1]!
                        : backward[offset + k - 1]! + 1;
                while (
                    x < firstLength &&
                    x - k < secondLength &&
                    isMatch(firstEnd - 1 - x, secondEnd - 1 - (x - k))
                ) {
                    x += 1;
                }

                backward[offset + k] = x;
                const forwardK = delta - k;
                if (
                    !isOdd &&
                    forwardK >= -edits &&
                    forwardK <= edits &&
                    x + forward[offset + forwardK]! >= firstLength
                ) {
                    return [firstEnd - x, secondEnd - (x - k)];
                }
            }
        }
    }
}
