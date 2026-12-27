/**
 * The domains of common mail providers that `getEmailSuggestion` can suggest.
 *
 * Collected by hand from the addresses each provider offers or has offered.
 * `outlook.cm` and `outlook.co` are listed so that they are not read as a slip
 * of `outlook.com`: their MX records named Microsoft's consumer mail servers
 * on 2026-12-23. `hotmail.com.mx` accepted no mail that day and is left out.
 */
export const emailProviderDomains: readonly string[] = [
    "aol.com",
    "aol.co.uk",
    "fastmail.com",
    "fastmail.fm",
    "gmail.com",
    "gmx.at",
    "gmx.ch",
    "gmx.com",
    "gmx.de",
    "gmx.net",
    "googlemail.com",
    "hey.com",
    "hotmail.be",
    "hotmail.ca",
    "hotmail.co.jp",
    "hotmail.co.uk",
    "hotmail.com",
    "hotmail.com.ar",
    "hotmail.com.au",
    "hotmail.com.br",
    "hotmail.de",
    "hotmail.es",
    "hotmail.fr",
    "hotmail.it",
    "hotmail.nl",
    "icloud.com",
    "live.ca",
    "live.co.uk",
    "live.com",
    "live.com.au",
    "live.com.mx",
    "live.de",
    "live.fr",
    "live.it",
    "live.nl",
    "mac.com",
    "mail.com",
    "me.com",
    "msn.com",
    "outlook.com",
    "outlook.cm",
    "outlook.co",
    "outlook.com.au",
    "outlook.de",
    "outlook.es",
    "outlook.fr",
    "outlook.it",
    "outlook.jp",
    "pm.me",
    "proton.me",
    "protonmail.ch",
    "protonmail.com",
    "rocketmail.com",
    "yahoo.ca",
    "yahoo.co.in",
    "yahoo.co.jp",
    "yahoo.co.uk",
    "yahoo.com",
    "yahoo.com.ar",
    "yahoo.com.au",
    "yahoo.com.br",
    "yahoo.com.mx",
    "yahoo.de",
    "yahoo.es",
    "yahoo.fr",
    "yahoo.in",
    "yahoo.it",
    "yandex.com",
    "yandex.ru",
    "ymail.com",
    "zoho.com",
];

/**
 * The provider names that are long and unusual enough to recognise with a
 * typing slip. A short name such as `live` is one letter away from `love`,
 * `life` and `line`, which are other people's domains.
 */
export const emailDistinctNames: readonly string[] = [
    "gmail",
    "googlemail",
    "yahoo",
    "hotmail",
    "outlook",
    "icloud",
    "fastmail",
    "protonmail",
    "rocketmail",
];

/** Real domain names one typing slip away from a name above. */
export const emailRealNames: readonly string[] = ["gail", "grail"];
