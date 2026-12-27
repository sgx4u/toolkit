import { freeEmailProviders } from "../data/free-email-providers.data.js";
import {
    matchesListedDomain,
    readEmailDomain,
} from "../utils/email-domain.util.js";

let providers: Set<string> | undefined;

/**
 * Reports whether an email address uses a free consumer mailbox provider.
 *
 * Use it on a form that asks for a work address. Text that `isEmail` refuses
 * gives `false`. The domain is compared without ASCII case, and a subdomain of
 * a listed provider matches too. The table includes Gmail, Yahoo, Outlook,
 * Hotmail, iCloud, Proton, GMX, Yandex, Mail.ru and the other domains of the
 * shipped public list. A disposable domain is not a free provider unless it is
 * on both lists. Empty text gives `false`. Nothing throws and no input is
 * mutated.
 *
 * @example
 * isFreeEmailProvider("user@gmail.com") // true
 * isFreeEmailProvider("user@mail.ru") // true
 * isFreeEmailProvider("user@company.com") // false
 * isFreeEmailProvider("user@mailinator.com") // false
 * @see {@link isDisposableEmail} Checks a throwaway mail domain.
 * @see {@link getEmailSuggestion} Suggests a correction for a mistyped provider domain.
 */
export function isFreeEmailProvider(text: string): boolean {
    const domain = readEmailDomain(text);
    if (domain === undefined) return false;

    return matchesListedDomain(domain, readProviders());
}

/** The provider set, built on the first call. */
function readProviders(): Set<string> {
    providers ??= new Set(freeEmailProviders.split("\n"));

    return providers;
}
