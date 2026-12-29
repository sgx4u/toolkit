import { isDeepStrictEqual } from "node:util";
import { isCollection, isMap, isPair, isScalar, parseDocument } from "yaml";
import type { Document, Pair, YAMLMap } from "yaml";
import { CodemapNotesError } from "../notes/codemap-notes-error/codemap-notes-error.js";
import { hasAnchorOrAlias } from "./yaml-anchors.util.js";

// Reading positions in a notes file, so its text can be changed in place
// without rewriting what an agent wrote. `offset` is an index into `text`.

/**
 * Parses a notes file's text, with every scalar kept as a string.
 * @throws {CodemapNotesError} When the text is not YAML or not a block mapping.
 */
export function parseNotesDocument(
    text: string,
    notesFilePath: string,
): Document {
    const document = parseDocument(text, { schema: "failsafe" });
    const [error] = document.errors;
    if (error !== undefined) {
        throw new CodemapNotesError(
            `${notesFilePath} is not valid YAML: ${error.message}`,
            notesFilePath,
        );
    }

    refuseUnreadable(document, notesFilePath);
    if (!isMap(document.contents) || document.contents.flow === true) {
        throw new CodemapNotesError(
            `${notesFilePath} is not a notes file: it must be a block mapping.`,
            notesFilePath,
        );
    }

    return document;
}

/**
 * Throws for a notes document that is empty, or that holds an anchor, an alias
 * or a merge key, which prose never needs and which can expand into a huge
 * value.
 * @throws {CodemapNotesError} When the document is empty or uses one of them.
 */
export function refuseUnreadable(
    document: Document,
    notesFilePath: string,
): void {
    if (document.contents === null) {
        throw new CodemapNotesError(
            `${notesFilePath} is empty: it must at least hold "schema: 1".`,
            notesFilePath,
        );
    }
    if (hasAnchorOrAlias(document)) {
        throw new CodemapNotesError(
            `${notesFilePath} uses a YAML anchor, alias or merge key, which notes do not allow.`,
            notesFilePath,
        );
    }
}

/**
 * Whether edited notes text is YAML that reads as `meant`, the values of the
 * text before the edit with the edit's own applied. An edit is written only
 * when it is, so none can change what a note says.
 */
export function readsAsNotes(text: string, meant: unknown): boolean {
    const document = parseDocument(text, { schema: "failsafe" });

    return (
        document.errors.length === 0 &&
        isDeepStrictEqual(document.toJS(), meant)
    );
}

/** Finds a mapping's pair by its key. */
export function findPair(map: YAMLMap, key: string): Pair | undefined {
    return map.items.find(
        (pair) => isScalar(pair.key) && pair.key.value === key,
    );
}

/** The offset where a pair's key starts. */
export function keyStart(pair: Pair): number {
    return (pair.key as { range: [number, number, number] }).range[0];
}

/** The offset where the line holding `offset` starts. */
export function lineStart(text: string, offset: number): number {
    return text.lastIndexOf("\n", offset - 1) + 1;
}

/** The offset after the newline of the line holding `offset`. */
export function lineEnd(text: string, offset: number): number {
    const newline = text.indexOf("\n", offset);

    return newline === -1 ? text.length + 1 : newline + 1;
}

/**
 * Where text goes after the last line of a block mapping. Blank lines that end
 * a `|+` or `>+` value there are part of it, so the text goes after them. An
 * offset past the end of the text means a line ending goes first.
 */
export function endOfMap(text: string, map: YAMLMap): number {
    const valueEnd = (map as { range: [number, number, number] }).range[1];
    if (endsInKeptBlock(text, map)) {
        // Such a value can end the text with no newline: stay off its line.
        return valueEnd === text.length && !text.endsWith("\n")
            ? valueEnd + 1
            : valueEnd;
    }

    const lastCharacter = text.slice(0, valueEnd).trimEnd().length;

    return lineEnd(text, Math.max(lastCharacter - 1, 0));
}

/** Whether the last value in a node is a block scalar that keeps every line. */
function endsInKeptBlock(text: string, node: unknown): boolean {
    if (isCollection(node)) {
        const last: unknown = node.items.at(-1);
        return endsInKeptBlock(text, isPair(last) ? last.value : last);
    }

    const start = isScalar(node) ? node.range?.[0] : undefined;

    return (
        start !== undefined &&
        /^[|>][1-9]?\+/u.test(text.slice(start, start + 3))
    );
}
