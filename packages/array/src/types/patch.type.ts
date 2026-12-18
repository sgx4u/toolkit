/**
 * One run of a sequence patch, as made by `diffArraySequence` and read by
 * `applyArrayPatch`.
 *
 * A patch is a list of runs, read in order against a source array with a cursor
 * that starts at its first item:
 *
 * - `keep` copies the next `items.length` source items. A diff stores the
 *   matching items of `second`; applying checks each source item against them
 *   with `equals` and copies the source item.
 * - `remove` skips the next `items.length` source items. A diff stores the
 *   removed items of `first`, and applying checks each source item against
 *   them with `equals`.
 * - `insert` appends `items` and does not read the source.
 *
 * A diff never makes an empty run, and puts a `remove` before the `insert` of
 * the same changed stretch.
 */
export type ArrayPatchType<Item> = {
    /** What the run does to the source array. */
    type: "keep" | "insert" | "remove";
    /** The items the run keeps, inserts or removes. */
    items: Item[];
};

/**
 * A key-based comparison of two arrays, made by `diffArraysByKey`.
 *
 * Identity is the key. `equals` decides whether two items that share a key are
 * `updated` or `unchanged`. `moved` is the same key and equal values whose
 * index changed.
 */
export type KeyedArrayDiffType<Item> = {
    /** Items whose key is only in the next array, in order. */
    added: Item[];
    /** Items whose key is only in the previous array, in order. */
    removed: Item[];
    /** Items whose key matches and whose values are not equal. */
    updated: { previous: Item; next: Item }[];
    /** Equal items whose key matches and whose index changed. */
    moved: { item: Item; from: number; to: number }[];
    /** Equal items whose key matches and whose index is unchanged. */
    unchanged: Item[];
};
