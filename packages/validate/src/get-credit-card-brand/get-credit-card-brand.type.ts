/**
 * Payment-card brand `getCreditCardBrand` can name.
 *
 * The value is present only when the digits so far can belong to that
 * brand and to no other brand this function knows.
 */
export type CreditCardBrandType =
    | "visa"
    | "mastercard"
    | "american-express"
    | "discover"
    | "diners-club"
    | "jcb"
    | "unionpay"
    | "maestro"
    | "rupay"
    | "mir"
    | "elo"
    | "hipercard"
    | "troy";
