/** Arguments of {@link decodeNumericId}. */
export type DecodeNumericIdArgumentsType = {
    /** A text of `encodeNumericId`. */
    text: string;
    /**
     * The alphabet the text was written with.
     *
     * @defaultValue `ID_ALPHABETS.base62`
     */
    alphabet?: string;
    /**
     * The minimum length the text was written with, from 1 to 64.
     *
     * @defaultValue 6
     */
    minimumLength?: number;
};
