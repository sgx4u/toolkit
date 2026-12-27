import { emailMailboxRules } from "../data/email-mailbox-rules.data.js";
import { isEmail } from "../is-email/is-email.js";
import { toAsciiLowerCase } from "../utils/ascii-case.util.js";

/**
 * Writes one form of an email address for all spellings of its mailbox.
 *
 * Use it to spot a second account of the same person, and keep sending mail
 * to the address as it was typed. The result is lower case. For a mail
 * provider that is known to ignore a part of the address, that part is left
 * out: a `+tag` for Gmail, Outlook, iCloud, Fastmail and Proton, a
 * `-keyword` for Yahoo, the dots for Gmail, and dots, hyphens and underscores
 * for Proton. The domains that share a mailbox become one: `googlemail.com`
 * is written as `gmail.com`, and `pm.me`, `protonmail.com` and
 * `protonmail.ch` as `proton.me`.
 *
 * An address is only written in lower case when leaving a part out would give
 * one that `isEmail` does not accept, such as `aaa.+news@outlook.com`.
 *
 * Every other domain keeps its whole address, also when the provider hosts
 * it, because the text does not show who hosts a domain.
 *
 * @returns The mailbox form, or `undefined` when `isEmail` does not accept the text.
 * @example
 * normalizeEmail("Jane.Doe+news@Gmail.com") // "janedoe@gmail.com"
 * normalizeEmail("Jane.Doe+news@Outlook.com") // "jane.doe@outlook.com"
 * normalizeEmail("Jane.Doe+news@Company.com") // "jane.doe+news@company.com"
 * @see {@link getEmailSuggestion} Suggests a correction for a mistyped provider domain.
 * @see {@link formatEmailReply} Leaves your own mailboxes out of a reply.
 * @see {@link getEmailInboxLink} Gives the web inbox of the provider.
 */
export function normalizeEmail(text: string): string | undefined {
    if (!isEmail(text)) return undefined;

    const address = toAsciiLowerCase(text);
    const at = address.lastIndexOf("@");
    const domain = address.slice(at + 1);
    const rule = emailMailboxRules.find(({ domains }) =>
        domains.includes(domain),
    );
    if (rule === undefined) return address;

    const local = address.slice(0, at);
    const tag = local.indexOf(rule.tag);
    const name = tag > 0 ? local.slice(0, tag) : local;
    // A name of only ignored characters is not a mailbox of the provider.
    const mailbox = (rule.ignored && name.replace(rule.ignored, "")) || name;

    const result = `${mailbox}@${rule.domain ?? domain}`;

    return isEmail(result) ? result : address;
}
