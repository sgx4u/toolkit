export type ParseMoneyArgumentsType = {
    /** The amount as written, with or without a currency mark. */
    text: string;
    /** The ISO 4217 code of the amount, in any letter case. */
    currency: string;
    /**
     * The locale whose digits and separators are used.
     *
     * @defaultValue `"en"`
     */
    locale?: string;
};
