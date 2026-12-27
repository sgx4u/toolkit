import { normalizeName } from "../utils/sensitive-name.util.js";
import { findUrlSecretRanges, urlSecretNames } from "../utils/url.util.js";
import type { RedactUrlArgumentsType } from "./redact-url.type.js";

/**
 * Hides the password and the secret parameters of a URL before it is logged
 * or reported.
 *
 * The call takes the URL itself or one arguments object. Replaced are the
 * password of `//user:password@host`, the values of secret parameters in the
 * query, the fragment and the `;name=value` parameters before them, as in
 * `;jsessionid=x` or `sqlserver://host;password=x;`, and every secret
 * `redactSecrets` finds. Everything else stays character for character, and a
 * URL without secrets comes back unchanged. A parameter is secret when its name
 * is `code`, `key`, `sig` or `sid`, or is a secret key name of `redactObject`,
 * such as `token`, `new_password2` or `SMTP_PASS`. A `;` parameter ends at `;`,
 * and after a `/` of the path also at `/`. An encoded value that holds such a
 * parameter or a known secret, such as a return address, is replaced whole. A
 * user name without a password stays unless it is a known secret. Another
 * secret in the path without a known shape stays. A password that holds `/`,
 * `?` or `#` should be percent-encoded; one that is not is still hidden, unless
 * it starts with digits and then one of the three, which reads as a port, as do
 * digits followed by `,` or `;` and a `name=`. Percent-encode a password with
 * `@` before such a mark: the limits of `redactSecrets` apply to it. Nothing
 * throws and no input is mutated.
 *
 * @example
 * redactUrl("postgres://admin:hunter2@db.example.com/app")
 * // "postgres://admin:[REDACTED]@db.example.com/app"
 * redactUrl("/callback?code=abc123&page=2") // "/callback?code=[REDACTED]&page=2"
 * redactUrl({ url: "/a?invite=x42", parameters: ["invite"], replacement: "***" })
 * // "/a?invite=***"
 * @see {@link redactSecrets} Removes keys and tokens from any text.
 * @see {@link redactObject} Redacts an object, URLs in its strings included.
 */
export function redactUrl(input: string | RedactUrlArgumentsType): string {
    const {
        url,
        parameters = [],
        replacement = "[REDACTED]",
    }: RedactUrlArgumentsType = typeof input === "string"
        ? { url: input }
        : input;

    const names = new Set([
        ...urlSecretNames,
        ...parameters.map((name) => normalizeName(name)),
    ]);
    let result = "";
    let cursor = 0;
    for (const { start, end } of findUrlSecretRanges(url, names)) {
        result += url.slice(cursor, start) + replacement;
        cursor = end;
    }

    return result + url.slice(cursor);
}
