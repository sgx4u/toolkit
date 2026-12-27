import type { CreditCardBrandType } from "../get-credit-card-brand/get-credit-card-brand.type.js";

export type IsCardSecurityCodeArgumentsType = {
    /** The text this function reads. */
    text: string;
    /**
     * The brand `getCreditCardBrand` names. American Express takes 4 ASCII
     * digits; every other brand takes 3. When omitted, 3 or 4 digits are
     * accepted.
     *
     * @defaultValue none, so 3 or 4 digits are accepted
     */
    brand?: CreditCardBrandType;
};
