const escapeCharacter = "\u001B";
const bellCharacter = "\u0007";
const stringTerminator = "\u001B\\";

/** One slice of a string that is either plain text or one escape sequence. */
export type AnsiPartType = {
    text: string;
    /** `true` when `text` is an escape sequence. */
    isEscape: boolean;
};

/**
 * Splits `text` into plain text and ANSI escape sequences, in order.
 *
 * Adjacent plain text stays one part, and an ESC that starts no sequence
 * stays in it.
 *
 * @example
 * splitAnsiParts("a\u001B[0mb") // [{ text: "a", isEscape: false }, ...]
 */
export function splitAnsiParts(text: string): AnsiPartType[] {
    const parts: AnsiPartType[] = [];
    const lastBellIndex = text.lastIndexOf(bellCharacter);
    const lastTerminatorIndex = text.lastIndexOf(stringTerminator);
    let textStart = 0;
    let escapeIndex = text.indexOf(escapeCharacter);
    while (escapeIndex !== -1) {
        const end = readAnsiEscape({
            text,
            index: escapeIndex,
            lastBellIndex,
            lastTerminatorIndex,
        });
        if (end !== undefined) {
            if (escapeIndex > textStart) {
                parts.push({
                    text: text.slice(textStart, escapeIndex),
                    isEscape: false,
                });
            }

            parts.push({
                text: text.slice(escapeIndex, end),
                isEscape: true,
            });
            textStart = end;
        }

        escapeIndex = text.indexOf(escapeCharacter, end ?? escapeIndex + 1);
    }

    if (textStart < text.length) {
        parts.push({ text: text.slice(textStart), isEscape: false });
    }

    return parts;
}

/**
 * Reads one ANSI escape that starts at `index`.
 *
 * Follows ECMA-48 and ECMA-35: `ESC [` starts a CSI sequence, `ESC ]` an
 * OSC, `ESC P`, `ESC X`, `ESC ^` and `ESC _` another command string, and
 * anything else is intermediate bytes and one final byte, such as `ESC ( B`.
 * The result is the index after the sequence, or `undefined` when this ESC
 * is not a sequence.
 */
function readAnsiEscape({
    text,
    index,
    lastBellIndex,
    lastTerminatorIndex,
}: {
    text: string;
    index: number;
    lastBellIndex: number;
    lastTerminatorIndex: number;
}): number | undefined {
    const next = text[index + 1];
    if (next === undefined) return undefined;
    if (next === "[") return readControlSequence({ text, index: index + 2 });
    if (next === "]") {
        if (index > Math.max(lastBellIndex, lastTerminatorIndex)) {
            return undefined;
        }

        return readOperatingSystemCommand({ text, index: index + 2 });
    }

    if (next === "P" || next === "X" || next === "^" || next === "_") {
        if (index > lastTerminatorIndex) return undefined;

        const terminator = text.indexOf(stringTerminator, index + 2);
        return terminator + stringTerminator.length;
    }

    return readShortSequence({ text, index: index + 1 });
}

/** The index after the final CSI byte, or `undefined` when the sequence is unfinished. */
function readControlSequence({
    text,
    index,
}: {
    text: string;
    index: number;
}): number | undefined {
    let cursor = index;
    while (cursor < text.length) {
        const code = text.charCodeAt(cursor);
        if (code >= 0x40 && code <= 0x7e) return cursor + 1;

        const isParameter = code >= 0x30 && code <= 0x3f;
        const isIntermediate = code >= 0x20 && code <= 0x2f;
        if (!isParameter && !isIntermediate) return undefined;

        cursor += 1;
    }

    return undefined;
}

/**
 * The index after BEL or the string terminator of an OSC.
 *
 * The caller already checked that a terminator exists later in the text.
 */
function readOperatingSystemCommand({
    text,
    index,
}: {
    text: string;
    index: number;
}): number {
    let cursor = index;
    while (
        cursor < text.length &&
        text[cursor] !== bellCharacter &&
        !text.startsWith(stringTerminator, cursor)
    ) {
        cursor += 1;
    }

    return cursor + (text[cursor] === bellCharacter ? 1 : 2);
}

/**
 * The index after a short ESC sequence, or `undefined` when there is none.
 */
function readShortSequence({
    text,
    index,
}: {
    text: string;
    index: number;
}): number | undefined {
    let cursor = index;
    while (cursor < text.length) {
        const code = text.charCodeAt(cursor);
        if (code < 0x20 || code > 0x2f) break;
        cursor += 1;
    }

    if (cursor >= text.length) return undefined;

    const finalCode = text.charCodeAt(cursor);

    return finalCode >= 0x30 && finalCode <= 0x7e ? cursor + 1 : undefined;
}
