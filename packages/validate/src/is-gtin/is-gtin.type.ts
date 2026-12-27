/** A GTIN length `isGtin` can require. */
export type GtinLengthType = 8 | 12 | 13 | 14;

export type IsGtinArgumentsType = {
    /** The text this function reads. */
    text: string;
    /**
     * Allowed lengths. `8` is GTIN-8, `12` is UPC-A, `13` is GTIN-13 and
     * `14` is GTIN-14. An empty list accepts no length.
     *
     * @defaultValue `[8, 12, 13, 14]`
     */
    lengths?: GtinLengthType[];
};
