import { disposableEmailDomains } from "../data/disposable-email-domains.data.js";
import {
    matchesListedDomain,
    readEmailDomain,
} from "../utils/email-domain.util.js";

let domains: Set<string> | undefined;

/**
 * Reports whether the domain of an email address is a throwaway mail service.
 *
 * Text that `isEmail` refuses gives `false`. The domain is compared without
 * ASCII case. A listed domain matches, and so does a subdomain of a listed
 * domain. The table is the `disposable_email_blocklist.conf` list. The
 * compressed table is about 60 kB. Empty text gives `false`. Nothing throws and
 * no input is mutated.
 *
 * @example
 * isDisposableEmail("user@mailinator.com") // true
 * isDisposableEmail("user@foo.mailinator.com") // true
 * isDisposableEmail("user@gmail.com") // false
 * isDisposableEmail("not-an-email") // false
 * @see {@link isRoleEmail} Checks a role or shared mailbox local part.
 * @see {@link isFreeEmailProvider} Checks a free consumer mailbox provider.
 */
export function isDisposableEmail(text: string): boolean {
    const domain = readEmailDomain(text);
    if (domain === undefined) return false;

    return matchesListedDomain(domain, readDomains());
}

/** The domain set, built on the first call. */
function readDomains(): Set<string> {
    domains ??= new Set(disposableEmailDomains.split("\n"));

    return domains;
}
