import type { RedactionRangeType } from "../types/redaction.type.js";
import { createSpanFinder, createSpanWriter } from "../utils/redaction.util.js";
import { toAsciiLowerCase } from "../utils/ascii-case.util.js";
import type {
    CreateRedactionStreamArgumentsType,
    RedactionStreamType,
} from "./create-redaction-stream.type.js";

// Characters kept back so that a value cut by a chunk edge is still whole.
const holdBack = 256;
// The most kept back for a long token or a private key block.
const longestHeld = 8192;
// How much of a longer token is let go at once, so it is not read every chunk.
const releaseStep = 1024;
// The least new text that is worth another search of the held text.
const searchStep = 16;
// Of a longer held text, a quarter as much again must arrive first, so that
// small chunks do not make it be searched over and over.
const longHeld = 1024;
// The END line of a private key, and room for one cut by a chunk edge. The
// label ends at the first `-----`, so it does not run into the next marker.
const keyFooter =
    /-----end(?:(?!-----)[ a-z0-9_-]){0,100}private key(?: block)?-----/i;
const endLineRoom = 128;
const keyFooters = /* @__PURE__ */ new RegExp(keyFooter, "gi");
// The BEGIN line of a private key, or one cut by a chunk edge.
const keyHeader = /-----begin(?:(?!-----)[ a-z0-9_-]){0,100}(?:private key|$)/;
// Written characters that the next scan still reads, at least. They are read
// from the start of a line, since a secret name, its column in YAML or the start
// of a URL may stand well before the value.
const contextLength = 320;
// The most written characters that are read again.
const longestContext = 8192;

/**
 * Creates a `TransformStream` that redacts text as it flows, also a value
 * split across chunks.
 *
 * The options are those of `redactText`, and the whole output is what
 * `redactText` gives for the whole text, within the limits below. The last
 * 256 characters are held back until more text arrives or the stream ends, so
 * shorter text comes out at the end. A run of spaces and tabs counts as one of
 * them, up to 8,192 held. Held text is searched again after 16 more
 * characters, after a quarter as many again when over 1,024 are held, or
 * after more when a long line is read again. A longer token without white
 * space, such as minified JSON, or a private key block, is held too. With the
 * kind `"namedSecret"`, a value is also found when it arrives after its name,
 * and is held until it ends, up to 65,536 characters; a list is held from its
 * `[` until it ends, up to the same length, as is a YAML block value.
 *
 * The output can differ from that of `redactText` here:
 *
 * - Written text is read again from two lines back, at least 320 and at most
 *   8,192 characters. A name further than that before its value, as on a
 *   very long line or before thousands of spaces, may be missed, and a list
 *   or block over 65,536 characters may come out differently.
 * - Of a token over 8,192 characters at least the last 8,192 stay held, so a
 *   key, token or URL password up to that length is still found whole; a
 *   longer one may be written unredacted.
 * - A key block over 8,192 characters with no END line yet is replaced at
 *   once, and what follows is left out up to that line, or to the end of the
 *   stream. A BEGIN line with no Base64 or key field after it is written, also
 *   when an END line comes over 8,192 characters later.
 * - A caller's detector sees one window of the text at a time, and a new
 *   placeholder is kept clear of bracketed text in that window only.
 *
 * The returned `vault` fills as text passes and can be given to
 * `createRestorationStream`. An error thrown by your own `find` or
 * `replacement` errors the stream.
 *
 * @example
 * const { stream, vault } = createRedactionStream();
 * // "Mail jane@exa" then "mple.com" written to `stream` reads "Mail [EMAIL_1]"
 * @see {@link redactText} Redacts a whole text.
 * @see {@link createValueDetector} Finds values you already know.
 * @see {@link createRestorationStream} Puts the values back in a stream.
 */
export function createRedactionStream(
    input: CreateRedactionStreamArgumentsType = {},
): RedactionStreamType {
    const findSpans = createSpanFinder(input);
    const writer = createSpanWriter(input);
    let context = "";
    let pending = "";
    // The length of pending text at which it is searched again.
    let searchAt = 0;
    // Whether a private key too long to be held is being left out.
    let isInKey = false;

    /** Writes the part of the pending text that more text cannot change. */
    function release(isLast: boolean): string {
        if (isInKey) skipKey();
        if (isInKey) return "";
        const buffer = context + pending;
        const offset = context.length;
        let cut = isLast ? buffer.length : findCut(buffer, offset);
        // Half of a surrogate pair waits for the other half.
        if (!isLast && /[\uD800-\uDBFF]/.test(buffer.charAt(cut - 1))) {
            cut -= 1;
        }
        if (cut <= offset) return "";

        // A value that began in written text is hidden from here on.
        const lists: RedactionRangeType[] = [];
        const found = findSpans(buffer, lists);
        // A key with no END line yet runs to the end of the text. One too long
        // to be held is written as found, and the rest of it is left out.
        const openKey = found.find(
            (span) =>
                span.kind === "secret" &&
                span.end === buffer.length &&
                buffer.length - span.start > longestHeld &&
                isOpenKey(buffer.slice(span.start)),
        );
        if (openKey !== undefined && !isLast) {
            isInKey = true;
            cut = buffer.length;
        }

        const spans = found
            .filter((span) => span.end > offset)
            .map((span) => ({ ...span, start: Math.max(span.start, offset) }));
        // A list is held until it ends: its later items need its name.
        const openList = isLast
            ? undefined
            : lists.find((list) => list.start < cut && list.end >= cut);
        if (openList !== undefined) cut = Math.max(offset, openList.start);
        cut =
            spans.find((span) => span.start < cut && span.end > cut)?.start ??
            cut;
        const written = writer.write(
            buffer,
            spans.filter((span) => span.end <= cut),
            offset,
            cut,
        ).text;
        context = buffer.slice(findContextStart(buffer, cut), cut);
        pending = buffer.slice(cut);
        if (openKey !== undefined && isInKey) {
            context = "";
            // An END line may have started to arrive.
            pending = buffer.slice(-endLineRoom);
        }

        return written;
    }

    /** Drops the pending text up to the END line of the key left out. */
    function skipKey(): void {
        const footer = keyFooter.exec(pending);
        isInKey = footer === null;
        pending =
            footer === null
                ? pending.slice(-endLineRoom)
                : pending.slice(footer.index + footer[0].length);
    }

    const stream = new TransformStream<string, string>({
        transform: (chunk, controller) => {
            pending += chunk;
            if (!isInKey && pending.length < searchAt) return;
            const output = release(false);
            const held = pending.length;
            // A long line that is read again makes each search dearer.
            const step = held > longHeld ? held >> 2 : searchStep;
            searchAt = held + Math.max(step, context.length >> 5);
            if (output !== "") controller.enqueue(output);
        },
        flush: (controller) => {
            const output = release(true);
            if (output !== "") controller.enqueue(output);
        },
    });

    return { stream, vault: writer.vault };
}

/**
 * Where the text may be cut: before the held tail, token or key block.
 * `offset` is where the text not yet written begins.
 */
function findCut(buffer: string, offset: number): number {
    const earliest = Math.max(0, buffer.length - longestHeld);
    let cut = findTailStart(buffer, earliest);
    if (cut <= 0) return 0;

    let tokenStart = cut;
    while (tokenStart > earliest && !/\s/.test(buffer[tokenStart - 1]!)) {
        tokenStart -= 1;
    }

    if (tokenStart === 0 || /\s/.test(buffer[tokenStart - 1]!)) {
        cut = tokenStart;
    } else {
        // The token is over the limit. A value that is only known when whole,
        // such as a JWT, may still be unfinished anywhere within the limit.
        cut = earliest - offset < releaseStep ? 0 : earliest;
    }

    // A key block is found in any case, so it is held in any case.
    const tail = toAsciiLowerCase(buffer.slice(earliest));
    // The first header after the last END line: the END line still to come may
    // close it, also when other headers stand between them.
    let from = 0;
    for (const footer of tail.matchAll(keyFooters)) {
        from = footer.index + footer[0].length;
    }

    const keyStart = tail.slice(from).search(keyHeader);

    return keyStart === -1 ? cut : Math.min(cut, earliest + from + keyStart);
}

/** Whether a private key block has no END line. */
function isOpenKey(value: string): boolean {
    return /^-----begin/i.test(value) && !keyFooter.test(value);
}

/**
 * Where the text read again starts once all before `cut` is written: two lines
 * before the last visible character at least `contextLength` back, blank lines
 * not counted. A header name may stand on the line above its value.
 */
function findContextStart(buffer: string, cut: number): number {
    const earliest = Math.max(0, cut - longestContext);
    let start = Math.max(earliest, cut - contextLength);
    for (let line = 0; line < 2; line += 1) {
        while (start > earliest && /\s/.test(buffer[start - 1]!)) start -= 1;
        start = Math.max(earliest, buffer.lastIndexOf("\n", start - 1) + 1);
    }

    return start;
}

/**
 * Where the held tail starts, at `earliest` at the latest. A run of spaces and
 * tabs counts as one character, so that a name is held with its value however
 * far apart a line sets them.
 */
function findTailStart(buffer: string, earliest: number): number {
    let start = buffer.length;
    for (let count = 0; start > earliest && count < holdBack; count += 1) {
        start -= 1;
        if (!isBlank(buffer[start]!)) continue;
        while (start > earliest && isBlank(buffer[start - 1]!)) start -= 1;
    }

    return start;
}

/** Whether a character is a space or a tab. */
function isBlank(character: string): boolean {
    return character === " " || character === "\t";
}
