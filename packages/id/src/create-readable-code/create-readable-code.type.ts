/** Options of {@link createReadableCode}. */
export type CreateReadableCodeArgumentsType = {
    /**
     * Characters in the code, from 1 to 128, hyphens not counted and the check
     * character counted.
     *
     * @defaultValue 8
     */
    length?: number;
    /**
     * Characters between two hyphens, 1 or more. A group size of `length` or
     * more writes no hyphen.
     *
     * @defaultValue 4
     */
    groupSize?: number;
    /**
     * Whether the last character is computed from the others, so that a typing
     * mistake is seen. It needs a `length` of 2 or more.
     *
     * @defaultValue false
     */
    hasCheckCharacter?: boolean;
    /**
     * Gives that many random bytes; fewer throw a `RangeError`. Set it only for
     * results that repeat, as in a test.
     *
     * @defaultValue `crypto.getRandomValues`
     */
    random?: (byteLength: number) => Uint8Array;
};
