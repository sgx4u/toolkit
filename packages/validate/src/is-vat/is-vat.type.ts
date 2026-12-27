export type IsVatArgumentsType = {
    /**
     * The VAT number, with or without the prefix when `country` is set. A
     * Swiss number keeps its `CHE`.
     */
    text: string;
    /**
     * Expected prefix. When omitted, the prefix is the first two letters of
     * `text`. An unknown code gives `false`.
     *
     * @defaultValue The first two letters of `text`.
     */
    country?: string;
};
