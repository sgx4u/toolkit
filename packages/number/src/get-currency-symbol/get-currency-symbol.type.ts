export type GetCurrencySymbolArgumentsType = {
    /** The ISO 4217 currency code, such as `EUR`. */
    currency: string;
    /**
     * The locale that writes the symbol.
     *
     * @defaultValue `"en"`
     */
    locale?: string;
    /**
     * Whether to take the short symbol, such as `$` for `US$`.
     *
     * @defaultValue `false`
     */
    narrow?: boolean;
};
