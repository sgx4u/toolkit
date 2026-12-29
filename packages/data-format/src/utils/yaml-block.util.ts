import { maximumKeyLength } from "../constants/yaml-limit.constant.js";
import type { YamlValueType } from "../types/yaml-value.type.js";
import {
    endLine,
    isAtLineEnd,
    isBlank,
    refuse,
    skipSpaces,
    skipToContent,
    takeBreak,
} from "./yaml-cursor.util.js";
import type { YamlCursorType } from "./yaml-cursor.util.js";
import { readFlowCollection } from "./yaml-flow.util.js";
import {
    addEntry,
    createAlias,
    createAliasKey,
    createKey,
    createMap,
    createScalar,
    openCollection,
} from "./yaml-node.util.js";
import type {
    YamlKeyType,
    YamlPropertiesType,
    YamlScalarType,
} from "./yaml-node.util.js";
import {
    addProperty,
    readName,
    readProperties,
} from "./yaml-properties.util.js";
import { readBlockScalar, readPlain, readQuoted } from "./yaml-scalar.util.js";

/** Where a block value stands. */
type BlockPlaceType = {
    /** The indentation of the list or map that holds it, -1 at the top. */
    parentIndent: number;
    /** Whether the cursor is at the content of a new line. */
    isNewLine: boolean;
    /** Whether a list or map may start on the same line, as after `- `. */
    canCompact: boolean;
    /** Whether it is the value of a key, so a list may be at its indent. */
    isMapValue: boolean;
};

/** A scalar or an alias that may turn out to be a key. */
type InlineType = {
    scalar?: YamlScalarType;
    alias?: string;
    line: number;
    isOneLine: boolean;
    length: number;
    isKey: boolean;
};

/**
 * Reads the value that stands after `:`, `-` or `---`, or at the start of a
 * document, and leaves the cursor at the next content line.
 */
export function readBlockValue(
    cursor: YamlCursorType,
    place: BlockPlaceType,
): YamlValueType {
    const { parentIndent, canCompact, isMapValue } = place;
    let { isNewLine } = place;
    const outer: YamlPropertiesType = {};
    let inner = readProperties(cursor, false);
    while (isAtLineEnd(cursor)) {
        addProperty(cursor, outer, "anchor", inner.anchor);
        addProperty(cursor, outer, "tag", inner.tag);
        endLine(cursor);
        isNewLine = true;
        if (cursor.indent <= parentIndent) {
            const isList =
                isMapValue &&
                cursor.indent === parentIndent &&
                !cursor.hasTabIndent &&
                isDash(cursor);
            return isList
                ? readBlockList(cursor, parentIndent, outer)
                : createScalar(cursor, outer, {
                      text: "",
                      isPlain: true,
                      line: cursor.line,
                  });
        }

        inner = readProperties(cursor, false);
    }

    const hasInner = inner.anchor !== undefined || inner.tag !== undefined;
    const column = hasInner
        ? findPropertiesColumn(cursor)
        : cursor.position - cursor.lineStart;
    const canStart = isNewLine ? !cursor.hasTabIndent : canCompact;
    const character = cursor.text[cursor.position]!;
    if (isDash(cursor)) {
        if (!canStart || hasInner) refuse(cursor, "a list cannot start here");
        return readBlockList(cursor, column, outer);
    }

    if ("|>[{".includes(character)) {
        addProperty(cursor, inner, "anchor", outer.anchor);
        addProperty(cursor, inner, "tag", outer.tag);
        return character === "|" || character === ">"
            ? readTextBlock(cursor, parentIndent, inner)
            : readFlowValue(cursor, parentIndent, inner);
    }

    const item = readInline(cursor, parentIndent);
    if (item.isKey) {
        if (!canStart) refuse(cursor, "a map cannot start here");
        // The map opens before its first key, whose anchor is the later one.
        const close = openCollection(cursor, outer, "map");
        const first = finishKey(cursor, item, inner);
        return readBlockMap(cursor, column, close, first);
    }

    addProperty(cursor, inner, "anchor", outer.anchor, item.line);
    addProperty(cursor, inner, "tag", outer.tag, item.line);
    let value: YamlValueType;
    if (item.alias === undefined) {
        value = createScalar(cursor, inner, item.scalar!);
    } else {
        if (hasInner || outer.anchor !== undefined || outer.tag !== undefined) {
            refuse(cursor, "an alias cannot have an anchor or a tag");
        }

        value = createAlias(cursor, item.alias);
    }

    endLine(cursor);

    return value;
}

/** Reports whether a list entry starts here. */
function isDash(cursor: YamlCursorType): boolean {
    return (
        cursor.text[cursor.position] === "-" &&
        isBlank(cursor.text[cursor.position + 1])
    );
}

/** Reads a `- ` list whose dashes stand at `indent`. */
function readBlockList(
    cursor: YamlCursorType,
    indent: number,
    properties: YamlPropertiesType,
): YamlValueType {
    const close = openCollection<YamlValueType[]>(cursor, properties, "seq");
    const list: YamlValueType[] = [];
    do {
        cursor.position++;
        const start = cursor.position;
        skipSpaces(cursor);
        const hasTab = cursor.text.slice(start, cursor.position).includes("\t");
        list.push(
            readBlockValue(cursor, {
                parentIndent: indent,
                isNewLine: false,
                canCompact: !hasTab,
                isMapValue: false,
            }),
        );
    } while (isSameIndent(cursor, indent) && isDash(cursor));

    return close(list);
}

/** Finds the column of the first anchor or tag before the cursor. */
function findPropertiesColumn(cursor: YamlCursorType): number {
    // Only a `- `, a `:` or indentation can stand before them on the line.
    const before = cursor.text.slice(cursor.lineStart, cursor.position);

    return /^(?:[ \t]|- )*/.exec(before)![0].length;
}

/** Reports whether the next line goes on at `indent`, and refuses a deeper one. */
function isSameIndent(cursor: YamlCursorType, indent: number): boolean {
    if (cursor.indent > indent) refuse(cursor, "the indentation is wrong");
    if (cursor.indent !== indent) return false;
    if (cursor.hasTabIndent) refuse(cursor, "a tab cannot indent");

    return true;
}

/** Reads a `|` or `>` block as a value. */
function readTextBlock(
    cursor: YamlCursorType,
    parentIndent: number,
    properties: YamlPropertiesType,
): YamlValueType {
    const { line } = cursor;
    const text = readBlockScalar(cursor, parentIndent);
    const scalar = { text, isPlain: false, line };
    const value = createScalar(cursor, properties, scalar);
    skipToContent(cursor);

    return value;
}

/** Reads a `[]` or `{}` value in a block. */
function readFlowValue(
    cursor: YamlCursorType,
    parentIndent: number,
    properties: YamlPropertiesType,
): YamlValueType {
    const { line } = cursor;
    const value = readFlowCollection(cursor, parentIndent, properties);
    skipSpaces(cursor);
    if (cursor.text[cursor.position] === ":") {
        refuse(cursor, "a key must be text", line);
    }

    endLine(cursor);

    return value;
}

/** Reads a scalar or an alias, and looks for the colon of a key. */
function readInline(cursor: YamlCursorType, parentIndent: number): InlineType {
    const { position, line } = cursor;
    const character = cursor.text[position];
    let alias: string | undefined;
    let scalar: YamlScalarType | undefined;
    if (character === "*") {
        cursor.position++;
        alias = readName(cursor);
    } else if (character === '"' || character === "'") {
        const text = readQuoted(cursor, parentIndent);
        scalar = { text, isPlain: false, line };
    } else {
        const text = readPlain(cursor, parentIndent, false);
        scalar = { text, isPlain: true, line };
    }

    const isOneLine = cursor.line === line;
    const end = cursor.position;
    skipSpaces(cursor);
    const isKey =
        cursor.text[cursor.position] === ":" &&
        isBlank(cursor.text[cursor.position + 1]);
    const length = cursor.position - position;
    if (!isKey) cursor.position = end;

    return {
        ...(alias === undefined ? { scalar: scalar! } : { alias }),
        line,
        isOneLine,
        length,
        isKey,
    };
}

/** Checks a key, takes its colon and gives its text. */
function finishKey(
    cursor: YamlCursorType,
    item: InlineType,
    properties: YamlPropertiesType,
): YamlKeyType {
    const { line } = item;
    if (!item.isOneLine) refuse(cursor, "a key spans lines", line);
    if (item.length > maximumKeyLength) {
        refuse(cursor, "a key is too long", line);
    }

    cursor.position++;
    if (item.alias !== undefined) {
        if (properties.anchor !== undefined || properties.tag !== undefined) {
            refuse(cursor, "an alias cannot have an anchor or a tag");
        }

        const key = createAliasKey(cursor, item.alias, line);
        return { key, isMerge: false, line };
    }

    const key = createKey(cursor, properties, item.scalar!);
    const isMerge =
        item.scalar!.isPlain && properties.tag === undefined && key === "<<";

    return { key, isMerge, line };
}

/** Reads a map whose keys stand at `indent`, after its first key. */
function readBlockMap(
    cursor: YamlCursorType,
    indent: number,
    close: (value: YamlValueType) => YamlValueType,
    first: YamlKeyType,
): YamlValueType {
    const map = createMap();
    let entry = first;
    for (;;) {
        const value = readBlockValue(cursor, {
            parentIndent: indent,
            isNewLine: false,
            canCompact: false,
            isMapValue: true,
        });
        addEntry(cursor, map, entry, value);
        if (!isSameIndent(cursor, indent)) return close(map.value);

        entry = readKey(cursor, indent);
    }
}

/** Reads the next key of a map. */
function readKey(cursor: YamlCursorType, indent: number): YamlKeyType {
    const properties = readProperties(cursor, false);
    const character = cursor.text[cursor.position]!;
    if (isDash(cursor) || isBlank(character) || "|>[{".includes(character)) {
        refuse(cursor, "expected a key with a colon");
    }

    const item = readInline(cursor, indent);
    if (!item.isKey) {
        refuse(cursor, "expected a key with a colon", item.line);
    }

    return finishKey(cursor, item, properties);
}

/** Moves past a `%YAML 1.2` line; other directives are not read. */
export function readDirective(cursor: YamlCursorType): void {
    const end = cursor.text.indexOf("\n", cursor.position);
    const line = cursor.text.slice(
        cursor.position,
        end === -1 ? cursor.text.length : end,
    );
    if (!/^%YAML[ \t]+1\.2(?:[ \t]*|[ \t]+#.*)$/.test(line)) {
        refuse(cursor, "the only directive that is read is %YAML 1.2");
    }

    cursor.position += line.length;
    if (end !== -1) takeBreak(cursor);
    skipToContent(cursor);
}
