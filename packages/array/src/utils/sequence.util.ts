import type { ArrayPatchType } from "../types/patch.type.js";
import { copyRange } from "./array.util.js";
import type { EqualsType } from "../types/equals.type.js";

/**
 * One LCS, preferring earlier items of `first` when several exist.
 *
 * A shared prefix and then a shared suffix are matched first, so the
 * quadratic table covers only the middle that differs. Inside that middle,
 * the walk takes a match when the items are equal. When they differ and
 * both skips preserve the same length, it skips `second`, which leaves the
 * earlier item of `first` available for a later match.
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
    const table = suffixLengths({
        first: middle.first,
        second: middle.second,
        equals,
    });
    let row = 0;
    let column = 0;
    while (row < middle.first.length && column < middle.second.length) {
        const left = middle.first[row] as Item;
        if (equals({ left, right: middle.second[column] as Item })) {
            result.push(left);
            row += 1;
            column += 1;
            continue;
        }

        const skipSecond = (table[row] as number[])[column + 1] as number;
        const skipFirst = (table[row + 1] as number[])[column] as number;
        if (skipSecond >= skipFirst) {
            column += 1;
        } else {
            row += 1;
        }
    }

    for (const item of middle.firstSuffix) result.push(item);
    return result;
}

/**
 * A sequence diff as keep, insert, and remove runs.
 *
 * The runs turn `first` into `second`. Adjacent operations of the same kind
 * are one run. Items in a keep run come from `second`. A shared prefix and
 * a shared suffix are kept without building table rows for them.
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
    const table = suffixLengths({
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
    while (row < middle.first.length && column < middle.second.length) {
        const right = middle.second[column] as Item;
        if (equals({ left: middle.first[row] as Item, right })) {
            operations.push({ type: "keep", item: right });
            row += 1;
            column += 1;
            continue;
        }

        const skipSecond = (table[row] as number[])[column + 1] as number;
        const skipFirst = (table[row + 1] as number[])[column] as number;
        if (skipSecond >= skipFirst) {
            operations.push({ type: "insert", item: right });
            column += 1;
        } else {
            operations.push({
                type: "remove",
                item: middle.first[row] as Item,
            });
            row += 1;
        }
    }

    for (; row < middle.first.length; row += 1) {
        operations.push({ type: "remove", item: middle.first[row] as Item });
    }

    for (; column < middle.second.length; column += 1) {
        operations.push({
            type: "insert",
            item: middle.second[column] as Item,
        });
    }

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

/**
 * LCS lengths of every suffix pair.
 *
 * `table[row][column]` is the length of an LCS of `first` from `row` onward
 * and `second` from `column` onward. The extra last row and column are zero.
 */
function suffixLengths<Item>({
    first,
    second,
    equals,
}: {
    first: readonly Item[];
    second: readonly Item[];
    equals: EqualsType<Item>;
}): number[][] {
    const rowCount = first.length + 1;
    const columnCount = second.length + 1;
    const table: number[][] = [];
    for (let row = 0; row < rowCount; row += 1) {
        table.push(new Array<number>(columnCount).fill(0));
    }

    for (let row = first.length - 1; row >= 0; row -= 1) {
        for (let column = second.length - 1; column >= 0; column -= 1) {
            const currentRow = table[row] as number[];
            if (
                equals({
                    left: first[row] as Item,
                    right: second[column] as Item,
                })
            ) {
                const diagonal = (table[row + 1] as number[])[
                    column + 1
                ] as number;
                currentRow[column] = diagonal + 1;
            } else {
                const skipFirst = (table[row + 1] as number[])[
                    column
                ] as number;
                const skipSecond = currentRow[column + 1] as number;
                currentRow[column] =
                    skipFirst > skipSecond ? skipFirst : skipSecond;
            }
        }
    }

    return table;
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
