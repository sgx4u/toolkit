import type { JsonValueType } from "../types/json-value.type.js";

/** One change of `editJsonText`. */
export type JsonTextEditType = {
    /** Where the value is, as a JSON Pointer such as `/scripts/build`. */
    pointer: string;
    /** The new value. Without one, the place is removed. */
    value?: JsonValueType | undefined;
};

/** Arguments of `editJsonText`. */
export type EditJsonTextArgumentsType = {
    /** The text of the file. It may have comments and trailing commas. */
    text: string;
    /** The changes, run in order. */
    edits: readonly JsonTextEditType[];
};
