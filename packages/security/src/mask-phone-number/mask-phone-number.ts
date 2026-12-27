import { maskDigits } from "../utils/mask.util.js";
import type { MaskPhoneNumberArgumentsType } from "./mask-phone-number.type.js";

/**
 * Masks the digits of a phone number and keeps separators in place.
 *
 * The call takes the bare text or one arguments object. Spaces, hyphens, plus
 * signs and brackets stay. Any other non-digit stays as it is. The last
 * `unmaskedEndLength` digits stay visible; a value with no more digits than
 * that is masked whole. A value with no digits returns `undefined`. `NaN` and a
 * negative length are `0`. Nothing throws and no input is mutated.
 *
 * @example
 * maskPhoneNumber("+1 202-555-0147") // "+* ***-***-0147"
 * maskPhoneNumber("1234") // "****"
 * maskPhoneNumber("no digits") // undefined
 * maskPhoneNumber({ text: "555-0147", unmaskedEndLength: 2 }) // "***-**47"
 * @see {@link maskCreditCard} Masks the digits of a card number.
 * @see {@link maskString} Masks the middle of text.
 */
export function maskPhoneNumber(
    input: string | MaskPhoneNumberArgumentsType,
): string | undefined {
    return maskDigits(input);
}
