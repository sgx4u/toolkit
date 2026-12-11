import type { ArrayPatchType } from "../types/patch.type.js";
import { copyRange } from "./array.util.js";
import { sameValueZero } from "./equality.util.js";
import type { EqualsType } from "../types/equals.type.js";

/**
 * One longest common subsequence.
 *
 * A shared prefix and then a shared suffix are matched first, and Myers'
 * algorithm matches the middle that differs, so the work grows with the
 * size of the inputs times the number of edits, not with their product.
 * When several longest subsequences exist, the choice is deterministic.
 *
 * @param first - The previous sequence. Result items come from here.
 */
export function longestCommonSubsequence<Item>({
    first,
    second,
    equals,
}: {
    first: readonly Item[];
    second: readonly Item[];
    equals: EqualsType<Item>;
}): Item[] {
    const middle = differingMiddle({ first, second, equals });
    const result = copyRange({
        array: first,
        start: 0,
        end: middle.prefixLength,
    });
    const matches = matchMiddle({
        first: middle.first,
        second: middle.second,
        equals,
    });
    for (const firstIndex of matches.firstIndexes) {
        result.push(middle.first[firstIndex] as Item);
    }

    for (const item of middle.firstSuffix) result.push(item);
    return result;
}

/**
 * A sequence diff as keep, insert, and remove runs.
 *
 * The runs turn `first` into `second`. Adjacent operations of the same kind
 * are one run, and in each changed stretch the removals come before the
 * insertions. Items in a keep run come from `second`. The kept items are
 * the longest common subsequence that `longestCommonSubsequence` finds.
 */
export function sequencePatch<Item>({
    first,
    second,
    equals,
}: {
    first: readonly Item[];
    second: readonly Item[];
    equals: EqualsType<Item>;
}): ArrayPatchType<Item>[] {
    const middle = differingMiddle({ first, second, equals });
    const matches = matchMiddle({
        first: middle.first,
        second: middle.second,
        equals,
    });
    const operations: Array<{
        type: ArrayPatchType<Item>["type"];
        item: Item;
    }> = copyRange({ array: second, start: 0, end: middle.prefixLength }).map(
        (item) => ({ type: "keep", item }),
    );
    let row = 0;
    let column = 0;
    const pushChangesUntil = (rowEnd: number, columnEnd: number): void => {
        for (; row < rowEnd; row += 1) {
            operations.push({
                type: "remove",
                item: middle.first[row] as Item,
            });
        }

        for (; column < columnEnd; column += 1) {
            operations.push({
                type: "insert",
                item: middle.second[column] as Item,
            });
        }
    };
    for (let index = 0; index < matches.firstIndexes.length; index += 1) {
        const matchRow = matches.firstIndexes[index] as number;
        const matchColumn = matches.secondIndexes[index] as number;
        pushChangesUntil(matchRow, matchColumn);
        operations.push({
            type: "keep",
            item: middle.second[matchColumn] as Item,
        });
        row += 1;
        column += 1;
    }

    pushChangesUntil(middle.first.length, middle.second.length);
    for (const item of middle.secondSuffix) {
        operations.push({ type: "keep", item });
    }

    return coalesceOperations(operations);
}

/**
 * Splits two sequences into a shared prefix, the differing middles, and a
 * shared suffix. The suffix is measured after the prefix, so the two never
 * overlap.
 *
 * @returns The prefix length, both middles, and each side's suffix items.
 */
function differingMiddle<Item>({
    first,
    second,
    equals,
}: {
    first: readonly Item[];
    second: readonly Item[];
    equals: EqualsType<Item>;
}): {
    prefixLength: number;
    first: readonly Item[];
    second: readonly Item[];
    firstSuffix: readonly Item[];
    secondSuffix: readonly Item[];
} {
    const prefixLength = commonPrefix({ first, second, equals }).length;
    // copyRange reads holes as undefined; slice would keep them.
    const firstRest = copyRange({
        array: first,
        start: prefixLength,
        end: first.length,
    });
    const secondRest = copyRange({
        array: second,
        start: prefixLength,
        end: second.length,
    });
    const suffixLength = commonSuffix({
        first: firstRest,
        second: secondRest,
        equals,
    }).length;

    return {
        prefixLength,
        first: firstRest.slice(0, firstRest.length - suffixLength),
        second: secondRest.slice(0, secondRest.length - suffixLength),
        firstSuffix: firstRest.slice(firstRest.length - suffixLength),
        secondSuffix: secondRest.slice(secondRest.length - suffixLength),
    };
}

/** Shared trailing items, in forward order. */
export function commonSuffix<Item>({
    first,
    second,
    equals,
}: {
    first: readonly Item[];
    second: readonly Item[];
    equals: EqualsType<Item>;
}): Item[] {
    const reversed: Item[] = [];
    let firstIndex = first.length - 1;
    let secondIndex = second.length - 1;
    while (firstIndex >= 0 && secondIndex >= 0) {
        const left = first[firstIndex] as Item;
        if (!equals({ left, right: second[secondIndex] as Item })) {
            break;
        }

        reversed.push(left);
        firstIndex -= 1;
        secondIndex -= 1;
    }

    reversed.reverse();
    return reversed;
}

/** Shared leading items. */
export function commonPrefix<Item>({
    first,
    second,
    equals,
}: {
    first: readonly Item[];
    second: readonly Item[];
    equals: EqualsType<Item>;
}): Item[] {
    const result: Item[] = [];
    const limit = first.length < second.length ? first.length : second.length;
    for (let index = 0; index < limit; index += 1) {
        const left = first[index] as Item;
        if (!equals({ left, right: second[index] as Item })) {
            break;
        }

        result.push(left);
    }

    return result;
}

/** Matched index pairs of one LCS, in increasing order. */
type MatchesType = { firstIndexes: number[]; secondIndexes: number[] };

/** Two sequences and the part of each still to match. */
type StretchType<Item> = {
    first: readonly Item[];
    second: readonly Item[];
    equals: EqualsType<Item>;
    firstStart: number;
    firstEnd: number;
    secondStart: number;
    secondEnd: number;
};

/**
 * Matches one LCS of two sequences with Myers' linear-space algorithm.
 *
 * Time is O((n + m) * D) for D edits and memory is O(n + m). A table of
 * every pair of items, the textbook method, needs O(n * m) of both, which
 * runs out of memory for two arrays of a few tens of thousands of items.
 *
 * D is large when most items appear in only one sequence, and such an item
 * can never be part of an LCS. Under the default SameValueZero, two Sets,
 * which use the same equality, drop those items in O(n + m) first, Myers
 * matches the shared items that remain, and their indexes are mapped back.
 * Two sequences that share one item out of 40,000 then match at once. A
 * custom `equals` cannot be hashed, so it runs Myers on the full middles.
 */
function matchMiddle<Item>({
    first,
    second,
    equals,
}: {
    first: readonly Item[];
    second: readonly Item[];
    equals: EqualsType<Item>;
}): MatchesType {
    if (equals === sameValueZero) {
        const firstShared = sharedIndexes({ items: first, other: second });
        const secondShared = sharedIndexes({ items: second, other: first });
        if (
            firstShared.length < first.length ||
            secondShared.length < second.length
        ) {
            const shared = matchWithMyers({
                first: firstShared.map((index) => first[index] as Item),
                second: secondShared.map((index) => second[index] as Item),
                equals,
            });
            return {
                firstIndexes: shared.firstIndexes.map(
                    (index) => firstShared[index] as number,
                ),
                secondIndexes: shared.secondIndexes.map(
                    (index) => secondShared[index] as number,
                ),
            };
        }
    }

    return matchWithMyers({ first, second, equals });
}

/** Indexes of the items in `items` that also appear in `other`, by SameValueZero. */
function sharedIndexes<Item>({
    items,
    other,
}: {
    items: readonly Item[];
    other: readonly Item[];
}): number[] {
    const otherItems = new Set(other);
    const indexes: number[] = [];
    for (let index = 0; index < items.length; index += 1) {
        if (otherItems.has(items[index] as Item)) indexes.push(index);
    }

    return indexes;
}

/** Runs Myers' algorithm over two whole sequences. */
function matchWithMyers<Item>({
    first,
    second,
    equals,
}: {
    first: readonly Item[];
    second: readonly Item[];
    equals: EqualsType<Item>;
}): MatchesType {
    const matches: MatchesType = { firstIndexes: [], secondIndexes: [] };
    matchStretch({
        stretch: {
            first,
            second,
            equals,
            firstStart: 0,
            firstEnd: first.length,
            secondStart: 0,
            secondEnd: second.length,
        },
        matches,
    });
    return matches;
}

/**
 * Finds the middle snake of a stretch, then solves the stretches on either
 * side of it. Each side has at most half the edits, so the recursion is
 * only about log2(D) deep.
 */
function matchStretch<Item>({
    stretch,
    matches,
}: {
    stretch: StretchType<Item>;
    matches: MatchesType;
}): void {
    if (
        stretch.firstStart === stretch.firstEnd ||
        stretch.secondStart === stretch.secondEnd
    ) {
        return;
    }

    const snake = middleSnake(stretch);
    if (snake.edits <= 1) {
        matchNearlyEqual({ stretch, matches });
        return;
    }

    matchStretch({
        stretch: {
            ...stretch,
            firstEnd: snake.firstStart,
            secondEnd: snake.secondStart,
        },
        matches,
    });
    for (
        let offset = 0;
        offset < snake.firstEnd - snake.firstStart;
        offset += 1
    ) {
        matches.firstIndexes.push(snake.firstStart + offset);
        matches.secondIndexes.push(snake.secondStart + offset);
    }

    matchStretch({
        stretch: {
            ...stretch,
            firstStart: snake.firstEnd,
            secondStart: snake.secondEnd,
        },
        matches,
    });
}

/**
 * Myers' middle snake: walks shortest edit paths from both corners at once
 * until they overlap, and returns the run of equal items where they meet.
 *
 * Diagonal `k` holds the points where `x - y = k`. `forward[k]` is the
 * furthest `x` the forward walk reached on it, and `backward[k]` the
 * smallest `x` the backward walk reached.
 *
 * @returns The snake in absolute indexes and the length of the shortest edit script.
 */
function middleSnake<Item>(stretch: StretchType<Item>): {
    firstStart: number;
    firstEnd: number;
    secondStart: number;
    secondEnd: number;
    edits: number;
} {
    const { first, second, equals, firstStart, secondStart } = stretch;
    const firstLength = stretch.firstEnd - firstStart;
    const secondLength = stretch.secondEnd - secondStart;
    const delta = firstLength - secondLength;
    const deltaIsOdd = delta % 2 !== 0;
    const maximumSteps = Math.ceil((firstLength + secondLength) / 2);
    const offset = maximumSteps + Math.abs(delta) + 1;
    const forward = new Int32Array(2 * offset + 1);
    const backward = new Int32Array(2 * offset + 1);
    backward[offset + delta - 1] = firstLength;
    const same = (x: number, y: number): boolean =>
        equals({
            left: first[firstStart + x] as Item,
            right: second[secondStart + y] as Item,
        });

    for (let step = 0; ; step += 1) {
        for (let k = -step; k <= step; k += 2) {
            let x =
                k === -step ||
                (k !== step &&
                    (forward[offset + k - 1] as number) <
                        (forward[offset + k + 1] as number))
                    ? (forward[offset + k + 1] as number)
                    : (forward[offset + k - 1] as number) + 1;
            let y = x - k;
            const startX = x;
            const startY = y;
            while (x < firstLength && y < secondLength && same(x, y)) {
                x += 1;
                y += 1;
            }
            forward[offset + k] = x;
            if (
                deltaIsOdd &&
                k >= delta - (step - 1) &&
                k <= delta + (step - 1) &&
                x >= (backward[offset + k] as number)
            ) {
                return {
                    firstStart: firstStart + startX,
                    firstEnd: firstStart + x,
                    secondStart: secondStart + startY,
                    secondEnd: secondStart + y,
                    edits: 2 * step - 1,
                };
            }
        }

        for (let k = delta - step; k <= delta + step; k += 2) {
            let x =
                k === delta + step ||
                (k !== delta - step &&
                    (backward[offset + k - 1] as number) <
                        (backward[offset + k + 1] as number))
                    ? (backward[offset + k - 1] as number)
                    : (backward[offset + k + 1] as number) - 1;
            let y = x - k;
            const endX = x;
            const endY = y;
            while (x > 0 && y > 0 && same(x - 1, y - 1)) {
                x -= 1;
                y -= 1;
            }
            backward[offset + k] = x;
            if (
                !deltaIsOdd &&
                k >= -step &&
                k <= step &&
                x <= (forward[offset + k] as number)
            ) {
                return {
                    firstStart: firstStart + x,
                    firstEnd: firstStart + endX,
                    secondStart: secondStart + y,
                    secondEnd: secondStart + endY,
                    edits: 2 * step,
                };
            }
        }
    }
}

/**
 * Matches a stretch whose shortest edit script has at most one edit: one
 * side is the other with at most one extra item, so a single walk that
 * skips the longer side at the first difference finds the LCS.
 */
function matchNearlyEqual<Item>({
    stretch,
    matches,
}: {
    stretch: StretchType<Item>;
    matches: MatchesType;
}): void {
    const { first, second, equals, firstEnd, secondEnd } = stretch;
    let firstIndex = stretch.firstStart;
    let secondIndex = stretch.secondStart;
    while (firstIndex < firstEnd && secondIndex < secondEnd) {
        if (
            equals({
                left: first[firstIndex] as Item,
                right: second[secondIndex] as Item,
            })
        ) {
            matches.firstIndexes.push(firstIndex);
            matches.secondIndexes.push(secondIndex);
            firstIndex += 1;
            secondIndex += 1;
        } else if (firstEnd - firstIndex > secondEnd - secondIndex) {
            firstIndex += 1;
        } else {
            secondIndex += 1;
        }
    }
}

/** Groups a flat list of operations into runs. */
function coalesceOperations<Item>(
    operations: readonly { type: ArrayPatchType<Item>["type"]; item: Item }[],
): ArrayPatchType<Item>[] {
    const runs: ArrayPatchType<Item>[] = [];
    for (const operation of operations) {
        const previous = runs[runs.length - 1];
        if (previous !== undefined && previous.type === operation.type) {
            previous.items.push(operation.item);
            continue;
        }

        if (operation.type === "keep") {
            runs.push({ type: "keep", items: [operation.item] });
        } else if (operation.type === "insert") {
            runs.push({ type: "insert", items: [operation.item] });
        } else {
            runs.push({ type: "remove", items: [operation.item] });
        }
    }

    return runs;
}
