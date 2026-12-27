import { roleEmailLocalParts } from "../data/role-email-local-parts.data.js";
import { isEmail } from "../is-email/is-email.js";
import { toAsciiLowerCase } from "../utils/ascii-case.util.js";

let localParts: Set<string> | undefined;

/**
 * Reports whether an email address names a role or a shared mailbox.
 *
 * Text that `isEmail` refuses gives `false`. The local part is compared in
 * ASCII lower case, and a `+tag` is ignored, so `Admin+news@example.com`
 * matches `admin`. The table is the Mixmax role-based list, which includes
 * `admin`, `info`, `support`, `noreply`, `no-reply`, `postmaster`, `abuse`,
 * `webmaster`, `sales` and `billing`. Empty text gives `false`. Nothing throws
 * and no input is mutated.
 *
 * @example
 * isRoleEmail("admin@example.com") // true
 * isRoleEmail("Admin+news@example.com") // true
 * isRoleEmail("jane.doe@example.com") // false
 * isRoleEmail("not-an-email") // false
 * @see {@link isDisposableEmail} Checks a throwaway mail domain.
 */
export function isRoleEmail(text: string): boolean {
    if (!isEmail(text)) return false;

    const at = text.lastIndexOf("@");
    const local = stripTag(toAsciiLowerCase(text.slice(0, at)));

    return readLocalParts().has(local);
}

/** The local-part set, built on the first call. */
function readLocalParts(): Set<string> {
    localParts ??= new Set(roleEmailLocalParts.split("\n"));

    return localParts;
}

/** `local` without a `+tag`. A leading `+` is kept, because it is the name. */
function stripTag(local: string): string {
    const tag = local.indexOf("+");
    if (tag <= 0) return local;

    return local.slice(0, tag);
}
