import { safeDecode } from "./decode.util.js";

// A name that ends in one of these holds a secret, whatever comes before it.
const secretEnding =
    /(?:token|refreshtokens|accesstokens|authtokens|apitokens|secret|secrets|secretstring|secretbinary|secretvalue|password|passwords|passwd|passphrase|seedphrase|mnemonic|passwordsalt|apikey|apikeys|signature|secretkey|secretkeybase|accesskey|privatekey|privatekeys|encryptionkey|signingkey|subscriptionkey|authkey|accountkey|masterkey|hmackey|jwtkey|clientkey|clientkeydata|sessionkey|appkey|servicerolekey|functionskey|connectionstring|credential|credentials|cookie|cookies|authorization|authorizationcode|devicecode|codeverifier|clientassertion|samlassertion|samlresponse|recoverycode|recoverycodes|backupcode|backupcodes|securitystamp)$/;
// Whole names. Those of `credentialNames` may also start with a word such as
// `new` or `confirm`.
const secretNames = new Set([
    "auth",
    "redisauth",
    "aspxauth",
    "jwt",
    "totp",
    "session",
    "sessionid",
    "jsessionid",
    "aspnetsessionid",
    "accesskeyid",
    "awsaccesskeyid",
    "xamzcredential",
    "xgoogcredential",
]);
const credentialNames = new Set([
    "pass",
    "pwd",
    "pw",
    "psw",
    "pswd",
    "passcode",
    "userpass",
    "userpwd",
    "dbpass",
    "pin",
    "userpin",
    "cardpin",
    "cvv",
    "cvc",
    "otp",
    "otpcode",
]);
// The same as a last word of a name, as in `SMTP_PASS` or `card_cvc`.
const credentialWord = /^(?:pass|pwd|pw|psw|pswd|passcode|cvv|cvc|otp)$/i;
// What may follow a name and leave it the name of the same secret, one at a
// time. A digit is one too, as in `password2`.
const nameSuffix =
    /(?:\d|confirmation|confirm|verify|repeat|retype|again|new|old|current|hashed|hash|digest|base64|b64)$/;
// The longest of `nameSuffix`.
const longestSuffix = 12;
const namePrefix = /(?:new|old|current|repeat|retype|verify|confirm)/y;
const suffixWord =
    /^(?:\d+|confirmation|confirm|verify|repeat|retype|again|new|old|current|hashed|hash|digest|base64|b64)$/i;

/**
 * Whether a key or parameter name says that its value is a secret. A number or
 * a word such as `confirmation`, `hash` or `base64` after the name does not
 * count, nor `new`, `old` or `current` before a short one such as `pin`. Case,
 * `-`, `_`, `.` and spaces do not count, and `user[password]`, `password[0]` and
 * `password[first]` are read as `password`.
 *
 * @example
 * isSensitiveName("new_password2") // true
 * isSensitiveName("tokenCount") // false
 */
export function isSensitiveName(
    name: string,
    moreNames: ReadonlySet<string> = new Set(),
): boolean {
    const plain = normalizeName(name);
    const base = trimSuffixes(plain);

    return (
        credentialWord.test(readLastWord(name)) ||
        secretEnding.test(base) ||
        secretNames.has(base) ||
        credentialNames.has(trimPrefixes(base)) ||
        moreNames.has(plain)
    );
}

/**
 * The form in which names are compared.
 *
 * @example
 * normalizeName("user[Client_Secret]") // "clientsecret"
 */
export function normalizeName(name: string): string {
    return readOwnName(name)
        .toLowerCase()
        .replace(/[-_.\s+]/g, "");
}

/** The name without the brackets and the object names around it. */
function readOwnName(name: string): string {
    const parts = safeDecode(name).split(/[[\]]/);
    const named = parts.reverse().filter((part) => part !== "");

    // A number in brackets is a place in a list, not the name, and `first` and
    // `second` are the two fields of a repeated password.
    return (
        named.find((part) => !/^(?:\d+|first|second)$/.test(part)) ??
        named[0] ??
        ""
    );
}

/** A normalized name without what `nameSuffix` finds at its end. */
function trimSuffixes(plain: string): string {
    let end = plain.length;
    let match = nameSuffix.exec(plain.slice(-longestSuffix));
    // Only the end is read each time, which keeps a long name linear.
    while (match !== null) {
        end -= match[0].length;
        match = nameSuffix.exec(
            plain.slice(Math.max(0, end - longestSuffix), end),
        );
    }

    return plain.slice(0, end);
}

/**
 * The last word of a name, split at `-`, `_`, `.`, spaces and capitals,
 * leaving out numbers and words of `nameSuffix`.
 */
function readLastWord(name: string): string {
    const words = readOwnName(name).split(
        /[-_.\s+]+|(?<=[a-z\d])(?=[A-Z])|(?<=[A-Z])(?=[A-Z][a-z])/,
    );
    const word =
        words.reverse().find((part) => part !== "" && !suffixWord.test(part)) ??
        "";
    let end = word.length;
    while (/\d/.test(word.charAt(end - 1))) end -= 1;

    return word.slice(0, end);
}

/** A normalized name without the words of `namePrefix` at its start. */
function trimPrefixes(plain: string): string {
    let start = 0;
    namePrefix.lastIndex = 0;
    while (namePrefix.test(plain)) start = namePrefix.lastIndex;

    return plain.slice(start);
}
