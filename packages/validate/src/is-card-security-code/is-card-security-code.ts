import { readTextArguments } from "../utils/arguments.util.js";
import type { IsCardSecurityCodeArgumentsType } from "./is-card-security-code.type.js";

/**
 * Reports whether text is a card security code.
 *
 * The call takes the text itself or one arguments object. The text is
 * ASCII digits only: spaces and hyphens give `false`. American Express
 * takes 4 digits. Every other brand `getCreditCardBrand` returns takes 3.
 * When `brand` is omitted, 3 or 4 digits give `true`. Empty text gives
 * `false`. Nothing throws and no input is mutated.
 *
 * @example
 * isCardSecurityCode("123") // true
 * isCardSecurityCode({ text: "1234", brand: "american-express" }) // true
 * isCardSecurityCode({ text: "1234", brand: "visa" }) // false
 * isCardSecurityCode("12a") // false
 * @see {@link getCreditCardBrand} Names the brand this check can take.
 * @see {@link isCreditCard} Checks the card number, not the security code.
 * @see {@link isCardExpiry} Checks a card expiry date.
 */
export function isCardSecurityCode(
    input: string | IsCardSecurityCodeArgumentsType,
): boolean {
    const { text, brand } =
        readTextArguments<IsCardSecurityCodeArgumentsType>(input);
    if (brand === undefined) return /^\d{3,4}$/.test(text);

    return (brand === "american-express" ? /^\d{4}$/ : /^\d{3}$/).test(text);
}
