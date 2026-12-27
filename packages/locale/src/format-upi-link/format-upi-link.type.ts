/** The arguments of `formatUpiLink`. */
export type FormatUpiLinkArgumentsType = {
    /** The UPI ID that is paid, such as `"shop@okaxis"` (`pa`). */
    payeeAddress: string;
    /** The name of the payee, not blank (`pn`). */
    payeeName: string;
    /**
     * The amount in rupees, above zero once rounded to the paisa (`am`). It
     * is rounded as `calculateGst` rounds it and written with two decimals.
     * Without it the payer types the amount.
     */
    amount?: number;
    /** A short description of the payment (`tn`). */
    note?: string;
    /** An order, bill or booking number of the payee (`tr`). */
    reference?: string;
    /** The four digit merchant category code of a merchant (`mc`). */
    merchantCode?: string;
};
