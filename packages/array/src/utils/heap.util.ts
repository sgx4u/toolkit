/**
 * Orders two heap entries as a sort comparator does. The first entry of a heap
 * is always the one that sorts first, and an ascending list is a valid heap.
 */
export type HeapCompareType<Entry> = (left: Entry, right: Entry) => number;

/** Adds an entry to a heap. */
export function pushHeapEntry<Entry>(
    heap: Entry[],
    entry: Entry,
    compare: HeapCompareType<Entry>,
): void {
    let index = heap.length;
    while (index > 0) {
        const parentIndex = (index - 1) >> 1;
        const parent = heap[parentIndex] as Entry;
        if (compare(parent, entry) <= 0) break;

        heap[index] = parent;
        index = parentIndex;
    }

    heap[index] = entry;
}

/** Puts `entry` in place of the first entry of a heap and restores the order. */
export function replaceFirstHeapEntry<Entry>(
    heap: Entry[],
    entry: Entry,
    compare: HeapCompareType<Entry>,
): void {
    let index = 0;
    for (;;) {
        let childIndex = index * 2 + 1;
        if (childIndex >= heap.length) break;

        const right = childIndex + 1;
        if (
            right < heap.length &&
            compare(heap[right] as Entry, heap[childIndex] as Entry) < 0
        ) {
            childIndex = right;
        }

        const child = heap[childIndex] as Entry;
        if (compare(entry, child) <= 0) break;

        heap[index] = child;
        index = childIndex;
    }

    heap[index] = entry;
}
