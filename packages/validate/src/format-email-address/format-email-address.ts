import type { EmailAddressType } from "./format-email-address.type.js";
import { isEmail } from "../is-email/is-email.js";
import { toSingleLine } from "../utils/single-line.util.js";

/** Characters a display name may only hold inside quotes. */
const specialCharacters = /[()<>[\]:;@\\,."]/;
/** An encoded word such as `=?utf-8?q?...?=`, which unquoted would be decoded. */
const encodedWord = /=\?[^?]*\?[bq]\?[^?]*\?=/i;

/**
 * Writes a name and an email address as one mailbox of a mail header.
 *
 * Use it for the `from`, `to` or `reply_to` text of a mail service when the
 * name comes from a user or a company. The name is put in quotes, with `"`
 * and `\` escaped, only when it holds a character that needs them or an
 * encoded word such as `=?utf-8?q?...?=`, so it is not decoded. Line
 * breaks and other control characters become a space, so the name cannot add
 * a header. A name in other scripts stays as it is typed. Without a name, or
 * with a blank one, the result is the address alone.
 *
 * @returns The mailbox text, or `undefined` when `isEmail` does not accept the address.
 * @example
 * formatEmailAddress({ name: "Jane Doe", address: "jane@example.com" }) // "Jane Doe <jane@example.com>"
 * formatEmailAddress({ name: "Acme, Inc.", address: "hi@acme.com" }) // '"Acme, Inc." <hi@acme.com>'
 * formatEmailAddress({ address: "hi@acme.com" }) // "hi@acme.com"
 * formatEmailAddress({ name: "Jane", address: "jane" }) // undefined
 * @see {@link parseEmailAddresses} Reads names and addresses out of a list.
 * @see {@link formatEmailReply} Picks the recipients of a reply.
 */
export function formatEmailAddress({
    name = "",
    address,
}: EmailAddressType): string | undefined {
    if (!isEmail(address)) return undefined;

    const shownName = toSingleLine(name);
    if (shownName === "") return address;

    const isQuoted =
        specialCharacters.test(shownName) || encodedWord.test(shownName);
    const phrase = isQuoted
        ? `"${shownName.replace(/["\\]/g, "\\$&")}"`
        : shownName;

    return `${phrase} <${address}>`;
}
