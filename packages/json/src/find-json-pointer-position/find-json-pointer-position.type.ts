/** The arguments of `findJsonPointerPosition`. */
export type FindJsonPointerPositionArgumentsType = {
    /** The JSON text. It may have comments and trailing commas. */
    text: string;
    /** Where to look, as an RFC 6901 JSON Pointer such as `/scripts/build`. */
    pointer: string;
    /**
     * `value` finds the value at the pointer, and `key` the name it is written
     * under, quotes included. The whole document and an item of an array have
     * no key.
     *
     * @defaultValue "value"
     */
    target?: "value" | "key";
};

/** Where a value or a key stands in JSON text. */
export type JsonPointerPositionType = {
    /** The index of its first character in the text. */
    offset: number;
    /** The index after its last character. */
    endOffset: number;
    /** The line of its first character, from 1. A line ends at `\n`. */
    line: number;
    /**
     * The column of its first character, from 1, counted in UTF-16 code units as
     * string indexes are. A byte order mark is not counted.
     */
    column: number;
};
