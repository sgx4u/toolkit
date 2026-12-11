import type { EqualsType } from "../types/equals.type.js";

export type WithoutValuesArgumentsType<Item> = {
    /** Duplicates that are not excluded are kept. */
    array: readonly Item[];
    /** Every matching item is removed. */
    values: readonly Item[];
    /**
     * Equality for an item and a value.
     * @defaultValue SameValueZero
     */
    equals?: EqualsType<Item>;
};
