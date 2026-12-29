import type {
    RedactionDetectorType,
    RedactionRangeType,
} from "../types/redaction.type.js";
import { endsEscape } from "../utils/boundary.util.js";
import type { CreateValueDetectorArgumentsType } from "./create-value-detector.type.js";

/** The values as a tree of characters, one branch for each shared start. */
type NodeType = { next: Map<string, NodeType>; isEnd: boolean };

// A letter, mark or digit of a script that writes spaces between words.
const wordCharacter =
    /^(?![\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}])[\p{L}\p{M}\p{N}]/u;
const space = /\s/;

/**
 * Makes a detector that finds values you already know, such as a customer's
 * name or your own secrets, for `redactText`, `redactObject` and
 * `createRedactionStream`.
 *
 * A value is found as written, without regard to capital and small letters
 * unless `isCaseSensitive` is set. A run of white space in a value matches any
 * run of white space, line breaks included. A value that starts or ends with a
 * letter or digit is not found where another letter or digit touches that end,
 * so `Ann` is not found in `Annual`; Chinese, Japanese, Korean, Thai, Lao,
 * Khmer and Burmese characters do not count, since words in them stand
 * together. Of values that start at the same place the longest wins. A value
 * written in another form, such as URL-encoded, JSON-escaped, Base64 or with
 * other accent code points, is not found; pass that form as a value too. In
 * a stream, a value longer than 256 characters can be missed.
 *
 * @example
 * const detector = createValueDetector({ kind: "name", values: ["Jane Doe"] });
 * redactText({ text: "Hi Jane Doe", detectors: [detector] }).text // "Hi [NAME_1]"
 * @see {@link redactText} Takes the detector in `detectors`.
 * @see {@link createRedactionStream} Takes it for text in chunks.
 * @see {@link redactObject} Takes it for every string of an object.
 */
export function createValueDetector({
    kind,
    values,
    isCaseSensitive = false,
}: CreateValueDetectorArgumentsType): RedactionDetectorType {
    const fold = isCaseSensitive ? keep : foldCase;
    const root = buildTree(values, fold);

    return { kind, find: (text) => findValues(text, root, fold) };
}

/** The character as it is. */
function keep(character: string): string {
    return character;
}

/**
 * The form in which two letters of different case are equal. It is as long as
 * the character, so `İ` and `ß` stay.
 */
function foldCase(character: string): string {
    const upper = character.toUpperCase();
    const lower = (
        upper.length === character.length ? upper : character
    ).toLowerCase();

    return lower.length === character.length ? lower : character;
}

/** The tree of the values, folded and with one space for white space. */
function buildTree(
    values: readonly string[],
    fold: (character: string) => string,
): NodeType {
    const root: NodeType = { next: new Map(), isEnd: false };
    for (const value of values) {
        const trimmed = value.trim().replace(/\s+/g, " ");
        if (trimmed === "") continue;
        let node = root;
        for (const character of trimmed) {
            const key = fold(character);
            let child = node.next.get(key);
            if (child === undefined) {
                child = { next: new Map(), isEnd: false };
                node.next.set(key, child);
            }

            node = child;
        }

        node.isEnd = true;
    }

    return root;
}

/** The longest value at every place of the text where one starts. */
function findValues(
    text: string,
    root: NodeType,
    fold: (character: string) => string,
): RedactionRangeType[] {
    const ranges: RedactionRangeType[] = [];
    let start = 0;
    while (start < text.length) {
        const first = readCharacter(text, start);
        if (root.next.has(fold(first)) && isStart(text, start)) {
            const end = findEnd(text, start, root, fold);
            if (end !== undefined) ranges.push({ start, end });
        }

        start += first.length;
    }

    return ranges;
}

/** The whole character at `index`, also one of two code units. */
function readCharacter(text: string, index: number): string {
    return String.fromCodePoint(text.codePointAt(index)!);
}

/** Whether a value may begin at `start` without cutting a word. */
function isStart(text: string, start: number): boolean {
    if (start === 0 || !wordCharacter.test(readCharacter(text, start))) {
        return true;
    }

    // The last character before it may take two code units.
    const before = Array.from(text.slice(Math.max(0, start - 2), start)).at(
        -1,
    )!;

    return !wordCharacter.test(before) || endsEscape(text, start);
}

/** Where the longest value that begins at `start` ends. */
function findEnd(
    text: string,
    start: number,
    root: NodeType,
    fold: (character: string) => string,
): number | undefined {
    let node: NodeType | undefined = root;
    let index = start;
    let longest: number | undefined;
    while (node !== undefined && index < text.length) {
        let character = readCharacter(text, index);
        if (space.test(character)) {
            while (index < text.length && space.test(text[index]!)) index += 1;
            character = " ";
        } else {
            index += character.length;
        }

        node = node.next.get(fold(character));
        const isWhole =
            node?.isEnd === true &&
            !(
                wordCharacter.test(character) &&
                index < text.length &&
                wordCharacter.test(readCharacter(text, index))
            );
        if (isWhole) longest = index;
    }

    return longest;
}
