import { portAhead } from "../data/secret-patterns.data.js";
import type { RedactTextArgumentsType } from "../redact-text/redact-text.type.js";
import type {
    RedactionFindingType,
    RedactionKindType,
    RedactionRangeType,
    RedactionVaultType,
} from "../types/redaction.type.js";
import { builtInFinders } from "./detector.util.js";
import { hideIdentifiers } from "./machine-text.util.js";
import { separateRanges } from "./range.util.js";
import { normalizeName } from "./sensitive-name.util.js";

/** The options that say what to find and what to write instead. */
type RedactionOptionsType = Omit<RedactTextArgumentsType, "text" | "vault">;

// The kinds that are not looked for in a UUID or a compact date-time.
const numberKinds = new Set([
    "aadhaar",
    "ssn",
    "nationalId",
    "creditCard",
    "iban",
    "phoneNumber",
]);

// What ends a URL: an escaped or encoded white space, a next-line or
// zero-width space, and a punctuation mark outside ASCII.
const urlEnd =
    /\\(?:[fnrtv]|u[\dA-Fa-f]{4}|x[\dA-Fa-f]{2})|%(?:0[9ADad]|20)|[\x85\u200b]|(?![!-~])\p{P}/u;

/** One value found in a text. */
type RedactionSpanType = RedactionRangeType & { kind: string };

/**
 * Creates the function that finds every value of a text, left to right, as
 * ranges that do not overlap. The options are read once for all the texts.
 *
 * A no-break or typographic space counts as a space for the built-in kinds,
 * and a typographic hyphen, en dash or minus sign as a hyphen for numbers.
 * Where each list of named secrets stands is added to `lists`.
 *
 * @example
 * createSpanFinder({})("a@b.co") // [{ kind: "email", start: 0, end: 6 }]
 */
export function createSpanFinder({
    kinds = Object.keys(builtInFinders).filter(
        (kind) => kind !== "namedSecret",
    ) as RedactionKindType[],
    detectors = [],
    phoneCountries = [],
    nationalIdCountries = [],
    secretNames = [],
}: RedactionOptionsType): (
    text: string,
    lists?: RedactionRangeType[],
) => RedactionSpanType[] {
    const finderOptions = {
        phoneCountries,
        nationalIdCountries,
        secretNames: new Set(secretNames.map((name) => normalizeName(name))),
    };
    const isFindingSecrets = kinds.includes("secret");
    const finders: SpanFinderType[] = [
        ...Object.entries(builtInFinders)
            .filter(([kind]) => (kinds as readonly string[]).includes(kind))
            .map(([kind, find]) => ({
                kind,
                find: (text: string, lists: RedactionRangeType[]) =>
                    find(text, { ...finderOptions, lists }),
                isBuiltIn: true,
            })),
        ...detectors.map(({ kind, find }) => ({
            kind,
            find: (text: string) => find(text),
            isBuiltIn: false,
        })),
    ];

    return (text, lists = []) =>
        findSpans(text, finders, isFindingSecrets, lists);
}

/** The finder of one kind, built in or of a caller. */
type SpanFinderType = {
    kind: string;
    find: (text: string, lists: RedactionRangeType[]) => RedactionRangeType[];
    isBuiltIn: boolean;
};

/** Runs the finders over one text and settles what overlaps. */
function findSpans(
    text: string,
    finders: SpanFinderType[],
    isFindingSecrets: boolean,
    lists: RedactionRangeType[],
): RedactionSpanType[] {
    // One space stands for another, so every index stays an index into `text`.
    const spaced = text.replace(/[\u00a0\u2000-\u200a\u202f]/g, " ");
    // Not for an address, whose name would take in a word before a dash.
    const numbers = hideIdentifiers(
        spaced.replace(/[\u2010-\u2013\u2212]/g, "-"),
    );

    const found: RedactionSpanType[] = [];
    // The start of each secret that `@` follows, by where it ends. The secret
    // finder runs first.
    const secretsBeforeAt = new Map<number, number>();
    for (const { kind, find, isBuiltIn } of finders) {
        const builtInText = numberKinds.has(kind) ? numbers : spaced;
        for (const { start, end } of find(
            isBuiltIn ? builtInText : text,
            lists,
        )) {
            // `password@host` in a URL is not an address; the secret kind
            // hides the password.
            const isUserInformation =
                isBuiltIn &&
                isFindingSecrets &&
                (kind === "email" || kind === "upiId") &&
                (isUrlUserInformation(text, start, end) ||
                    isSecretTail(text, start, end, secretsBeforeAt));
            if (isInside(start, end, text.length) && !isUserInformation) {
                found.push({ kind, start, end });
                if (isBuiltIn && kind === "secret" && text[end] === "@") {
                    secretsBeforeAt.set(end, start);
                }
            }
        }
    }

    return separateRanges(found);
}

/**
 * Creates the function that writes spans out of a text, and the vault it
 * fills. It keeps the numbering, so one value gets one placeholder across
 * several texts.
 *
 * @example
 * createSpanWriter({}).vault // {}
 */
export function createSpanWriter({
    replacement,
    vault: previous = {},
}: Pick<RedactTextArgumentsType, "replacement" | "vault">): {
    vault: RedactionVaultType;
    write: (
        text: string,
        spans: RedactionSpanType[],
        from?: number,
        to?: number,
    ) => { text: string; findings: RedactionFindingType[] };
} {
    const vault: RedactionVaultType = { ...previous };
    const placeholdersByValue = new Map<string, string>();
    const lastNumbers = new Map<string, number>();
    for (const [placeholder, value] of Object.entries(vault)) {
        const suffix = /_(\d{1,15})\]$/.exec(placeholder);
        if (suffix === null) continue;
        const label = placeholder.slice(1, suffix.index);
        placeholdersByValue.set(`${label}\n${value}`, placeholder);
        const number = Number(suffix[1]);
        lastNumbers.set(
            label,
            Math.max(number, lastNumbers.get(label) ?? number),
        );
    }

    /** The placeholder of a value, made and stored on its first use. */
    function readPlaceholder(
        kind: string,
        value: string,
        taken: Set<string>,
    ): string {
        // A word starts at a capital after a small letter or a digit, and at
        // the last capital of an acronym: `APIKey` is `API_KEY`.
        const label = kind
            .replace(/[[\]]/g, "")
            .replace(/([a-z\d])(?=[A-Z])|([A-Z])(?=[A-Z][a-z])/g, "$1$2_")
            .toUpperCase();
        const key = `${label}\n${value}`;
        const known = placeholdersByValue.get(key);
        if (known !== undefined) return known;

        let number = lastNumbers.get(label) ?? 0;
        let placeholder: string;
        do {
            number += 1;
            placeholder = `[${label}_${number}]`;
        } while (taken.has(placeholder) || Object.hasOwn(vault, placeholder));

        lastNumbers.set(label, number);
        placeholdersByValue.set(key, placeholder);
        vault[placeholder] = value;

        return placeholder;
    }

    return {
        vault,
        write: (text, spans, from = 0, to = text.length) => {
            // A placeholder the text already holds is never given to a value.
            const taken = new Set<string>(text.match(/\[[^[\]]{1,100}\]/g));
            const findings: RedactionFindingType[] = [];
            let written = "";
            let cursor = from;
            for (const { kind, start, end } of spans) {
                const value = text.slice(start, end);
                let substitute: string;
                if (replacement === undefined) {
                    substitute = readPlaceholder(kind, value, taken);
                } else if (typeof replacement === "string") {
                    substitute = replacement;
                } else {
                    substitute = replacement(kind, value);
                }

                written += text.slice(cursor, start) + substitute;
                cursor = end;
                findings.push({ kind, start, end, replacement: substitute });
            }

            return { text: written + text.slice(cursor, to), findings };
        },
    };
}

/**
 * Whether a `name@host` match is the end of the user information of a URL,
 * as in `scheme://user:password@host`.
 */
function isUrlUserInformation(
    text: string,
    start: number,
    end: number,
): boolean {
    // Read up to the `@`: the name of the match may hold a mark, or letters
    // of running text, that no user name holds.
    const at = start + text.slice(start, end).search(/@|%40/);
    // Room for a user name and a long password, such as a signed token.
    const before = text.slice(Math.max(0, at - 4096), at);
    // A user name is ASCII and holds no list or query separator, so an address
    // after a URL is not taken for part of it. A password may hold one.
    const userInformation = /:\/\/[\w.~%!$*+@^`\\-]*(?::[^\s/?#"'<>]*)?$/.exec(
        before,
    );
    if (userInformation === null || urlEnd.test(userInformation[0])) {
        return false;
    }

    // What the secret finder reads as a port is no password here either.
    const [, password] = /:\/\/[^:]*:(.*)$/s.exec(userInformation[0]) ?? [];
    // No URL ends its user information at an encoded `@` after a `:`.
    if (
        password !== undefined &&
        (text[at] === "%" || portAhead.test(password + text.slice(at, at + 80)))
    ) {
        return false;
    }

    // A later `@` means the match is the user name, which may be an address.
    return !/^[^\s/?#"'<>]{0,512}@/.test(text.slice(end, end + 513));
}

/**
 * Whether a `name@host` match starts inside a secret that ends at its `@`, as
 * the end of the password `pa#ss` does in `//user:pa#ss@host`.
 */
function isSecretTail(
    text: string,
    start: number,
    end: number,
    secretsBeforeAt: ReadonlyMap<number, number>,
): boolean {
    const at = text.slice(start, end).indexOf("@");
    const secretStart = secretsBeforeAt.get(start + at);

    return at !== -1 && secretStart !== undefined && secretStart < start;
}

/** Whether a caller's range names at least one character of the text. */
function isInside(start: number, end: number, length: number): boolean {
    return (
        Number.isInteger(start) &&
        Number.isInteger(end) &&
        start >= 0 &&
        start < end &&
        end <= length
    );
}
