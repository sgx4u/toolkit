import type { EmailInboxLinkType } from "./get-email-inbox-link.type.js";
import { emailInboxes } from "../data/email-inboxes.data.js";
import { emailMailboxRules } from "../data/email-mailbox-rules.data.js";
import { readEmailDomain } from "../utils/email-domain.util.js";

/**
 * Gives the name and web inbox of the mail provider of an email address.
 *
 * Use it for an "Open Gmail" button on the page that asks a person to check
 * their mail after a sign-up, a magic link or a password reset. The providers
 * are Gmail, Outlook (with Hotmail, Live and MSN), Yahoo Mail, iCloud Mail,
 * Proton Mail and Fastmail, with the domains `normalizeEmail` has rules for.
 *
 * The domain must be one of those, in any case. A subdomain of one does not
 * count. A company domain gives `undefined` also when one of these providers
 * hosts it, because the text does not show who hosts a domain.
 *
 * The link holds no part of the address. It opens the provider's web mail,
 * which asks the person to sign in, or shows the account the browser uses,
 * which can be another one than `email`.
 *
 * @returns The provider and the link, or `undefined` when `isEmail` does not
 * accept the text or the domain is not listed.
 * @example
 * getEmailInboxLink("sam@googlemail.com") // { provider: "Gmail", url: "https://mail.google.com/mail/" }
 * getEmailInboxLink("sam@acme.com") // undefined
 * @see {@link normalizeEmail} Writes one form for all spellings of a mailbox.
 * @see {@link isFreeEmailProvider} Covers many more consumer mail domains.
 */
export function getEmailInboxLink(
    email: string,
): EmailInboxLinkType | undefined {
    const domain = readEmailDomain(email);
    if (domain === undefined) return undefined;

    const rule = emailMailboxRules.find(({ domains }) =>
        domains.includes(domain),
    );
    const inbox = emailInboxes.find((entry) =>
        rule?.domains.includes(entry.domain),
    );

    return inbox && { provider: inbox.provider, url: inbox.url };
}
