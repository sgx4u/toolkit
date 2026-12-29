import { isCollection, isMap, isPair, isScalar } from "yaml";
import type { Pair, Scalar, YAMLMap } from "yaml";
import {
    NOTES_INDENT,
    NOTES_SCHEMA_VERSION,
} from "../../constants/notes.constants.js";
import { compareCodeUnits } from "../../utils/compare-code-units.util.js";
import {
    endOfMap,
    findPair,
    keyStart,
    lineEnd,
    lineStart,
    parseNotesDocument,
    readsAsNotes,
} from "../../utils/notes-document.util.js";
import {
    detectLineEnding,
    withLineEnding,
} from "../../utils/line-ending.util.js";
import { CodemapNotesError } from "../codemap-notes-error/codemap-notes-error.js";
import type { NotesTargetType } from "../to-notes-file-path/to-notes-file-path.type.js";

/**
 * A piece of text to put into the file at an offset of the original text, in
 * place of what is there up to `end`.
 */
type InsertionType = { offset: number; end?: number; text: string };

/**
 * The text of a notes file with a stub added for every note it lacks, or
 * `undefined` when nothing needs adding.
 * @throws {CodemapNotesError} When the current text is not YAML, not a mapping, keeps `nodes` in a form stubs cannot be added to, or would not be YAML with the same notes and the stubs in it, as with a `...` end marker or a mapping indented as a whole.
 */
export function addNoteStubs(options: {
    text: string | undefined;
    notesFilePath: string;
    target: NotesTargetType;
    fileStub?: boolean;
    nodeIds?: readonly string[];
}): string | undefined {
    const {
        text,
        notesFilePath,
        target,
        fileStub = false,
        nodeIds = [],
    } = options;
    const schemaLine = `schema: ${NOTES_SCHEMA_VERSION}\n`;
    if (target.kind !== "file") {
        return text === undefined
            ? `${schemaLine}summary:\nrules: []\n`
            : undefined;
    }

    const ids = [...new Set(nodeIds)].sort(compareCodeUnits);
    if (text === undefined) {
        if (!fileStub && ids.length === 0) {
            return undefined;
        }

        const fileText = fileStub ? `file:\n${NOTES_INDENT}summary:\n` : "";
        const nodesText =
            ids.length === 0
                ? ""
                : `nodes:\n${ids.map((id) => nodeStub(id, NOTES_INDENT)).join("")}`;
        return `${schemaLine}${fileText}${nodesText}`;
    }

    const document = parseNotesDocument(text, notesFilePath);
    const root = document.contents as YAMLMap;
    const nodesPair = findPair(root, "nodes");
    const insertions: InsertionType[] = [];

    if (fileStub && findPair(root, "file") === undefined) {
        insertions.push({
            offset:
                nodesPair === undefined
                    ? endOfText(text)
                    : blockStart(text, root, nodesPair),
            text: `file:\n${NOTES_INDENT}summary:\n`,
        });
    }

    insertions.push(...nodeInsertions({ text, notesFilePath, nodesPair, ids }));
    if (insertions.length === 0) {
        return undefined;
    }

    const lineEnding = detectLineEnding(text);
    const ended = text.endsWith("\n") ? text : `${text}${lineEnding}`;
    let result = ended;

    // Later offsets first, so earlier offsets still point at the same text;
    // at one offset, the last planned first, so they read in planned order.
    const ordered = insertions
        .map((insertion, index) => ({
            ...insertion,
            // Past the text means after the line ending just added.
            offset:
                insertion.offset > text.length
                    ? result.length
                    : insertion.offset,
            index,
        }))
        .sort(
            (left, right) =>
                right.offset - left.offset || right.index - left.index,
        );

    for (const insertion of ordered) {
        result =
            result.slice(0, insertion.offset) +
            withLineEnding(insertion.text, lineEnding) +
            result.slice(insertion.end ?? insertion.offset);
    }

    const meant = withStubs({
        notes: parseNotesDocument(ended, notesFilePath).toJS(),
        fileStub,
        ids,
    });
    if (!readsAsNotes(result, meant)) {
        throw new CodemapNotesError(
            `${notesFilePath} cannot take stubs without breaking its notes, so it was left as it is. Remove any "..." end marker or indent before its top-level keys, or add the stubs by hand.`,
            notesFilePath,
        );
    }

    return result;
}

/** The empty note of one declaration. */
function nodeStub(id: string, indent: string): string {
    const inner = indent + NOTES_INDENT;

    // JSON's double-quoted strings are valid YAML double-quoted scalars.
    return `${indent}${JSON.stringify(id)}:\n${inner}summary:\n${inner}inputs: {}\n${inner}outputs:\n${inner}rules: []\n`;
}

/** Where text goes at the end of the file, after its final newline. */
function endOfText(text: string): number {
    return text.endsWith("\n") ? text.length : text.length + 1;
}

/**
 * The start of the line holding a pair's key, moved up over the comment lines
 * right above it. A line of the value before it is no comment, also when it
 * starts with `#`, as a line of a `|` or `>` note can.
 */
function blockStart(text: string, map: YAMLMap, pair: Pair): number {
    const valueEnd = contentEnd(map.items[map.items.indexOf(pair) - 1]);
    let start = lineStart(text, keyStart(pair));
    while (start > 0) {
        const previousStart = lineStart(text, start - 1);
        if (
            previousStart < valueEnd ||
            !text.slice(previousStart, start).trimStart().startsWith("#")
        ) {
            break;
        }

        start = previousStart;
    }

    return start;
}

/**
 * What to insert so that `nodes` has a stub for every id, each at its place in
 * id order.
 */
function nodeInsertions(options: {
    text: string;
    notesFilePath: string;
    nodesPair: Pair | undefined;
    ids: readonly string[];
}): InsertionType[] {
    const { text, notesFilePath, nodesPair, ids } = options;
    if (nodesPair === undefined) {
        const missing = ids.map((id) => nodeStub(id, NOTES_INDENT)).join("");
        return missing === ""
            ? []
            : [{ offset: endOfText(text), text: `nodes:\n${missing}` }];
    }

    const nodes = nodesPair.value;
    const missing = ids.filter((id) => !(isMap(nodes) && nodes.has(id)));
    if (missing.length === 0) {
        return [];
    }
    if (isScalar(nodes) && isEmptyValue(nodes)) {
        // `nodes:` with no value: the stubs become its block mapping, and a
        // `~` or `null` written there goes.
        const [start, end] = nodes.range as [number, number, number];
        const afterColon = text.slice(0, start).trimEnd().length;
        return [
            {
                offset: lineEnd(text, keyStart(nodesPair)),
                text: missing.map((id) => nodeStub(id, NOTES_INDENT)).join(""),
            },
            ...(start === end ? [] : [{ offset: afterColon, end, text: "" }]),
        ];
    }

    if (isMap(nodes) && nodes.flow === true && nodes.items.length === 0) {
        // `nodes: {}`: the braces go and the stubs become its block mapping.
        const [start, end] = nodes.range as [number, number, number];
        return [
            {
                offset: lineEnd(text, end - 1),
                text: missing.map((id) => nodeStub(id, NOTES_INDENT)).join(""),
            },
            { offset: text.slice(0, start).trimEnd().length, end, text: "" },
        ];
    }

    if (!isMap(nodes) || nodes.flow === true) {
        throw new CodemapNotesError(
            `${notesFilePath} is not a notes file: "nodes" must be a block mapping of node ids.`,
            notesFilePath,
        );
    }

    const existing = nodes.items.filter((pair) => isScalar(pair.key));
    const firstKey = existing[0];
    const indent =
        firstKey === undefined
            ? NOTES_INDENT
            : // Not the key's column: in `? key`, the key is after its mark.
              readLineIndent(text, lineStart(text, keyStart(firstKey)));

    const insertions: InsertionType[] = [];
    for (const id of missing) {
        const next = existing.find(
            (pair) =>
                compareCodeUnits(
                    String((pair.key as { value: unknown }).value),
                    id,
                ) > 0,
        );
        insertions.push({
            offset:
                next === undefined
                    ? endOfMap(text, nodes)
                    : blockStart(text, nodes, next),
            text: nodeStub(id, indent),
        });
    }

    return insertions;
}

/** The values a notes file should read as once it has its stubs. */
function withStubs(options: {
    notes: Record<string, unknown>;
    fileStub: boolean;
    ids: readonly string[];
}): Record<string, unknown> {
    const { notes, fileStub, ids } = options;
    const meant = { ...notes };
    if (fileStub && meant["file"] === undefined) {
        meant["file"] = { summary: "" };
    }
    if (ids.length > 0) {
        const nodes = meant["nodes"];
        const stub = { summary: "", inputs: {}, outputs: "", rules: [] };
        meant["nodes"] = {
            ...Object.fromEntries(ids.map((id) => [id, stub])),
            // A `nodes:` left empty reads as text, which holds no notes.
            ...(typeof nodes === "object" ? nodes : {}),
        };
    }

    return meant;
}

/** Whether a value of `nodes` says nothing: left out, `~` or `null`. */
function isEmptyValue(scalar: Scalar): boolean {
    return (
        scalar.value === "" ||
        scalar.value === null ||
        (scalar.type === "PLAIN" &&
            /^(~|null|Null|NULL)$/u.test(String(scalar.value)))
    );
}

/** The spaces the line that starts at `start` begins with. */
function readLineIndent(text: string, start: number): string {
    let end = start;
    while (text[end] === " ") {
        end += 1;
    }

    return text.slice(start, end);
}

/** The offset where the last written text of a node ends, or 0 for no text. */
function contentEnd(node: unknown): number {
    if (isPair(node)) {
        return Math.max(contentEnd(node.key), contentEnd(node.value));
    }
    if (isCollection(node)) {
        return node.items.reduce<number>(
            (end, item) => Math.max(end, contentEnd(item)),
            0,
        );
    }

    // An empty value's range can lie past the comments that follow it.
    const [start, end] = (isScalar(node) ? node.range : undefined) ?? [0, 0];

    return end > start ? end : 0;
}
