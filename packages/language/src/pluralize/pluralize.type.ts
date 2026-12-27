/** Arguments of {@link pluralize}. */
export type PluralizeArgumentsType = {
    /** An English noun. */
    text: string;
    /**
     * How many things the noun names.
     *
     * `1` and `-1` return the singular form. Every other count returns the
     * plural form, including `0`, a fraction such as `1.5` and `NaN`.
     *
     * @defaultValue 2
     */
    count?: number;
};
