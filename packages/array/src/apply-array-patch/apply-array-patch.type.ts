import type { EqualsType } from "../types/equals.type.js";
import type { ArrayPatchType } from "../types/patch.type.js";

export type ApplyArrayPatchArgumentsType<Item> = {
    /** The array the patch is applied to. */
    array: readonly Item[];
    /** The runs to apply, in order. See `ArrayPatchType` for what each run does. */
    patch: readonly ArrayPatchType<Item>[];
    /**
     * Checks a source item (as `left`) against a `keep` or `remove` run item
     * (as `right`). Pass the `equals` the patch was made with.
     *
     * @defaultValue SameValueZero
     */
    equals?: EqualsType<Item>;
};
