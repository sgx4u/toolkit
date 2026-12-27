/** Arguments of {@link encodeNumericId}. */
export type EncodeNumericIdArgumentsType = {
    /**
     * The number: whole, from 0 to `Number.MAX_SAFE_INTEGER`, or as a `bigint`
     * up to 64 bits.
     */
    id: number | bigint;
    /**
     * 2 to 256 different characters to write with. A shuffled alphabet gives an
     * application its own texts.
     *
     * @defaultValue `ID_ALPHABETS.base62`
     */
    alphabet?: string;
    /**
     * The fewest characters a text has, from 1 to 64. Texts of a single
     * character follow each other at a fixed step, so they show the order, and
     * texts of 2 or 3 characters hide it less well than longer ones.
     *
     * @defaultValue 6
     */
    minimumLength?: number;
};
