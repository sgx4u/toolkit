import type { ParseYamlDocumentsResultType } from "../parse-yaml-documents/parse-yaml-documents.type.js";
import type { YamlValueType } from "../types/yaml-value.type.js";
import { readBlockValue, readDirective } from "./yaml-block.util.js";
import {
    createCursor,
    endLine,
    isDocumentMark,
    refuse,
    refuseCharacter,
    skipToContent,
    YamlRefusal,
} from "./yaml-cursor.util.js";
import type { YamlCursorType } from "./yaml-cursor.util.js";

/** What `readYaml` takes. */
export type YamlReadingArgumentsType = {
    /** The YAML text. */
    text: string;
    /** Whether `<<` merges maps. */
    hasMergeKeys: boolean;
    /** Whether a second document is refused. */
    isSingle: boolean;
};

/** A character that no place of a YAML text can hold. */
const badCharacterPattern = /[^\t\n\x20-\uD7FF\uE000-\u{10FFFF}]/u;

/** Reads every document of a text. */
export function readYaml({
    text,
    hasMergeKeys,
    isSingle,
}: YamlReadingArgumentsType): ParseYamlDocumentsResultType {
    const source = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
    const cursor = createCursor(source, hasMergeKeys);
    try {
        checkCharacters(cursor);
        return { success: true, value: readDocuments(cursor, isSingle) };
    } catch (error) {
        if (!(error instanceof YamlRefusal)) throw error;
        return { success: false, reason: error.message, line: error.line };
    }
}

/** Refuses control characters and lone surrogates. */
function checkCharacters(cursor: YamlCursorType): void {
    const found = badCharacterPattern.exec(cursor.text);
    if (found === null) return;

    cursor.line = cursor.text.slice(0, found.index).split("\n").length;
    refuseCharacter(cursor, found[0]);
}

/** Reads the documents and the marks between them. */
function readDocuments(
    cursor: YamlCursorType,
    isSingle: boolean,
): YamlValueType[] {
    const documents: YamlValueType[] = [];
    let isClosed = true;
    skipToContent(cursor);
    while (cursor.position < cursor.text.length) {
        if (cursor.indent === -1 && cursor.text[cursor.position] === ".") {
            cursor.position += 3;
            endLine(cursor);
            isClosed = true;
            continue;
        }

        if (isSingle && documents.length > 0) {
            refuse(cursor, "the text holds more than one document");
        }

        documents.push(readDocument(cursor, isClosed));
        isClosed = false;
        if (cursor.indent !== -1) refuse(cursor, "the indentation is wrong");
    }

    return documents;
}

/** Reads one document with its directives and `---`. */
function readDocument(
    cursor: YamlCursorType,
    isClosed: boolean,
): YamlValueType {
    let directiveLine: number | undefined;
    while (
        isClosed &&
        cursor.position === cursor.lineStart &&
        cursor.text[cursor.position] === "%"
    ) {
        if (directiveLine !== undefined) {
            refuse(cursor, "a directive is repeated");
        }

        directiveLine = cursor.line;
        readDirective(cursor);
    }

    cursor.anchors.clear();
    const hasStart =
        cursor.position === cursor.lineStart &&
        cursor.text[cursor.position] === "-" &&
        isDocumentMark(cursor.text, cursor.position);
    if (hasStart) cursor.position += 3;
    else if (directiveLine !== undefined) {
        refuse(cursor, "--- must follow a directive", directiveLine);
    } else if (!isClosed) refuse(cursor, "--- is missing before a document");

    return readBlockValue(cursor, {
        parentIndent: -1,
        isNewLine: !hasStart,
        canCompact: false,
        isMapValue: false,
    });
}
