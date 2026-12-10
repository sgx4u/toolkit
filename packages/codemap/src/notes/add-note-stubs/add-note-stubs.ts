import { isMap, isScalar, parseDocument } from "yaml";
import type { Document, Pair, YAMLMap } from "yaml";
import { NOTES_SCHEMA_VERSION } from "../../constants/notes.constants.js";
import { compareCodeUnits } from "../../utils/compare-code-units.util.js";
import { CodemapNotesError } from "../codemap-notes-error/codemap-notes-error.js";
import type { NotesTargetType } from "../to-notes-file-path/to-notes-file-path.type.js";

/** The indent of one level in a notes file, as Prettier writes YAML here. */
const INDENT = "    ";

/** A piece of text to put into the file at an offset of the original text. */
type InsertionType = { offset: number; text: string };

/**
 * The text of a notes file with a stub added for every note it lacks, or
 * `undefined` when nothing needs adding.
 *
 * A source file's notes get a `file:` stub (an empty `summary`) when
 * `fileStub` is set, and a stub under `nodes:` (empty `summary`, `inputs`,
 * `outputs` and `rules`) for each id in `nodeIds` without an entry, keyed
 * by the id in double quotes. A folder or project notes file gets an empty
 * `summary` and `rules` when it does not exist yet.
 *
 * Stubs are spliced into the text, so every byte already there stays as it
 * was: no entry is changed, removed or moved, and comments stay put. A new
 * entry goes before the first existing one whose id sorts after it (above
 * that entry's comments), so a sorted file stays sorted and an agent's own
 * order is kept. The text the stubs use is a fixed point of Prettier at
 * this repository's settings.
 *
 * @param options - The file's current text (`undefined` when it does not exist), its path for messages, what it is about, and the stubs it needs.
 * @returns The new text, or `undefined` when the file is complete.
 * @throws {CodemapNotesError} When the current text is not YAML, not a mapping, or keeps `nodes` in a form stubs cannot be added to.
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
        const fileText = fileStub ? `file:\n${INDENT}summary:\n` : "";
        const nodesText =
            ids.length === 0
                ? ""
                : `nodes:\n${ids.map((id) => nodeStub(id, INDENT)).join("")}`;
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
                    : blockStart(text, keyStart(nodesPair)),
            text: `file:\n${INDENT}summary:\n`,
        });
    }
    insertions.push(...nodeInsertions({ text, notesFilePath, nodesPair, ids }));
    if (insertions.length === 0) {
        return undefined;
    }
    let result = text.endsWith("\n") ? text : `${text}\n`;
    // Later offsets first, so earlier offsets still point at the same text;
    // at one offset, the last planned first, so they read in planned order.
    const ordered = insertions
        .map((insertion, index) => ({ ...insertion, index }))
        .sort(
            (left, right) =>
                right.offset - left.offset || right.index - left.index,
        );
    for (const insertion of ordered) {
        result =
            result.slice(0, insertion.offset) +
            insertion.text +
            result.slice(insertion.offset);
    }
    return result;
}

function nodeInsertions(options: {
    text: string;
    notesFilePath: string;
    nodesPair: Pair | undefined;
    ids: readonly string[];
}): InsertionType[] {
    const { text, notesFilePath, nodesPair, ids } = options;
    if (nodesPair === undefined) {
        const missing = ids.map((id) => nodeStub(id, INDENT)).join("");
        return missing === ""
            ? []
            : [{ offset: endOfText(text), text: `nodes:\n${missing}` }];
    }
    const nodes = nodesPair.value;
    if (isScalar(nodes) && (nodes.value === "" || nodes.value === null)) {
        // `nodes:` with no value: the stubs become its block mapping.
        const missing = ids.map((id) => nodeStub(id, INDENT)).join("");
        return missing === ""
            ? []
            : [{ offset: lineEnd(text, keyStart(nodesPair)), text: missing }];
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
            ? INDENT
            : " ".repeat(
                  keyStart(firstKey) - lineStart(text, keyStart(firstKey)),
              );
    const insertions: InsertionType[] = [];
    for (const id of ids) {
        if (nodes.has(id)) {
            continue;
        }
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
                    : blockStart(text, keyStart(next)),
            text: nodeStub(id, indent),
        });
    }
    return insertions;
}

function nodeStub(id: string, indent: string): string {
    const inner = indent + INDENT;
    // JSON's double-quoted strings are valid YAML double-quoted scalars.
    return `${indent}${JSON.stringify(id)}:\n${inner}summary:\n${inner}inputs: {}\n${inner}outputs:\n${inner}rules: []\n`;
}

function parseNotesDocument(text: string, notesFilePath: string): Document {
    const document = parseDocument(text, { schema: "failsafe" });
    const [error] = document.errors;
    if (error !== undefined) {
        throw new CodemapNotesError(
            `${notesFilePath} is not valid YAML: ${error.message}`,
            notesFilePath,
        );
    }
    if (!isMap(document.contents) || document.contents.flow === true) {
        throw new CodemapNotesError(
            `${notesFilePath} is not a notes file: it must be a block mapping.`,
            notesFilePath,
        );
    }
    return document;
}

function findPair(map: YAMLMap, key: string): Pair | undefined {
    return map.items.find(
        (pair) => isScalar(pair.key) && pair.key.value === key,
    );
}

function keyStart(pair: Pair): number {
    return (pair.key as { range: [number, number, number] }).range[0];
}

function lineStart(text: string, offset: number): number {
    return text.lastIndexOf("\n", offset - 1) + 1;
}

function lineEnd(text: string, offset: number): number {
    const newline = text.indexOf("\n", offset);
    return newline === -1 ? text.length + 1 : newline + 1;
}

/** The start of the line holding `offset`, moved up over the comment lines right above it. */
function blockStart(text: string, offset: number): number {
    let start = lineStart(text, offset);
    while (start > 0) {
        const previousStart = lineStart(text, start - 1);
        if (!text.slice(previousStart, start).trimStart().startsWith("#")) {
            break;
        }
        start = previousStart;
    }
    return start;
}

/** Where text goes after the last line of a block mapping. */
function endOfMap(text: string, map: YAMLMap): number {
    const valueEnd = (map as { range: [number, number, number] }).range[1];
    const lastCharacter = text.slice(0, valueEnd).trimEnd().length;
    return lineEnd(text, Math.max(lastCharacter - 1, 0));
}

/** Where text goes at the end of the file, after its final newline. */
function endOfText(text: string): number {
    return text.endsWith("\n") ? text.length : text.length + 1;
}
