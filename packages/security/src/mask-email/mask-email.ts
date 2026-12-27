import { splitGraphemes } from "@sgx4u/string";
import { readTextArguments } from "../utils/text-arguments.util.js";
import { toCount } from "../utils/count.util.js";
import { readMaskGrapheme } from "../utils/mask.util.js";
import type { MaskEmailArgumentsType } from "./mask-email.type.js";

/**
 * Masks the local part of an email address.
 *
 * The call takes the bare text or one arguments object.
 * `jane@example.com` becomes `j***@example.com` with the defaults. The
 * address is split on the last `@`, because a quoted local part may hold
 * one. When there is no `@`, or the local part or the domain is empty, the
 * result is `undefined`. A local part no longer than `unmaskedLocalLength`
 * is masked whole, so an address is never shown as it is. Nothing throws and
 * no input is mutated.
 *
 * @example
 * maskEmail("jane@example.com") // "j***@example.com"
 * maskEmail("no-at") // undefined
 * maskEmail("a@b.co") // "*@b.co"
 * maskEmail({ text: "jane@example.com", unmaskedDomain: false }) // "j***@*******.***"
 * @see {@link maskString} Masks the middle of text.
 * @see {@link maskCreditCard} Masks the digits of a card number.
 * @see {@link maskPhoneNumber} Masks the digits of a phone number.
 */
export function maskEmail(
    input: string | MaskEmailArgumentsType,
): string | undefined {
    const {
        text,
        maskCharacter,
        unmaskedLocalLength = 1,
        unmaskedDomain = true,
    } = readTextArguments<MaskEmailArgumentsType>(input);
    const atIndex = text.lastIndexOf("@");
    if (atIndex <= 0 || atIndex === text.length - 1) return undefined;

    const mask = readMaskGrapheme(maskCharacter);
    const visible = toCount(unmaskedLocalLength);
    const local = text.slice(0, atIndex);
    const domain = text.slice(atIndex + 1);

    return `${maskLocal(local, mask, visible)}@${maskDomain(domain, mask, unmaskedDomain)}`;
}

/** Masks the local part after `visible` graphemes, or all of a shorter one. */
function maskLocal(local: string, mask: string, visible: number): string {
    const graphemes = splitGraphemes(local);
    const shown = graphemes.length > visible ? visible : 0;

    return (
        graphemes.slice(0, shown).join("") +
        mask.repeat(graphemes.length - shown)
    );
}

/** Copies the domain, or masks every grapheme other than `.`. */
function maskDomain(
    domain: string,
    mask: string,
    unmaskedDomain: boolean,
): string {
    if (unmaskedDomain) return domain;

    return splitGraphemes(domain)
        .map((grapheme) => (grapheme === "." ? grapheme : mask))
        .join("");
}
