import { createSpanFinder, createSpanWriter } from "../utils/redaction.util.js";
import type {
    RedactTextArgumentsType,
    RedactTextResultType,
} from "./redact-text.type.js";

/**
 * Replaces personal data and secrets in text with placeholders that
 * `restoreText` can turn back.
 *
 * The call takes the bare text or one arguments object. The built-in kinds are
 * email addresses, payment card numbers, IP addresses, phone numbers, Aadhaar
 * numbers, PANs, UPI IDs, IBANs, US Social Security numbers written in three
 * groups, the national identity numbers of the countries in
 * `nationalIdCountries`, MAC addresses and the secrets `redactSecrets` finds.
 * An email address may have its `@` written as `%40`, as in a URL. An address
 * may hold letters with accents or of other alphabets, also in its domain;
 * letters written right before one with no space are hidden with it, and a
 * domain in another alphabet is read up to white space, punctuation or the end
 * of the text. A card number written without separators counts only when it
 * starts with 2 to 6. The long fraction of a decimal, such as a coordinate, is
 * no card or Aadhaar number. No card, Aadhaar, Social Security, national
 * identity, IBAN or phone number is looked for in a UUID, or in a run of digits
 * that reads as a date and time of 1900 to 2099, as `yyyymmddHHmm` with or
 * without seconds and milliseconds, so a number written like one is missed. The
 * file name of an image for a dense screen, such as `img@2x.png`, is not an
 * address. An IPv6 address needs at least three groups, or two with a digit, so
 * `::1` is not found. A value right after an escape such as `\n` or `%3D` is
 * found. A no-break space counts as a space, and in a number a typographic
 * hyphen, en dash or minus sign counts as a hyphen. With the secret kind on,
 * the `name@host` or `password@host` of a URL is not read as an address. Such a
 * URL ends at white space, also escaped or encoded, at a punctuation mark
 * outside ASCII and, before the password, at a letter outside ASCII or at `,`,
 * `;`, `|`, a quote or a bracket, so an address after it is found. A national
 * identity number written without separators in a list without spaces, as in
 * `1,12345678909`, is not found. The same value gets the same placeholder. Of
 * values that overlap, the earliest, then the longest, is replaced whole; one
 * that runs past it is replaced from where it ends, so no part of either stays.
 * Where the same characters are a national identity number and a card or phone
 * number, they are named `"nationalId"`, and an Aadhaar number or an SSN keeps
 * its own kind. A phone number without `+` is found only for the countries in
 * `phoneCountries`, and not in a date, a time, a version, an IP address, a
 * decimal, an amount or a reference number, nor in seconds since 1970, the path
 * of a URL other than a `wa.me` link, a file name such as `main.67413879.js`,
 * digits between two colons or a run of more than 15 digits. Any `name@word`
 * without a dot after the `@` counts as a UPI ID.
 *
 * The kind `"namedSecret"` is found only when `kinds` names it. It hides the
 * value written after a secret name and keeps the name: `DB_PASSWORD=x`,
 * `password: x`, `"token":"x"`, `X-API-Key: x` or `--password x`. The names are
 * those `redactObject` hides, and `secretNames` adds more. Any number of spaces
 * or tabs may stand between the name, the mark and the value. A name is one
 * word, so `password is x` or `API key: x` is not found. A value in quotes ends
 * at the closing quote or the line end; without quotes it ends at white space,
 * `;`, `&` or `,`, so the rest of a password that holds one of these stays.
 * After `mnemonic` or `seed_phrase`, 12 to 25 words in a row on one line are
 * hidden together, also without quotes. A string prefix, as in `r"x"`, `b'x'`
 * or `@"x"`, is read with its quote. A YAML tag `!!str`, `!!binary` or
 * `!vault`, or an anchor, before a value stays. A YAML value written alone on
 * the line after `password:` is hidden when it is one word or a quoted text,
 * indented more than the name. Of a YAML block value, as in `password: |`, the
 * lines under it that are indented more than the name are hidden. In a list, as
 * in `"passwords": ["a", "b"]` or `pins: [1234, 5678]`, each quoted or plain
 * item is hidden, up to the first object in it; the names of an object, also
 * one written right after a secret name, are read instead, so `secret:
 * {"value":"x"}` stays. A YAML list of `- ` lines under a secret name that
 * starts its line, indented as much as the name or more, has each plain or
 * quoted item hidden; an item written as `name: value` is read by its own
 * names, and lines indented under an item are not items. A word right after `=`
 * that reads as a name, as in `password=secret: refused`, is the value. After
 * `:`, as in `password: mysecret: failed`, it is read as a name, since `token:
 * password: x` looks the same, so what follows it is hidden and the word stays.
 * After `Cookie:` and `Authorization:` the rest of the line is hidden, and
 * after `Bearer`, `Basic`, `Token` or `ApiKey` the credentials only. That holds
 * under `Authorization`, and without quotes under a name that ends in `auth`,
 * `token` or `apikey`, as in `X-Api-Key: ApiKey x`. In a typed declaration such
 * as `password: string = 'x'` (`string`, `str`, `&str`, `String`, `SecretStr`),
 * the type stays and the value after `=` is hidden. After `password?:` a value
 * is found only in such a declaration. An empty value, `true`, `false`, `null`,
 * `undefined`, `nil`, `none`, a variable such as `${VAR}`, `$VAR` or
 * `process.env.VAR`, a mask of `*`, a `#` on its own, as before a comment, text
 * such as `<your password>` and a placeholder stay. Of a variable with a
 * written default, as in `${VAR:-changeme}` or `${VAR:changeme}`, the default
 * is hidden and the rest stays. Source code and prose have such pairs too: in
 * `token = getToken()` or `PASS: LoginTest` what follows the name is hidden. At
 * most 65,536 characters of one value or one list are hidden.
 *
 * Text with nothing to hide comes back as it is. The input text and vault are
 * not changed. An error thrown by your own `find` or `replacement` is not
 * caught.
 *
 * @example
 * redactText("Mail jane@example.com").text // "Mail [EMAIL_1]"
 * redactText("jane@example.com").vault // { "[EMAIL_1]": "jane@example.com" }
 * redactText({ text: "Call 98765 43210", phoneCountries: ["IN"] }).text
 * // "Call [PHONE_NUMBER_1]"
 * redactText({ text: "PAN AAPPV8261K", replacement: "***" }).text // "PAN ***"
 * redactText({ text: "CPF 123.456.789-09", nationalIdCountries: ["BR"] }).text
 * // "CPF [NATIONAL_ID_1]"
 * redactText("IBAN GB82 WEST 1234 5698 7654 32").text // "IBAN [IBAN_1]"
 * redactText({ text: "password=hunter2", kinds: ["namedSecret"] }).text
 * // "password=[NAMED_SECRET_1]"
 * @see {@link restoreText} Puts the values back.
 * @see {@link createValueDetector} Finds values you already know.
 * @see {@link createRedactionStream} Redacts text that arrives in chunks.
 * @see {@link redactSecrets} Removes only keys and tokens.
 * @see {@link redactObject} Redacts every string of an object.
 */
export function redactText(
    input: string | RedactTextArgumentsType,
): RedactTextResultType {
    const options: RedactTextArgumentsType =
        typeof input === "string" ? { text: input } : input;
    const writer = createSpanWriter(options);
    const { text, findings } = writer.write(
        options.text,
        createSpanFinder(options)(options.text),
    );

    return { text, vault: writer.vault, findings };
}
