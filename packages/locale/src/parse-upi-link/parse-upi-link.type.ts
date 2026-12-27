/** The fields of a `upi://pay` link. */
export type ParsedUpiLinkType = {
    /** The UPI ID that is paid (`pa`). */
    payeeAddress: string;
    /** The name of the payee (`pn`). */
    payeeName: string | undefined;
    /** The amount in rupees (`am`), or `undefined` when the payer types it. */
    amount: number | undefined;
    /** The description of the payment (`tn`). */
    note: string | undefined;
    /** The order, bill or booking number of the payee (`tr`). */
    reference: string | undefined;
    /** The merchant category code (`mc`), as written. */
    merchantCode: string | undefined;
};
