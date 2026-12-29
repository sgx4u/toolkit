import { estimateTokenCount } from "../estimate-token-count/estimate-token-count.js";
import type { ChunkType } from "../types/chunk.type.js";
import {
    findAtoms,
    packAtoms,
    paragraphRank,
    listCharacters,
} from "../utils/atoms.util.js";
import type { AtomType } from "../utils/atoms.util.js";
import { assertMaxTokens } from "../utils/chunk-options.util.js";
import type { RangeType } from "../utils/range.util.js";
import type {
    ChunkJsonArgumentsType,
    JsonValueType,
} from "./chunk-json.type.js";

/** A nested value: its span in the JSON text, and the JSON that opens and closes the path to it. */
type NestedValueType = {
    value: JsonValueType;
    range: RangeType;
    before: string;
    after: string;
};

/**
 * Splits a JSON value into chunks of at most `maxTokens` tokens, in order.
 *
 * Each chunk is valid JSON text. It keeps the path from the root, so a value
 * under `user.name` is written as `{"user":{"name":...}}`. An object is split
 * between keys. An array is split between items, and the items of a chunk
 * stay in an array; the original index is not written. A string is split only
 * when the string with its path does not fit, and then each piece is a JSON
 * string at that path. Joining those pieces in order gives the string back.
 * The value is read as `JSON.stringify` writes it, so a key whose value is
 * `undefined` is left out.
 *
 * The call takes one arguments object, because a JSON object could not be
 * told apart from that object. There is no overlap: repeating keys or items
 * would change the value. `start` and `end` mark the keys, the items or the
 * part of a string the chunk holds, as offsets into `JSON.stringify(value)`.
 * For every chunk, `tokenCount` is `countTokens(text)`. The input is not
 * changed.
 *
 * @returns The chunks, in the order of the value.
 * @throws {@link RangeError} When `maxTokens` is not a positive integer.
 * @throws {@link RangeError} When a number, a boolean, `null`, an empty string, object or array, or one character of a string does not fit with its path.
 * @throws {@link RangeError} The engine's own error, when `locale` is not a language tag it accepts and a string has to be cut into sentences, words or characters.
 * @example
 * chunkJson({ value: { a: 1, b: 2, c: 3 }, maxTokens: 13, countTokens: (text) => text.length }).map((chunk) => chunk.text) // ['{"a":1,"b":2}', '{"c":3}']
 * @see {@link chunkText} Splits plain text, which has no keys.
 * @see {@link truncateJsonToTokens} Shortens a JSON value to one JSON text.
 */
export function chunkJson({
    value,
    maxTokens = 800,
    countTokens = estimateTokenCount,
    locale = "en",
}: ChunkJsonArgumentsType): ChunkType[] {
    assertMaxTokens("chunkJson", maxTokens);
    const source = JSON.stringify(value);

    return splitValue({
        // Read back, so the value holds exactly the keys and items of `source`.
        value: JSON.parse(source) as JsonValueType,
        range: { start: 0, end: source.length },
        before: "",
        after: "",
    });

    /** Returns one value as one chunk when it fits with its path, or splits it. */
    function splitValue(nested: NestedValueType): ChunkType[] {
        const { value, range, before, after } = nested;
        const whole = createChunk(
            before + source.slice(range.start, range.end) + after,
            range,
        );
        if (whole.tokenCount <= maxTokens) return [whole];
        if (typeof value === "string") return splitString(value, nested);

        const members = listMembers(nested);
        if (members.length === 0)
            throw createSizeError("a value with its path");

        const isArray = Array.isArray(value);
        const open = before + (isArray ? "[" : "{");
        const close = (isArray ? "]" : "}") + after;
        // Members next to each other in `source` have the comma between them.
        const write = ({ start, end }: RangeType): string =>
            open + source.slice(start, end) + close;
        const fits = (span: RangeType): boolean =>
            countTokens(write(span)) <= maxTokens;

        const chunks: ChunkType[] = [];
        let run: AtomType[] = [];
        for (const member of members) {
            if (fits(member.range)) {
                run.push({ ...member.range, rank: paragraphRank });
                continue;
            }

            flushRun();
            for (const chunk of splitValue(member.nested)) chunks.push(chunk);
        }

        flushRun();

        return chunks;

        /** Packs the members collected so far into chunks. */
        function flushRun(): void {
            for (const span of packAtoms({ atoms: run, fits })) {
                chunks.push(createChunk(write(span), span));
            }

            run = [];
        }
    }

    /** Splits a string that does not fit with its path. */
    function splitString(
        text: string,
        { range, before, after }: NestedValueType,
    ): ChunkType[] {
        const write = ({ start, end }: RangeType): string =>
            before + JSON.stringify(text.slice(start, end)) + after;
        const fits = (span: RangeType): boolean =>
            countTokens(write(span)) <= maxTokens;
        if (text === "") throw createSizeError("a value with its path");

        // `findAtoms` ties whitespace to the text beside it. A run of it that
        // is too long, or a string of nothing else, is cut by characters.
        const found = findAtoms({
            text,
            range: { start: 0, end: text.length },
            rank: paragraphRank,
            fits,
            locale,
        });
        const atoms = found?.length ? found : listCharacters(text, locale);
        if (!atoms.every(fits)) {
            throw createSizeError("one character");
        }

        let start = range.start + 1;

        return packAtoms({ atoms, fits }).map((span) => {
            // An escape such as `\n` is longer in the JSON text than in the string.
            const end =
                start +
                JSON.stringify(text.slice(span.start, span.end)).length -
                2;
            const chunk = createChunk(write(span), { start, end });
            start = end;

            return chunk;
        });
    }

    /** The error for a part of the value that cannot be split and does not fit. */
    function createSizeError(part: string): RangeError {
        return new RangeError(
            `chunkJson: maxTokens must be at least the token count of ${part}, received ${maxTokens}`,
        );
    }

    /** Makes a chunk and counts its text. */
    function createChunk(text: string, { start, end }: RangeType): ChunkType {
        return { text, start, end, tokenCount: countTokens(text) };
    }
}

/**
 * Lists the keys of an object with their values, or the items of an array:
 * the span of each in the JSON text, and its value with the path to it. A
 * number, a boolean and `null` have none.
 */
function listMembers({
    value,
    range,
    before,
    after,
}: NestedValueType): { range: RangeType; nested: NestedValueType }[] {
    if (value === null || typeof value !== "object") return [];

    const entries: [string, JsonValueType][] = Array.isArray(value)
        ? value.map((item) => ["", item])
        : Object.entries(value).map(([key, item]) => [
              `${JSON.stringify(key)}:`,
              item,
          ]);
    const [open, close] = Array.isArray(value) ? ["[", "]"] : ["{", "}"];

    let start = range.start + 1;

    return entries.map(([keyText, item]) => {
        const valueStart = start + keyText.length;
        const end = valueStart + JSON.stringify(item).length;
        const member = {
            range: { start, end },
            nested: {
                value: item,
                range: { start: valueStart, end },
                before: before + open + keyText,
                after: close + after,
            },
        };
        start = end + 1;

        return member;
    });
}
