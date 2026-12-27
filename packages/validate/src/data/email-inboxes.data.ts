/** The web inbox of one mail provider. */
export type EmailInboxType = {
    /** One domain of the provider's rule in `emailMailboxRules`. */
    domain: string;
    /** The name of the provider's mail service. */
    provider: string;
    /** The web address of its inbox. */
    url: string;
};

/**
 * The web inbox of each provider of `emailMailboxRules`, which holds the
 * domains. Each address was checked on 2026-12-24, against the provider's own
 * page or by opening it without signing in.
 *
 * Sources:
 * - Gmail: opening https://mail.google.com/mail/ leads to the Google sign-in for mail.
 * - Outlook: the "Sign in" link of https://support.microsoft.com/en-us/accounts-billing/manage/how-to-sign-in-to-outlook-com leads to https://outlook.live.com/mail/
 * - Yahoo Mail: opened https://mail.yahoo.com/
 * - iCloud Mail: opened https://www.icloud.com/mail/
 * - Proton Mail: opened https://mail.proton.me/
 * - Fastmail: opened https://app.fastmail.com/
 */
export const emailInboxes: readonly EmailInboxType[] = [
    {
        domain: "gmail.com",
        provider: "Gmail",
        url: "https://mail.google.com/mail/",
    },
    {
        domain: "outlook.com",
        provider: "Outlook",
        url: "https://outlook.live.com/mail/",
    },
    {
        domain: "yahoo.com",
        provider: "Yahoo Mail",
        url: "https://mail.yahoo.com/",
    },
    {
        domain: "icloud.com",
        provider: "iCloud Mail",
        url: "https://www.icloud.com/mail/",
    },
    {
        domain: "proton.me",
        provider: "Proton Mail",
        url: "https://mail.proton.me/",
    },
    {
        domain: "fastmail.com",
        provider: "Fastmail",
        url: "https://app.fastmail.com/",
    },
];
