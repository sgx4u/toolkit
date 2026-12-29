import { readTextArguments } from "../utils/text-arguments.util.js";
import { findNamedSecrets } from "../utils/named-secret.util.js";
import { separateRanges } from "../utils/range.util.js";
import { findSecrets } from "../utils/secret.util.js";
import type { SecretMatchType } from "../utils/secret.util.js";
import { normalizeName } from "../utils/sensitive-name.util.js";
import type { RedactSecretsArgumentsType } from "./redact-secrets.type.js";

/**
 * Replaces API keys, tokens and private keys in text before it is logged
 * or sent to a model.
 *
 * The call takes the bare text or one arguments object. Only a secret
 * identified by its own shape or its place is replaced: a known prefix or mark,
 * such as `.atlasv1.` in a Terraform Cloud token or `Q~` in an Azure client
 * secret, a fixed length, a PEM private-key block, the password of
 * `scheme://user:password@host`, the credentials of an `Authorization` header,
 * and a `Bearer` or `Basic` value. Only that password or value is replaced, not
 * the text around it. Any number of spaces or tabs on a line may stand between
 * a header name, its scheme and the credentials. In a header, the credentials
 * after a known scheme such as `Bearer`, `Basic`, `Digest`, `Token`, `ApiKey`,
 * `OAuth` or `AWS4-HMAC-SHA256` are replaced whatever their shape, all the
 * `name=value` parameters together; after another word, when they are 8 or more
 * characters with a digit; without a scheme, when they are one run of 16 or
 * more Base64 or `-_~` characters with a letter and a digit. A private key
 * whose END line is missing is replaced to the end of the text, when Base64 or
 * a key field follows its BEGIN line. Without an `Authorization` name before
 * it, a `Bearer` value is replaced when it looks like a token and a `Basic`
 * value when it decodes from Base64 to UTF-8 text `name:password`, with both
 * parts filled and no control character. A secret right after an escape of
 * escaped or encoded text, such as `\n` or `%3D`, is found. A JSON Web Token
 * with a header over 4,096 characters is not. A URL password that holds `/`,
 * `?` or `#` without percent-encoding is found only with at most 256 characters
 * before the first such mark and 256 after it. One that starts with digits and
 * then one of the three reads as a port and is not found. So does one that
 * starts with digits, then `,` or `;` and a `name=`, or `,` or `|` and a whole
 * email address. A password that is only a variable, `${NAME}` or `$NAME`,
 * stays. Percent-encode a password with `@` before such a mark, as in `p@ss#1`.
 * It is replaced whole only when the text from that `@` to the mark has no `.`
 * or `:` and is not `localhost`, and no `=` and no closing `/` stands before
 * the next `@`, so that the host of `//user:pw@host.com/@scope` stays. A host
 * without a dot or port, then a path or query with `@`, can be replaced with
 * the password. Other text is left unchanged. Of matches that overlap, the
 * earliest, then the longest, is replaced, and one that runs past it is
 * replaced from where it ends.
 *
 * With `isFindingNamedSecrets`, the value written after a secret name is
 * replaced too, as the kind `"namedSecret"` of `redactText` describes. A value
 * that is also a secret of a known shape is replaced once. The default
 * replacement is `[REDACTED]`. No input is mutated. An error thrown by your own
 * `replacement` is not caught.
 *
 * @example
 * redactSecrets("token ghp_abcdefghijklmnopqrstuvwxyz1234567890")
 * // "token [REDACTED]"
 * redactSecrets({ text: "no secret here" }) // "no secret here"
 * redactSecrets("Authorization: Bearer abc123") // "Authorization: Bearer [REDACTED]"
 * redactSecrets("postgres://admin:hunter2@db/app") // "postgres://admin:[REDACTED]@db/app"
 * redactSecrets({ text: "DB_PASSWORD=hunter2", isFindingNamedSecrets: true })
 * // "DB_PASSWORD=[REDACTED]"
 * @see {@link maskString} Masks the middle of text.
 * @see {@link maskEmail} Masks the local part of an email address.
 * @see {@link redactText} Also finds personal data, with reversible
 * placeholders.
 * @see {@link redactUrl} Also hides secret query parameters of a URL.
 * @see {@link redactObject} Redacts every string of an object.
 */
export function redactSecrets(
    input: string | RedactSecretsArgumentsType,
): string {
    const {
        text,
        replacement = "[REDACTED]",
        isFindingNamedSecrets = false,
        secretNames = [],
    } = readTextArguments<RedactSecretsArgumentsType>(input);
    const matches = isFindingNamedSecrets
        ? findWithNamedSecrets(text, secretNames)
        : findSecrets(text);
    if (matches.length === 0) return text;

    let result = "";
    let cursor = 0;
    for (const match of matches) {
        result += text.slice(cursor, match.start);
        result +=
            typeof replacement === "string"
                ? replacement
                : replacement(match.kind, text.slice(match.start, match.end));
        cursor = match.end;
    }

    return result + text.slice(cursor);
}

/** The secrets of a known shape and the values after secret names. */
function findWithNamedSecrets(
    text: string,
    secretNames: readonly string[],
): SecretMatchType[] {
    const moreNames = new Set(secretNames.map((name) => normalizeName(name)));
    const named = findNamedSecrets(text, moreNames).map((range) => ({
        ...range,
        kind: "namedSecret" as const,
    }));

    // A known shape comes first, so it names a value that both find.
    return separateRanges([...findSecrets(text), ...named]);
}
