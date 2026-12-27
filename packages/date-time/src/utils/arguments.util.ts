import { isDateValue } from "./date-value.util.js";

/** Values that are the bare form of a two-form call. */
type BareCallValueType =
    Date | number | string | readonly unknown[] | null | undefined;

/**
 * Whether `input` is the object form of a call that also accepts a bare value.
 *
 * A `Date` (including one from another realm), a number, a string, `null`,
 * `undefined` and an array are the bare form. Any other object is the
 * arguments object.
 */
export function isArgumentsObject<Input>(
    input: Input,
): input is Exclude<Input, BareCallValueType> {
    return (
        typeof input === "object" &&
        input !== null &&
        !Array.isArray(input) &&
        !isDateValue(input)
    );
}
