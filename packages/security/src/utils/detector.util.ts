import {
    isPhoneNumber,
    isCreditCard,
    isEmail,
    isIban,
    isIp,
    isNationalId,
    isTaxId,
} from "@sgx4u/validate";
import type {
    NationalIdCountryType,
    RedactionKindType,
    RedactionRangeType,
} from "../types/redaction.type.js";
import { atStart, countEscapeCharacters } from "./boundary.util.js";
import { hideMachineText } from "./machine-text.util.js";
import { findNamedSecrets, namedSecretShape } from "./named-secret.util.js";
import { findNationalIds, nationalIdShapes } from "./national-id.util.js";
import { findSecrets } from "./secret.util.js";
import { confirmWhole, findShapes } from "./shape.util.js";
import type { ConfirmType } from "./shape.util.js";

// Every expression is linear: a run can only be entered at its start, or the
// match has a fixed longest length.
// The `+`, `-`, `.`, `'` and `_` of a name may be written as escapes.
const emailShape =
    /(?<![\p{L}\p{M}\p{N}_'+.-]|%(?=2[BDE7]|5F))(?=[\p{L}\p{M}\p{N}_'+.-]|%(?:2[BDE7]|5F))[\p{L}\p{M}\p{N}_'+.-]*(?:%(?:2[BDE7]|5F)[\p{L}\p{M}\p{N}_'+.-]*)*(?:@|%40)[\p{L}\p{M}\d.-]+/giu;
// Both leave out the long fraction of a decimal, such as a coordinate or a ratio.
const creditCardShape = /* @__PURE__ */ atStart(
    /(?!(?<=\d\.)\d{5})(?:\d{4}([ -])\d{4}\1\d{4}\1\d{4}(?:\1\d{3}(?!\d))?|\d{4}([ -])\d{6}\2\d{4,5}|\d{13,19})(?![A-Za-z0-9])/g,
);
const aadhaarShape = /* @__PURE__ */ atStart(
    /(?!(?<=\d\.)\d{5})\d{4}([ -]?)\d{4}\1\d{4}(?!\w)/g,
    "\\w+",
);
const panShape = /* @__PURE__ */ atStart(/[A-Z]{5}\d{4}[A-Z](?![A-Za-z0-9])/g);
const upiIdShape =
    /(?<![\w.-])[\w.-]{2,}@[A-Za-z]{2,}(?![A-Za-z0-9]|[.-][A-Za-z0-9]|--[A-Za-z0-9])/g;
// Country code, check digits and up to 30 more, in groups or in one run.
const ibanShape = /* @__PURE__ */ atStart(
    /[A-Za-z]{2}\d{2}(?: ?[A-Za-z0-9]){11,30}(?![A-Za-z0-9])/g,
);
const ssnShape = /* @__PURE__ */ atStart(
    /\d{3}([ -])\d{2}\1\d{4}(?![A-Za-z0-9]|-\d)/g,
    "A-Za-z0-9+-",
);
const macAddressShape = /* @__PURE__ */ atStart(
    /(?<!(?<!\w)[0-9A-Fa-f]{2}[:-])(?:[0-9A-Fa-f]{2}([:-])(?:[0-9A-Fa-f]{2}\1){4}[0-9A-Fa-f]{2}|[0-9A-Fa-f]{4}\.[0-9A-Fa-f]{4}\.[0-9A-Fa-f]{4})(?![A-Za-z0-9]|[:-][0-9A-Fa-f]{2}(?![0-9A-Za-z])|\.(?:[0-9A-Fa-f]{2}){1,2}(?![0-9A-Za-z]))/g,
    "A-Za-z0-9.-",
);
const ipv4Shape = /* @__PURE__ */ atStart(
    /\d{1,3}(?:\.\d{1,3}){3}(?![A-Za-z0-9]|\.\d)/g,
    "A-Za-z0-9.",
);
// A colon before it may end a label, as in `ip:`, but not a group or `::`.
const ipv6Shape = /* @__PURE__ */ atStart(
    /(?<!(?<!\w)[0-9A-Fa-f]{0,4}:)[0-9A-Fa-f:.]{2,45}(?![\w:])/g,
    "\\w.",
);
// An extension may touch a phone number, as in `+1 202 555 0147x22`.
const internationalPhoneShape = /* @__PURE__ */ atStart(
    /\(?\+\d(?:[ ./()-]{0,2}\d){5,16}(?!(?!(?:x|ext\.?)\d{1,7}(?!\w))\w)/gi,
    "\\w+",
);
const anyPhoneShape = /* @__PURE__ */ atStart(
    /[(+]{0,2}\d(?:[ ./()-]{0,2}\d){5,16}(?!(?!(?:x|ext\.?)\d{1,7}(?!\w))\w)/gi,
    "\\w+",
);

/** The expression of each built-in kind other than `secret`, to time them. */
export const builtInShapes: readonly RegExp[] = /* @__PURE__ */ (() => [
    emailShape,
    creditCardShape,
    aadhaarShape,
    panShape,
    upiIdShape,
    ibanShape,
    ssnShape,
    macAddressShape,
    ipv4Shape,
    ipv6Shape,
    internationalPhoneShape,
    anyPhoneShape,
    namedSecretShape,
    ...nationalIdShapes,
])();

// A shorter run of digits without `+` is too often a date or an amount.
const shortestNationalNumber = 8;
// The length of a card number of four groups of four digits, with separators.
const sixteenDigitLength = 19;
// The end of a file name of an image for a dense screen, such as `img@2x.png`.
const scaledImage =
    /@\d(?:\.\d)?x(?:-[\w-]{1,64})?\.(?:png|jpe?g|gif|webp|avif|svg|ico|bmp|tiff?|heic)$/i;
// A letter that is not Latin.
const otherLetter = /[^\P{L}\p{Script=Latin}]/u;

/** What some of the finders need to know besides the text. */
type FinderOptionsType = {
    phoneCountries: readonly string[];
    nationalIdCountries: readonly NationalIdCountryType[];
    /** More secret names, normalized. */
    secretNames: ReadonlySet<string>;
    /** Gets the place of each list of named secrets. */
    lists: RedactionRangeType[];
};

/**
 * The finder of each built-in kind. The order breaks a tie between two
 * values with the same start and end, so a national identity number stands
 * after Aadhaar and Social Security numbers and before card and phone numbers.
 */
export const builtInFinders: Record<
    RedactionKindType,
    (text: string, options: FinderOptionsType) => RedactionRangeType[]
> = {
    secret: findSecrets,
    namedSecret: (text, { secretNames, lists }) =>
        findNamedSecrets(text, secretNames, lists),
    email: (text) => findShapes(text, emailShape, afterEscape(confirmEmail)),
    aadhaar: (text) =>
        findShapes(
            text,
            aadhaarShape,
            confirmWhole((value) =>
                isNationalId({ text: value, country: "IN" }),
            ),
            true,
        ),
    ssn: (text) =>
        findShapes(
            text,
            ssnShape,
            confirmWhole((value) =>
                isNationalId({ text: value, country: "US" }),
            ),
        ),
    nationalId: (text, { nationalIdCountries }) =>
        findNationalIds(text, nationalIdCountries),
    // Digit groups may read as a number that starts before the real one, so
    // the next group is tried too.
    creditCard: (text) => findShapes(text, creditCardShape, confirmCard, true),
    pan: (text) =>
        findShapes(
            text,
            panShape,
            confirmWhole((value) => isTaxId({ text: value, country: "IN" })),
        ),
    upiId: (text) =>
        findShapes(text, upiIdShape, afterEscape(confirmWhole(() => true))),
    iban: (text) => findShapes(text, ibanShape, confirmIban),
    macAddress: (text) =>
        findShapes(
            text,
            macAddressShape,
            confirmWhole(() => true),
        ),
    ipAddress: (text) => [
        ...findShapes(
            text,
            ipv4Shape,
            confirmWhole((value) => isIp({ text: value, version: 4 })),
        ),
        ...findShapes(text, ipv6Shape, confirmIpv6),
    ],
    phoneNumber: (text, { phoneCountries }) =>
        findPhoneNumbers(text, phoneCountries),
};

/**
 * Leaves the letter or digits of an escape, such as `\n` or `%3D`, out of a
 * value that starts inside it.
 */
function afterEscape(
    confirm: (value: string) => RedactionRangeType | undefined,
): ConfirmType {
    return (value, before) => {
        const skipped = countEscapeCharacters(before, value);
        const found = confirm(value.slice(skipped));

        return (
            found && {
                start: found.start + skipped,
                end: found.end + skipped,
            }
        );
    };
}

/**
 * Confirms a card number. Three digits after four groups of four are part of
 * it only when all of them pass as one number. A number without separators
 * counts only when it starts with 2 to 6, as the numbers of the large card
 * networks do; many timestamps and IDs would pass otherwise.
 */
function confirmCard(value: string): RedactionRangeType | undefined {
    if (/^[01789]\d+$/.test(value)) return undefined;
    if (isCreditCard(value)) return { start: 0, end: value.length };
    const shorter = value.slice(0, sixteenDigitLength);
    const isGrouped = /^\d{4}[ -]\d{4}[ -]/.test(value);

    return isGrouped && isCreditCard(shorter)
        ? { start: 0, end: shorter.length }
        : undefined;
}

/**
 * Confirms an email address, without quotes or dots around it. A letter with
 * an accent, or of another alphabet, counts as a letter. A domain whose last
 * label mixes Latin letters with others ends before the first other letter,
 * since text in a language without spaces may stand right after an address.
 * The same holds in front: when the whole run is not an address, the part
 * after the last character outside ASCII before the `@` is tried. The `@` may
 * be written as `%40`, as in a URL.
 */
function confirmEmail(value: string): RedactionRangeType | undefined {
    if (value.includes("%40")) {
        // An escape in the name counts as three letters, so that the places stay.
        const plain = value.replace(/%(?:2[BDE7]|5F)/gi, "xxx");
        const found = confirmEmail(plain.replace("%40", "@"));

        // `%40` is two characters longer than `@`.
        return found && { start: found.start, end: found.end + 2 };
    }

    const at = value.indexOf("@");
    let start = 0;
    while (value[start] === "." || value[start] === "'") start += 1;
    let end = findDomainEnd(value, at);
    const lastLabel = value.slice(value.lastIndexOf(".", end - 1) + 1, end);
    if (/\p{Script=Latin}/u.test(lastLabel) && otherLetter.test(lastLabel)) {
        const other = at + value.slice(at).search(otherLetter);
        end = findDomainEnd(value.slice(0, other), at);
    }
    if (isAddress(value.slice(start, end))) return { start, end };

    // A word may be joined to the address with a hyphen: `a@b.com-thanks`.
    const dot = value.lastIndexOf(".", end - 1);
    const hyphen = value.indexOf("-", dot);
    if (
        hyphen !== -1 &&
        hyphen < end &&
        isAddress(value.slice(start, hyphen))
    ) {
        return { start, end: hyphen };
    }

    for (let index = at - 1; index >= start; index -= 1) {
        if (value.charCodeAt(index) <= 127) continue;
        let rest = index + 1;
        while (value[rest] === "." || value[rest] === "'") rest += 1;

        return isAddress(value.slice(rest, end))
            ? { start: rest, end }
            : undefined;
    }

    return undefined;
}

/** Where the domain after `at` ends, without the dots and hyphens after it. */
function findDomainEnd(value: string, at: number): number {
    // No domain holds two dots in a row, so the address ends before them.
    const dots = value.indexOf("..", at);
    let end = dots === -1 ? value.length : dots;
    while (value[end - 1] === "." || value[end - 1] === "-") end -= 1;

    return end;
}

/**
 * Whether `value` is an email address. `isEmail` knows ASCII only, so one
 * ASCII letter stands for any other, and `aa` for an `xn--` last label.
 */
function isAddress(value: string): boolean {
    const plain = value
        .replace(/\P{ASCII}/gu, "a")
        .replace(/\.xn--[A-Za-z0-9-]+$/i, ".aa");

    return !scaledImage.test(plain) && isEmail(plain);
}

/**
 * Confirms the longest start of `value` that is an IBAN, so that a word after
 * it is not taken in.
 */
function confirmIban(value: string): RedactionRangeType | undefined {
    let end = value.length;
    while (end > 0) {
        if (isIban(value.slice(0, end))) return { start: 0, end };
        end = value.lastIndexOf(" ", end - 1);
    }

    return undefined;
}

/** Confirms an IPv6 address, without the dot or colon that ends a clause. */
function confirmIpv6(value: string): RedactionRangeType | undefined {
    let end = value.length;
    while (value[end - 1] === ".") end -= 1;
    if (value[end - 1] === ":" && value[end - 2] !== ":") end -= 1;
    const address = value.slice(0, end);
    // Short forms such as `[::2]` and `::add` are more often code.
    if (!hasAddressGroups(address)) return undefined;

    return isIp({ text: address, version: 6 }) ? { start: 0, end } : undefined;
}

/**
 * Whether `address` has at least three groups, or two with a digit. An IPv4
 * address at the end stands for two groups.
 */
function hasAddressGroups(address: string): boolean {
    const groups = address
        .split(":")
        .flatMap((group) => (group.includes(".") ? [group, group] : [group]))
        .filter((group) => group !== "");

    return (
        groups.length >= 3 ||
        groups.filter((group) => /\d/.test(group)).length >= 2
    );
}

/**
 * Phone numbers written with `+`, and national numbers of `countries`. A
 * national number is not looked for in dates, versions, amounts and the like.
 */
function findPhoneNumbers(
    text: string,
    countries: readonly string[],
): RedactionRangeType[] {
    // A long row of numbers gives the same match at one start after another, so
    // the last answer is kept.
    let last = "";
    let answer: RedactionRangeType | undefined;
    const confirm: ConfirmType = (value) => {
        if (value !== last) answer = confirmPhoneNumber(value, countries);
        last = value;

        return answer;
    };
    const international = findShapes(text, internationalPhoneShape, confirm);
    if (countries.length === 0) return international;

    return [
        ...international,
        ...findShapes(hideMachineText(text), anyPhoneShape, confirm),
    ];
}

/**
 * Confirms the longest start of `value` that is a phone number, dropping one
 * trailing group of digits at a time.
 */
function confirmPhoneNumber(
    value: string,
    countries: readonly string[],
): RedactionRangeType | undefined {
    let end = value.length;
    while (end > 0) {
        const candidate = value.slice(0, end);
        if (isKnownPhoneNumber(candidate, countries)) {
            // A bracket that is not closed inside the number is not part of it.
            const isOpened =
                candidate.startsWith("(") && !candidate.includes(")");

            return { start: isOpened ? 1 : 0, end };
        }

        end -= 1;
        while (end > 0 && /\d/.test(value[end] as string)) end -= 1;
        while (end > 0 && !/\d/.test(value[end - 1] as string)) end -= 1;
    }

    return undefined;
}

/** Whether `text` is an international number or a number of `countries`. */
function isKnownPhoneNumber(
    text: string,
    countries: readonly string[],
): boolean {
    if (text.startsWith("+") || text.startsWith("(+")) {
        return isPhoneNumber(text);
    }
    if (text.replace(/\D/g, "").length < shortestNationalNumber) return false;

    return countries.some((country) => isPhoneNumber({ text, country }));
}
