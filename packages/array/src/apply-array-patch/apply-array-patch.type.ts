import type { EqualsType } from "../types/equals.type.js";
import type { ArrayPatchType } from "../types/patch.type.js";

export type ApplyArrayPatchArgumentsType<Item> = {
    /** The array the patch is applied to. It is not mutated. */
    array: readonly Item[];
    /**
     * Keep, insert, and remove runs.
     *
     * `insert` appends items and consumes nothing. `keep` copies the next
     * source items when they match. `remove` skips the next source items
     * when each is the run item itself (`Object.is`) or matches it under
     * `equals`.
     */
    patch: readonly ArrayPatchType<Item>[];
    /**
     * Compares a source item, as `left`, with a run item. Pass the `equals`
     * the patch was built with.
     * @defaultValue SameValueZero
     */
    equals?: EqualsType<Item>;
};
