import { maximumKeyLength } from "../constants/yaml-limit.constant.js";
import type { YamlValueType } from "../types/yaml-value.type.js";
import {
    isBlank,
    isDocumentMark,
    isFlowMark,
    refuse,
    skipComment,
    skipSpaces,
    takeBreak,
} from "./yaml-cursor.util.js";
import type { YamlCursorType } from "./yaml-cursor.util.js";
import {
    addEntry,
    createAlias,
    createAliasKey,
    createKey,
    createMap,
    createScalar,
    openCollection,
} from "./yaml-node.util.js";
import type { YamlPropertiesType, YamlScalarType } from "./yaml-node.util.js";
import {
    addProperty,
    readName,
    readProperties,
} from "./yaml-properties.util.js";
import { readPlain, readQuoted } from "./yaml-scalar.util.js";

/** One item inside `[]` or `{}`, before it is used as a key or a value. */
type FlowItemType = {
    properties: YamlPropertiesType;
    /** Where it starts, past its anchor and tag. */
    line: number;
    scalar?: YamlScalarType;
    alias?: string;
    collection?: YamlValueType;
};

/** Reads a `[]` list or a `{}` map that starts here. */
export function readFlowCollection(
    cursor: YamlCursorType,
    parentIndent: number,
    properties: YamlPropertiesType,
): YamlValueType {
    const outerLine = cursor.flowLine;
    cursor.flowLine = cursor.line;
    const value =
        cursor.text[cursor.position] === "["
            ? readFlowList(cursor, parentIndent, properties)
            : readFlowMap(cursor, parentIndent, properties);
    cursor.flowLine = outerLine;

    return value;
}

/** Reads a `[]` list; `key: value` inside it is a map of one entry. */
function readFlowList(
    cursor: YamlCursorType,
    parentIndent: number,
    properties: YamlPropertiesType,
): YamlValueType {
    const close = openCollection<YamlValueType[]>(cursor, properties, "seq");
    const list: YamlValueType[] = [];
    cursor.position++;
    while (!takeEnd(cursor, parentIndent, "]")) {
        const { line, position } = cursor;
        const item = readFlowItem(cursor, parentIndent);
        const itemEnd = cursor.position;
        skipSpaces(cursor);
        if (isColon(cursor, item)) {
            if (cursor.line !== line) {
                refuse(cursor, "a key spans lines", line);
            }

            if (cursor.position - position > maximumKeyLength) {
                refuse(cursor, "a key is too long", line);
            }

            const closePair = openCollection(cursor, {}, "map");
            const map = createMap();
            readFlowEntry(cursor, parentIndent, map, item);
            list.push(closePair(map.value));
        } else {
            cursor.position = itemEnd;
            list.push(toValue(cursor, item));
        }

        takeSeparator(cursor, parentIndent, "]");
    }

    return close(list);
}

/** Reads a `{}` map. */
function readFlowMap(
    cursor: YamlCursorType,
    parentIndent: number,
    properties: YamlPropertiesType,
): YamlValueType {
    const close = openCollection(cursor, properties, "map");
    const map = createMap();
    cursor.position++;
    while (!takeEnd(cursor, parentIndent, "}")) {
        const item = readFlowItem(cursor, parentIndent);
        skipFlowSpace(cursor, parentIndent);
        readFlowEntry(cursor, parentIndent, map, item);
        takeSeparator(cursor, parentIndent, "}");
    }

    return close(map.value);
}

/** Moves past space and reports whether the closing mark was taken. */
function takeEnd(
    cursor: YamlCursorType,
    parentIndent: number,
    mark: string,
): boolean {
    skipFlowSpace(cursor, parentIndent);
    if (cursor.text[cursor.position] !== mark) return false;

    cursor.position++;

    return true;
}

/** Moves past spaces, comments and line breaks inside `[]` or `{}`. */
function skipFlowSpace(cursor: YamlCursorType, parentIndent: number): void {
    for (;;) {
        skipSpaces(cursor);
        skipComment(cursor);
        if (cursor.text[cursor.position] !== "\n") return;

        takeBreak(cursor);
        if (isDocumentMark(cursor.text, cursor.position)) {
            refuse(
                cursor,
                "[] or {} is not closed before a document mark",
                cursor.flowLine,
            );
        }

        while (cursor.text[cursor.position] === " ") cursor.position++;
        const indent = cursor.position - cursor.lineStart;
        skipSpaces(cursor);
        const character = cursor.text[cursor.position];
        // A closing mark may stand at the column of the key that opened it.
        const isClosing = character === "]" || character === "}";
        if (
            indent <= parentIndent &&
            !(isClosing && indent === parentIndent) &&
            character !== "\n" &&
            character !== "#" &&
            character !== undefined
        ) {
            refuse(
                cursor,
                `a line inside [] or {} is not indented enough, ${nameOpening(cursor)}`,
            );
        }
    }
}

/** Reads one scalar, alias, list or map inside `[]` or `{}`. */
function readFlowItem(
    cursor: YamlCursorType,
    parentIndent: number,
): FlowItemType {
    const properties = readFlowProperties(cursor, parentIndent);
    const { line } = cursor;
    const character = cursor.text[cursor.position];
    if (character === undefined) refuseUnclosed(cursor);
    if (character === "[" || character === "{") {
        return {
            properties,
            line,
            collection: readFlowCollection(cursor, parentIndent, properties),
        };
    }

    if (character === "*") {
        if (properties.anchor !== undefined || properties.tag !== undefined) {
            refuse(cursor, "an alias cannot have an anchor or a tag");
        }

        cursor.position++;
        return { properties, line, alias: readName(cursor) };
    }

    if (character === '"' || character === "'") {
        const text = readQuoted(cursor, parentIndent);
        return { properties, line, scalar: { text, isPlain: false, line } };
    }

    // An anchor or a tag may stand before an empty value.
    const isEmpty =
        (properties.anchor !== undefined || properties.tag !== undefined) &&
        (character === "," ||
            character === "]" ||
            character === "}" ||
            (character === ":" && isBlank(cursor.text[cursor.position + 1])));
    const text = isEmpty ? "" : readPlain(cursor, parentIndent, true);

    return { properties, line, scalar: { text, isPlain: true, line } };
}

/** Reads the anchor and the tag of an item, which may be on two lines. */
function readFlowProperties(
    cursor: YamlCursorType,
    parentIndent: number,
): YamlPropertiesType {
    const properties = readProperties(cursor, true);
    let found = properties;
    while (found.anchor !== undefined || found.tag !== undefined) {
        skipFlowSpace(cursor, parentIndent);
        found = readProperties(cursor, true);
        addProperty(cursor, properties, "anchor", found.anchor);
        addProperty(cursor, properties, "tag", found.tag);
    }

    return properties;
}

/** Reports whether a `:` here ends a key inside `[]` or `{}`. */
function isColon(cursor: YamlCursorType, item: FlowItemType): boolean {
    if (cursor.text[cursor.position] !== ":") return false;

    const next = cursor.text[cursor.position + 1];

    // After quoted text or a closing mark, the value may touch the colon.
    return (
        isBlank(next) ||
        isFlowMark(next) ||
        item.collection !== undefined ||
        item.scalar?.isPlain === false
    );
}

/** Reads the colon and value after a key, and adds the entry. */
function readFlowEntry(
    cursor: YamlCursorType,
    parentIndent: number,
    map: ReturnType<typeof createMap>,
    item: FlowItemType,
): void {
    const { line } = item;
    if (item.collection !== undefined) {
        refuse(cursor, "a key must be text", line);
    }

    const key =
        item.alias === undefined
            ? createKey(cursor, item.properties, item.scalar!)
            : createAliasKey(cursor, item.alias, line);
    let value: YamlValueType = null;
    if (isColon(cursor, item)) {
        cursor.position++;
        skipFlowSpace(cursor, parentIndent);
        const character = cursor.text[cursor.position];
        if (character !== "," && character !== "}" && character !== "]") {
            value = toValue(cursor, readFlowItem(cursor, parentIndent));
        }
    }

    const isMerge =
        item.scalar?.isPlain === true &&
        item.properties.tag === undefined &&
        key === "<<";
    addEntry(cursor, map, { key, isMerge, line }, value);
}

/** Gives an item its value. */
function toValue(cursor: YamlCursorType, item: FlowItemType): YamlValueType {
    if (item.collection !== undefined) return item.collection;
    if (item.alias !== undefined) return createAlias(cursor, item.alias);

    return createScalar(cursor, item.properties, item.scalar!);
}

/** Requires a comma or the closing mark after an item. */
function takeSeparator(
    cursor: YamlCursorType,
    parentIndent: number,
    mark: string,
): void {
    skipFlowSpace(cursor, parentIndent);
    const character = cursor.text[cursor.position];
    if (character === ",") cursor.position++;
    else if (character === undefined) refuseUnclosed(cursor);
    else if (character !== mark) {
        const opening =
            cursor.line === cursor.flowLine ? "" : `, ${nameOpening(cursor)}`;
        refuse(cursor, `expected , or ${mark}${opening}`);
    }
}

/** Stops the reading at a text that ends inside `[]` or `{}`. */
function refuseUnclosed(cursor: YamlCursorType): never {
    refuse(cursor, "[] or {} is not closed", cursor.flowLine);
}

/** Says in a reason where the innermost open `[]` or `{}` starts. */
function nameOpening(cursor: YamlCursorType): string {
    return `in the [] or {} opened on line ${cursor.flowLine}`;
}
