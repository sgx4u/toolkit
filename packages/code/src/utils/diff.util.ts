import type { DiffTextPartType } from "../diff-text/diff-text.type.js";

/**
 * The most tokens an edit may insert and delete together before the search
 * for the shortest edit gives up. Its time and memory grow with the square of
 * this number: 3,000 is about 4.5 million steps and 18 MB.
 */
const maximumEditCount = 3_000;

/**
 * Compares two token lists and returns the merged parts in order, with a
 * delete before an insert.
 *
 * The shared start and end are taken off first. The edit between them is the
 * shortest one up to 3,000 inserted and deleted tokens, and one delete and
 * one insert above that.
 *
 * @example
 * diffTokens(["a", "b"], ["a", "c"])
 * // [{ type: "equal", text: "a" }, { type: "delete", text: "b" }, { type: "insert", text: "c" }]
 */
export function diffTokens(
    first: readonly string[],
    second: readonly string[],
): DiffTextPartType[] {
    let prefix = 0;
    while (
        prefix < first.length &&
        prefix < second.length &&
        first[prefix] === second[prefix]
    ) {
        prefix += 1;
    }

    let firstEnd = first.length;
    let secondEnd = second.length;
    while (
        firstEnd > prefix &&
        secondEnd > prefix &&
        first[firstEnd - 1] === second[secondEnd - 1]
    ) {
        firstEnd -= 1;
        secondEnd -= 1;
    }

    return mergeDiffParts([
        { type: "equal", text: first.slice(0, prefix).join("") },
        ...diffMiddle(
            first.slice(prefix, firstEnd),
            second.slice(prefix, secondEnd),
        ),
        { type: "equal", text: first.slice(firstEnd).join("") },
    ]);
}

/** The shortest edit of the middle, or one delete and one insert. */
function diffMiddle(
    first: readonly string[],
    second: readonly string[],
): DiffTextPartType[] {
    const shortest =
        first.length === 0 || second.length === 0
            ? undefined
            : findShortestEdit(first, second);

    return (
        shortest ?? [
            { type: "delete", text: first.join("") },
            { type: "insert", text: second.join("") },
        ]
    );
}

/**
 * The shortest edit by the algorithm of Myers, or `undefined` when it needs
 * more than `maximumEditCount` inserts and deletes. The first tokens of the
 * two lists differ, because the shared start is taken off before.
 *
 * `reached[count][index]` is how far into `first` an edit of `count` tokens
 * comes on the diagonal `2 * index - count`, where a diagonal is the position
 * in `first` minus the position in `second`.
 */
function findShortestEdit(
    first: readonly string[],
    second: readonly string[],
): DiffTextPartType[] | undefined {
    const reached: Int32Array[] = [];
    const largestCount = Math.min(
        first.length + second.length,
        maximumEditCount,
    );
    for (let count = 0; count <= largestCount; count += 1) {
        const row = new Int32Array(count + 1);
        const previousRow = reached[count - 1];
        reached.push(row);
        for (let index = 0; index <= count; index += 1) {
            let firstIndex =
                previousRow === undefined
                    ? 0
                    : isInsertBest(previousRow, index)
                      ? (previousRow[index] as number)
                      : (previousRow[index - 1] as number) + 1;
            let secondIndex = firstIndex - (2 * index - count);
            while (
                firstIndex < first.length &&
                secondIndex < second.length &&
                first[firstIndex] === second[secondIndex]
            ) {
                firstIndex += 1;
                secondIndex += 1;
            }

            row[index] = firstIndex;
            if (firstIndex >= first.length && secondIndex >= second.length) {
                return readEdit({ first, second, reached });
            }
        }
    }

    return undefined;
}

/**
 * Whether the best way to the diagonal at `index` ends with an insert.
 *
 * A tie goes to the delete. So no edit deletes right after an insert: after an
 * insert with no equal token behind it, the diagonal two above has come at
 * least one token further, and the delete starts from there.
 */
function isInsertBest(previousRow: Int32Array, index: number): boolean {
    if (index === 0) return true;
    if (index === previousRow.length) return false;

    return (previousRow[index - 1] as number) < (previousRow[index] as number);
}

/**
 * Walks `reached` back from the end of both lists and returns the parts in
 * order. The first tokens differ, so the first step is always an edit.
 */
function readEdit({
    first,
    second,
    reached,
}: {
    first: readonly string[];
    second: readonly string[];
    reached: readonly Int32Array[];
}): DiffTextPartType[] {
    const parts: DiffTextPartType[] = [];
    let firstIndex = first.length;
    let secondIndex = second.length;
    for (let count = reached.length - 1; count > 0; count -= 1) {
        const previousRow = reached[count - 1] as Int32Array;
        const index = (firstIndex - secondIndex + count) / 2;
        const isInsert = isInsertBest(previousRow, index);
        const editStart = previousRow[isInsert ? index : index - 1] as number;
        const equalStart = isInsert ? editStart : editStart + 1;
        while (firstIndex > equalStart) {
            firstIndex -= 1;
            secondIndex -= 1;
            parts.push({ type: "equal", text: first[firstIndex] as string });
        }

        if (isInsert) {
            secondIndex -= 1;
            parts.push({ type: "insert", text: second[secondIndex] as string });
        } else {
            firstIndex -= 1;
            parts.push({ type: "delete", text: first[firstIndex] as string });
        }
    }

    return parts.reverse();
}

/** Joins neighbouring parts of one type and leaves out empty ones. */
function mergeDiffParts(
    parts: readonly DiffTextPartType[],
): DiffTextPartType[] {
    const merged: DiffTextPartType[] = [];
    for (const part of parts) {
        if (part.text.length === 0) continue;
        const last = merged[merged.length - 1];
        if (last !== undefined && last.type === part.type) {
            last.text += part.text;
            continue;
        }

        merged.push({ type: part.type, text: part.text });
    }

    return merged;
}
