import type {
    ParsedEmailAddressType,
    ParsedEmailAddressesType,
} from "./parse-email-addresses.type.js";
import { isEmail } from "../is-email/is-email.js";

/** Words before a `:` that are a header or link prefix and not a group. */
const prefixes = new Set([
    "from",
    "to",
    "cc",
    "bcc",
    "reply-to",
    "sender",
    "mailto",
]);

/** `<a@x.com<mailto:a@x.com>>`, which some mail programs put on the clipboard. */
const linkedAngle = /<([^<>]+)<mailto:\1>>/iy;

/** The entry that is being read. */
type EntryType = {
    start: number;
    /** The text outside angle brackets and comments, with quotes removed. */
    words: string;
    /** `words` with a space in place of each quoted part. */
    unquoted: string;
    comment: string;
    /** Whether `words` holds something other than space. */
    hasWords: boolean;
    /** Whether a `:` was already read, so later ones are plain text. */
    hasColon: boolean;
    angle: string | undefined;
    hasQuote: boolean;
    /** Whether an `@` stands outside quotes, brackets and comments. */
    hasAt: boolean;
    /** Whether something other than space follows the angle brackets. */
    hasRest: boolean;
};

/**
 * Reads the names and addresses of a recipient list or a mail header.
 *
 * Use it for an "invite people" box that takes a paste from a mail program,
 * or for the `From`, `To` and `Cc` values of a received message. Addresses
 * are split at `,`, `;` and line breaks. A quoted name can hold a `,` or `;`,
 * and a line break when the next line is indented.
 * A header group such as `Team: a@x.com, b@x.com;` puts its name in `group`.
 * Without its `;`, a group ends at a line that starts with another `Label:`.
 * A leading `To:`, `Cc:` or `mailto:` is skipped. A name with a `:` needs
 * quotes, as an unquoted one can end the name of a group:
 * `Jane :) <j@x.com>` is read as the name `)` in the group `Jane`.
 * `<jane@x.com<mailto:jane@x.com>>`, as some mail programs paste it, is read
 * as `<jane@x.com>` when both parts are the same, ignoring letter case.
 *
 * A line break does not split when the line above holds only a name, with no
 * `@` and no `<address>`, and the next line is indented, as in a folded mail
 * header. So `Jane Doe` with `jane@x.com` indented below it is one refused
 * entry. A line that starts with `<` also joins the name above it.
 *
 * A name is the text before `<address>`, or the comment in
 * `address (Name)`. A name that only repeats the address is left out. In a
 * quoted name or a comment, `\` escapes the next character and is removed. A
 * quote that does not close right before `<`, `,`, `;`, `:`, `(`, a line break
 * or the end is plain text, so a missing quote cannot hide the entries after
 * it. A `(` without its `)` is plain text too, and a comment goes on to
 * another line only when that line is indented.
 *
 * An unquoted `Doe, Jane <jane@x.com>`, as some mail programs write it, is
 * one entry. So a bare entry before a comma and an unquoted
 * `Name <address>` is read as a surname: `alice, Bob <bob@x.com>` is one
 * address named `alice, Bob`. A line break ends the surname, unless the next
 * line is indented. Encoded words such as `=?utf-8?q?...?=` are not decoded.
 *
 * Every other entry without an address that `isEmail` accepts is listed in
 * `invalid`, so the person can be told about it. So is a second address
 * before `<address>` with no comma between them. Blank entries are skipped.
 *
 * @returns The accepted addresses and the refused entries. Repeated addresses are all kept.
 * @example
 * parseEmailAddresses('"Doe, Jane" <jane@x.com>, bob@y.org; nope')
 * // { addresses: [{ name: "Doe, Jane", address: "jane@x.com" }, { address: "bob@y.org" }], invalid: ["nope"] }
 * @see {@link formatEmailAddress} Writes one name and address for a header.
 * @see {@link formatEmailReply} Picks the recipients of a reply.
 */
export function parseEmailAddresses(text: string): ParsedEmailAddressesType {
    const result: ParsedEmailAddressesType = { addresses: [], invalid: [] };
    let entry = startEntry(0);
    // A part such as `Doe` that may be the first half of `Doe, Jane <…>`.
    let surname: EntryType | undefined;
    let surnameText = "";
    let group: string | undefined;
    let isQuoteOpen = false;
    const comments = findComments(text);
    // Quotes before this index are inside a pair that was refused.
    let plainQuotesUntil = 0;

    /** Lists a held surname as refused, as no name followed it. */
    function flushSurname(): void {
        if (surname !== undefined) result.invalid.push(surnameText);
        surname = undefined;
    }

    /** Takes the entry that ends before `end`, then starts the next one. */
    function finishEntry(end: number, separator: string): void {
        let typed = text.slice(entry.start, end).trim();
        const isEmpty = entry.angle === undefined && !entry.words.trim();
        if (!isEmpty) {
            const isRestOfName =
                entry.angle !== undefined &&
                !entry.hasQuote &&
                entry.words.trim() !== "";
            if (surname !== undefined && isRestOfName) {
                typed = text.slice(surname.start, end).trim();
                entry.words = `${surname.words.trim()}, ${entry.words.trim()}`;
                surname = undefined;
            }

            flushSurname();
            const isSurname =
                separator === "," &&
                entry.angle === undefined &&
                !entry.hasAt &&
                !entry.hasQuote;
            if (isSurname) {
                surname = entry;
                surnameText = typed;
            } else {
                const found = readEntry(entry, group);
                if (found === undefined) result.invalid.push(typed);
                else result.addresses.push(found);
            }
        } else if (typed !== "") {
            flushSurname();
            result.invalid.push(typed);
        } else if (separator !== "\n") {
            flushSurname();
        }

        entry = startEntry(end + 1);
    }

    for (let index = 0; index < text.length; index += 1) {
        const character = text[index]!;

        if (character === '"' && !isQuoteOpen && index >= plainQuotesUntil) {
            const end = findQuoteEnd(text, index);
            // Without a closing quote, this and every later one is plain text.
            isQuoteOpen = end === -1;
            if (end !== -1 && !isClosingQuote(text, index, end)) {
                plainQuotesUntil = end;
            } else if (end !== -1) {
                const quoted = text.slice(index + 1, end);
                addWords(entry, removeEscapes(quoted), " ");
                entry.hasQuote = true;
                index = end;
                continue;
            }
        } else if (character === "(") {
            const end = comments.get(index);
            if (end !== undefined) {
                entry.comment = text.slice(index + 1, end);
                addWords(entry, " ");
                index = end;
                continue;
            }
        } else if (character === "<") {
            linkedAngle.lastIndex = index;
            const linked = linkedAngle.exec(text);
            const end = linked
                ? linkedAngle.lastIndex - 1
                : findAngleEnd(text, index);
            if (end !== -1) {
                entry.hasRest ||= entry.angle !== undefined;
                entry.angle = linked?.[1] ?? text.slice(index + 1, end);
                index = end;
                continue;
            }
        } else if (character === "," || character === ";") {
            finishEntry(index, character);
            if (character === ";") group = undefined;
            continue;
        } else if (character === "\n" || character === "\r") {
            // The `\n` of a `\r\n` decides for the pair.
            if (character === "\r" && text[index + 1] === "\n") continue;
            if (isFolded(text, index, entry)) addWords(entry, " ");
            else {
                finishEntry(index, "\n");
                // Only an indented line continues `Doe,` of the line above.
                if (!isSpace(text[index + 1])) flushSurname();
            }

            continue;
        } else if (
            character === ":" &&
            !entry.hasColon &&
            !entry.hasAt &&
            entry.angle === undefined
        ) {
            // Only the first `:` can end a label, which keeps the scan linear.
            entry.hasColon = true;
            const label = entry.words.trim();
            const isPrefix = prefixes.has(label.toLowerCase());
            // Brackets show a link such as `[mailto:…]`, not a group name.
            // A label that starts a line ends a group that has no `;`.
            const isLineStart = "\r\n".includes(text[entry.start - 1]!);
            const isFree = group === undefined || isLineStart;
            const isGroup = isFree && label !== "" && !label.includes("[");
            if (isPrefix || isGroup) {
                if (!isPrefix) {
                    flushSurname();
                    group = label;
                } else if (isLineStart && label.toLowerCase() !== "mailto") {
                    group = undefined;
                }

                entry = startEntry(index + 1);
                continue;
            }
        }

        addWords(entry, character);
        entry.hasAt ||= character === "@";
    }

    finishEntry(text.length, "");
    flushSurname();

    return result;
}

/** An entry with nothing read, which starts at `start`. */
function startEntry(start: number): EntryType {
    return {
        start,
        words: "",
        unquoted: "",
        comment: "",
        hasWords: false,
        hasColon: false,
        angle: undefined,
        hasQuote: false,
        hasAt: false,
        hasRest: false,
    };
}

/**
 * The index of the closing `)` for the index of each `(` that opens a comment.
 * A comment goes on to another line only when that line is indented.
 */
function findComments(text: string): Map<number, number> {
    const comments = new Map<number, number>();
    const open: number[] = [];

    for (let index = 0; index < text.length; index += 1) {
        const character = text[index]!;

        if (character === "\\" && "()\\".includes(text[index + 1] ?? " ")) {
            index += 1;
        } else if (character === "(") {
            open.push(index);
        } else if (character === ")") {
            const start = open.pop();
            if (start !== undefined) comments.set(start, index);
        } else if (character === "\n" || character === "\r") {
            const isPair = character === "\r" && text[index + 1] === "\n";
            if (!isPair && !isSpace(text[index + 1])) open.length = 0;
        }
    }

    return comments;
}

/** The address and name of an entry, or `undefined` when it holds no accepted address. */
function readEntry(
    entry: EntryType,
    group: string | undefined,
): ParsedEmailAddressType | undefined {
    const isBare = entry.angle === undefined;
    const address = (isBare ? entry.words : entry.angle!)
        .trim()
        .replace(/^mailto:/i, "");
    if (entry.hasRest || !isEmail(address)) return undefined;
    if (!isBare && entry.hasAt && holdsOtherAddress(entry.unquoted, address)) {
        return undefined;
    }

    const name = cleanName(isBare ? removeEscapes(entry.comment) : entry.words);
    const found: ParsedEmailAddressType =
        name === "" || name.toLowerCase() === address.toLowerCase()
            ? { address }
            : { name, address };

    return group === undefined ? found : { ...found, group };
}

/** The index of the quote that closes the one at `start`, or -1. */
function findQuoteEnd(text: string, start: number): number {
    for (let index = start + 1; index < text.length; index += 1) {
        if (text[index] === "\\") index += 1;
        else if (text[index] === '"') return index;
    }

    return -1;
}

/**
 * Whether the quote at `end` can close the one at `start`: only an indented
 * line break is inside the pair, and what follows can end a name.
 */
function isClosingQuote(text: string, start: number, end: number): boolean {
    const quoted = text.slice(start, end);
    if (/\n(?![^\S\r\n])|\r(?!\n|[^\S\r\n])/.test(quoted)) return false;

    const next = skipSpaces(text, end + 1);

    return next >= text.length || "<,;:(\r\n".includes(text[next]!);
}

/** The text of a quoted part or a comment without the `\` of each escape. */
function removeEscapes(text: string): string {
    return text.replace(/\\(.)/gs, "$1");
}

/** Whether an unquoted word of the name is an address too, as when a comma is missing. */
function holdsOtherAddress(words: string, address: string): boolean {
    return words.split(/\s+/).some((word) => {
        const other = word.replace(/^'|'$/g, "");

        return other.toLowerCase() !== address.toLowerCase() && isEmail(other);
    });
}

/** Adds text outside angle brackets to the entry. */
function addWords(entry: EntryType, words: string, unquoted = words): void {
    const hasText = words.trim() !== "";
    entry.words += words;
    entry.unquoted += unquoted;
    entry.hasWords ||= hasText;
    entry.hasRest ||= entry.angle !== undefined && hasText;
}

/** The index of the first character from `start` that is not a space in a line. */
function skipSpaces(text: string, start: number): number {
    let index = start;
    while (isSpace(text[index])) index += 1;

    return index;
}

/** The index of the `>` that closes the `<` at `start`, or -1 when another `<` comes first. */
function findAngleEnd(text: string, start: number): number {
    for (let index = start + 1; index < text.length; index += 1) {
        if (text[index] === ">") return index;
        if (text[index] === "<") return -1;
    }

    return -1;
}

/** Whether the line break at `index` is inside one entry and does not end it. */
function isFolded(text: string, index: number, entry: EntryType): boolean {
    const next = skipSpaces(text, index + 1);
    if (text[next] === "<") return entry.angle === undefined && !entry.hasAt;

    return (
        next > index + 1 &&
        entry.hasWords &&
        !entry.hasAt &&
        entry.angle === undefined
    );
}

/** Whether a character is white space other than a line break, such as a no-break space. */
function isSpace(character: string | undefined): boolean {
    return character !== undefined && /[^\S\r\n]/.test(character);
}

/**
 * A display name with single spaces and without the single quotes around it.
 * The quotes of `'a' or 'b'` are around its words, so they stay.
 */
function cleanName(words: string): string {
    const name = words.replace(/\s+/g, " ").trim();
    const isWrapped = /^'(?!.*(?:' | ')).*'$/.test(name);

    return isWrapped ? name.slice(1, -1).trim() : name;
}
