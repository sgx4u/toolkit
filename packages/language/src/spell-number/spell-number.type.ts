/** The grouping of large numbers: millions, or lakh and crore. */
export type NumberSystemType = "international" | "indian";

/** Arguments for {@link spellNumber}. */
export type SpellNumberArgumentsType = {
    /**
     * The number to write: a safe integer, a bigint, or a number with at most
     * two decimal places.
     */
    count: number | bigint;
    /**
     * When `true`, British `and` is written: `123` is
     * `"one hundred and twenty-three"`.
     *
     * @defaultValue false
     */
    britishAnd?: boolean;
    /**
     * When `true`, the ordinal is written: `21` is `"twenty-first"`. A number
     * with decimals has none.
     *
     * @defaultValue false
     */
    ordinal?: boolean;
    /**
     * `"indian"` groups by thousand, lakh and crore.
     *
     * @defaultValue "international"
     */
    system?: NumberSystemType;
};
