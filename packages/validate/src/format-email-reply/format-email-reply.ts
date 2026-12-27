import type { EmailAddressType } from "../format-email-address/format-email-address.type.js";
import type {
    EmailReplyOptionsType,
    EmailReplyType,
} from "./format-email-reply.type.js";
import { normalizeEmail } from "../normalize-email/normalize-email.js";
import { parseEmailAddresses } from "../parse-email-addresses/parse-email-addresses.js";
import { removeSubjectMarks, replyMarks } from "../utils/email-subject.util.js";

/** The most ids `references` holds, so a long thread keeps a short header. */
const mostReferences = 20;

/** A message id in its angle brackets. */
const bracketedId = /<[^\s<>\p{Cc}]+>/gu;

/**
 * Gives the recipients, subject and threading headers of a reply to a received
 * mail.
 *
 * Use it in a support desk, a shared inbox or a mail agent before the reply
 * goes to a mail library or service. Pass the header values of the received
 * mail. Without the threading headers the recipient sees a new conversation.
 *
 * **Recipients.** The reply goes to `Reply-To`, or to `From` when `Reply-To`
 * names nobody but you. The mail is your own when `From` holds only your
 * addresses and `Reply-To` adds nobody, and then the reply goes to its `To`.
 * With `replyAll`, the other `To` addresses stay in `to` and the `Cc`
 * addresses in `cc`; when `to` would be empty, the first `cc` address moves
 * there. Your own addresses are left out and an address appears once, both
 * compared by `normalizeEmail`. Addresses and names are read as
 * `parseEmailAddresses` reads them, and an entry it refuses is left out.
 * Encoded words such as `=?utf-8?q?...?=` are not decoded, so decode the
 * headers first, or a name keeps the raw code. A
 * refused entry in `From` or `Reply-To` can be somebody else, so the mail
 * then does not count as your own: when neither header gives another address,
 * `to` is empty, or with `replyAll` holds only the other recipients. Both
 * lists can be empty, so check `to` before you send.
 *
 * **Subject.** `Re:` and the subject on one line, without the reply marks it
 * starts with, such as `AW:` or `SV:`. Forward marks and bracketed tags stay.
 *
 * **Threading.** `inReplyTo` is the `Message-ID` of the mail. `references` is
 * its `References`, or else the single id of its `In-Reply-To`, followed by
 * that `Message-ID` (RFC 5322, section 3.6.4). Above 20 ids, the first one
 * and the latest 19 stay. An id is read from its angle brackets; a value
 * without them counts when it is one word with an `@`. Without a
 * `Message-ID`, both headers are left out.
 *
 * @returns The reply. Write each recipient with `formatEmailAddress`.
 * @example
 * formatEmailReply({ from: "Jane <jane@x.com>", subject: "AW: Invoice", messageId: "<2@x.com>", references: "<1@x.com>", ownAddresses: ["help@acme.com"] })
 * // { to: [{ name: "Jane", address: "jane@x.com" }], cc: [], subject: "Re: Invoice", inReplyTo: "<2@x.com>", references: "<1@x.com> <2@x.com>" }
 * @see {@link formatEmailAddress} Writes one recipient for a header.
 * @see {@link normalizeEmailSubject} Removes reply and forward marks.
 * @see {@link getAutomatedEmailType} Finds mail that should get no answer.
 */
export function formatEmailReply(
    options: EmailReplyOptionsType,
): EmailReplyType {
    const { subject = "" } = options;

    return {
        ...pickRecipients(options),
        subject: `Re: ${removeSubjectMarks(subject, replyMarks)}`.trimEnd(),
        ...buildThreadHeaders(options),
    };
}

/** The `to` and `cc` of the reply. */
function pickRecipients({
    from,
    to,
    cc,
    replyTo,
    ownAddresses,
    replyAll = false,
}: EmailReplyOptionsType): Pick<EmailReplyType, "to" | "cc"> {
    const own = new Set(ownAddresses.map(normalizeEmail));
    // The mailboxes that are already placed, or are yours.
    const taken = new Set(own);

    /** The addresses of the lists that are not yet taken, which it then takes. */
    function take(addresses: EmailAddressType[]): EmailAddressType[] {
        return addresses.filter(({ address }) => {
            const mailbox = normalizeEmail(address);
            if (taken.has(mailbox)) return false;
            taken.add(mailbox);

            return true;
        });
    }

    const replyToHeader = readHeader(replyTo);
    const fromHeader = readHeader(from);
    let sender = take(replyToHeader.addresses);
    if (sender.length === 0) sender = take(fromHeader.addresses);
    // A refused entry can be somebody else, so it never makes a mail your own.
    const isOwnMail =
        sender.length === 0 &&
        fromHeader.addresses.length > 0 &&
        fromHeader.invalid.length === 0 &&
        replyToHeader.invalid.length === 0;
    const direct =
        replyAll || isOwnMail
            ? sender.concat(take(readHeader(to).addresses))
            : sender;
    const copies = replyAll ? take(readHeader(cc).addresses) : [];

    return direct.length === 0
        ? { to: copies.slice(0, 1), cc: copies.slice(1) }
        : { to: direct, cc: copies };
}

/** The names and addresses of a header without group names, and its refused entries. */
function readHeader(header = ""): {
    addresses: EmailAddressType[];
    invalid: string[];
} {
    const { addresses, invalid } = parseEmailAddresses(header);

    return {
        addresses: addresses.map(({ name, address }) =>
            name === undefined ? { address } : { name, address },
        ),
        invalid,
    };
}

/** `inReplyTo` and `references`, or neither when the mail has no id. */
function buildThreadHeaders({
    messageId,
    references,
    inReplyTo,
}: EmailReplyOptionsType): Pick<EmailReplyType, "inReplyTo" | "references"> {
    const parent = readIds(messageId)[0];
    if (parent === undefined) return {};

    let ancestors = readIds(references);
    if (ancestors.length === 0) {
        const answered = readIds(inReplyTo);
        if (answered.length === 1) ancestors = answered;
    }

    const earlier = new Set(ancestors);
    earlier.delete(parent);
    const ids = [...earlier, parent];
    if (ids.length > mostReferences) {
        ids.splice(1, ids.length - mostReferences);
    }

    return { inReplyTo: parent, references: ids.join(" ") };
}

/** The message ids of a header value, each in angle brackets. */
function readIds(header = ""): string[] {
    const ids = header.match(bracketedId);
    if (ids !== null) return ids;

    const bare = header.trim();
    const isId = bare.includes("@") && /^[^\s<>\p{Cc}]+$/u.test(bare);

    return isId ? [`<${bare}>`] : [];
}
