import { getDamerauLevenshteinDistance } from "@sgx4u/string";
import {
    emailDistinctNames,
    emailProviderDomains,
    emailRealNames,
} from "../data/email-providers.data.js";
import { isEmail } from "../is-email/is-email.js";
import { toAsciiLowerCase } from "../utils/ascii-case.util.js";

/** Endings that are a slip of `com` and that no domain can have. */
const mistypedCom = /^(?:cim|cmo|col|comm|con|coom|cpm|ocm|vom|xom)$/;
/** Endings that are a slip of `com` and that a country also uses. */
const countryLikeCom = /^(?:cm|co|om)$/;

/**
 * Suggests the address someone meant when its mail provider is mistyped.
 *
 * Show the result as a question, such as "Did you mean sam@gmail.com?", and
 * let the person decide. It finds one typing slip in the name of a large
 * provider (a letter that is missing, extra, wrong or swapped with the next
 * one) and a mistyped `.com`. The part before the `@` stays as it is typed.
 *
 * Three kinds of domain that can belong to someone else give no suggestion: a
 * provider's own domain such as `yahoo.co.uk` or `ymail.com`, a short name such
 * as `love.com` next to `live.com`, and a name that starts with another letter,
 * such as `cloud.com` next to `icloud.com`.
 *
 * @returns The corrected address, or `undefined` when there is nothing to suggest or `isEmail` does not accept the text.
 * @example
 * getEmailSuggestion("sam@gmial.com") // "sam@gmail.com"
 * getEmailSuggestion("sam@hotmail.con") // "sam@hotmail.com"
 * getEmailSuggestion("sam@yaho.co.uk") // "sam@yahoo.co.uk"
 * getEmailSuggestion("sam@company.com") // undefined
 * @see {@link normalizeEmail} Writes one form for all spellings of a mailbox.
 * @see {@link isFreeEmailProvider} Checks a free consumer mailbox provider.
 */
export function getEmailSuggestion(text: string): string | undefined {
    if (!isEmail(text)) return undefined;

    const at = text.lastIndexOf("@");
    const domain = toAsciiLowerCase(text.slice(at + 1));
    if (emailProviderDomains.includes(domain)) return undefined;

    const dot = domain.indexOf(".");
    const typedName = domain.slice(0, dot);
    const name = correctName(typedName);
    const isDistinct = emailDistinctNames.includes(name);
    const ending = correctEnding({
        ending: domain.slice(dot + 1),
        isDistinct,
    });
    const suggestion = `${name}.${ending}`;

    return suggestion !== domain && emailProviderDomains.includes(suggestion)
        ? `${text.slice(0, at)}@${suggestion}`
        : undefined;
}

/** The provider name that `name` is one slip away from, or `name` itself. */
function correctName(name: string): string {
    if (emailRealNames.includes(name)) return name;

    return (
        emailDistinctNames.find(
            (candidate) =>
                candidate[0] === name[0] &&
                isOneSlip({ typed: name, meant: candidate }),
        ) ?? name
    );
}

/** Corrects a mistyped `com`. An ending a country uses is only corrected after a distinct name. */
function correctEnding({
    ending,
    isDistinct,
}: {
    ending: string;
    isDistinct: boolean;
}): string {
    return mistypedCom.test(ending) ||
        (isDistinct && countryLikeCom.test(ending))
        ? "com"
        : ending;
}

/** Whether one letter is missing, extra or wrong, or two neighbours are swapped. */
function isOneSlip({
    typed,
    meant,
}: {
    typed: string;
    meant: string;
}): boolean {
    // A longer name cannot be one letter away, so it is not compared.
    if (Math.abs(typed.length - meant.length) > 1) return false;
    const distance = getDamerauLevenshteinDistance({
        first: typed,
        second: meant,
        unit: "codeUnit",
    });

    return distance !== undefined && distance <= 1;
}
