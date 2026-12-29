import { maximumDepth } from "../constants/depth.constant.js";
import { maximumAliasSize } from "../constants/yaml-limit.constant.js";
import type { YamlValueType } from "../types/yaml-value.type.js";
import { setOwnKey } from "./record-keys.util.js";
import { refuse } from "./yaml-cursor.util.js";
import type { YamlCursorType } from "./yaml-cursor.util.js";

/** The anchor and the tag written before a value. */
export type YamlPropertiesType = {
    /** The name after `&`. */
    anchor?: string;
    /** The tag, and the line it stands on. */
    tag?: YamlTagType;
};

/** A tag as written. */
export type YamlTagType = {
    /** The short name of a core tag, or `"!"`. */
    name: string;
    /** Its line, from 1. */
    line: number;
};

/** A scalar as written, before it is given a type. */
export type YamlScalarType = {
    /** Its text. */
    text: string;
    /** Whether it has no quotes and is not a block. */
    isPlain: boolean;
    /** The line where it starts, from 1. */
    line: number;
};

/** The keys a map has already, to refuse a repeat. */
export type YamlMapType = {
    /** The map. */
    value: { [key: string]: YamlValueType };
    /** The keys that came from `<<`, which a written key may replace. */
    merged: Set<string>;
    /** Whether `<<` was read. */
    hasMerge: boolean;
};

const integerPattern = /^(?:[-+]?[0-9]+|0o[0-7]+|0x[0-9a-fA-F]+)$/;
const floatPattern =
    /^[-+]?(?:\.[0-9]+|[0-9]+(?:\.[0-9]*)?)(?:[eE][-+]?[0-9]+)?$/;
const infinityPattern = /^[-+]?\.(?:inf|Inf|INF)$/;
const notNumberPattern = /^\.(?:nan|NaN|NAN)$/;
const nullPattern = /^(?:|~|null|Null|NULL)$/;
const booleanPattern = /^(?:true|True|TRUE|false|False|FALSE)$/;

/** Gives a scalar its type, applies its tag and records its anchor. */
export function createScalar(
    cursor: YamlCursorType,
    { anchor, tag }: YamlPropertiesType,
    scalar: YamlScalarType,
): YamlValueType {
    const { text, isPlain } = scalar;
    let value: YamlValueType;
    if (tag === undefined) {
        value = isPlain ? resolvePlain(cursor, scalar) : text;
    } else {
        value = resolveTagged(cursor, tag, scalar);
    }

    const size = 1 + text.length;
    cursor.size += size;
    if (anchor !== undefined) {
        cursor.anchors.set(anchor, { value, size, height: 0 });
    }

    return value;
}

/** Reads plain text by the core schema of YAML 1.2. */
function resolvePlain(
    cursor: YamlCursorType,
    { text, line }: YamlScalarType,
): YamlValueType {
    if (nullPattern.test(text)) return null;
    if (booleanPattern.test(text)) return text[0] === "t" || text[0] === "T";
    if (integerPattern.test(text)) return readInteger(cursor, text, line);
    if (floatPattern.test(text)) {
        const number = Number(text);
        if (!Number.isFinite(number)) {
            refuse(cursor, "a number is too large", line);
        }

        return number;
    }

    if (infinityPattern.test(text)) {
        return text[0] === "-" ? -Infinity : Infinity;
    }

    return notNumberPattern.test(text) ? Number.NaN : text;
}

/** Reads a whole number, and refuses one that a number cannot hold exactly. */
function readInteger(
    cursor: YamlCursorType,
    text: string,
    line: number,
): number {
    const number = Number(text);
    if (!Number.isSafeInteger(number)) {
        refuse(cursor, "a whole number is too large to read exactly", line);
    }

    return number;
}

/** Reads a scalar that carries a core tag. */
function resolveTagged(
    cursor: YamlCursorType,
    { name, line }: YamlTagType,
    scalar: YamlScalarType,
): YamlValueType {
    const { text } = scalar;
    if (name === "!" || name === "str") return text;

    const isMatch =
        (name === "null" && nullPattern.test(text)) ||
        (name === "bool" && booleanPattern.test(text)) ||
        (name === "int" && integerPattern.test(text)) ||
        (name === "float" &&
            (floatPattern.test(text) ||
                infinityPattern.test(text) ||
                notNumberPattern.test(text)));
    if (!isMatch) {
        refuse(cursor, `the value does not fit the tag !!${name}`, line);
    }

    return resolvePlain(cursor, scalar);
}

/** Gives the value of an alias: a copy of what the anchor holds. */
export function createAlias(
    cursor: YamlCursorType,
    name: string,
    line: number = cursor.line,
): YamlValueType {
    const anchor = cursor.anchors.get(name);
    if (anchor === undefined)
        refuse(cursor, `no anchor is named ${name.slice(0, 40)}`, line);
    if (anchor === null) {
        refuse(cursor, "an alias stands inside its anchor", line);
    }

    cursor.aliasSize += anchor.size;
    cursor.size += anchor.size;
    if (cursor.aliasSize > maximumAliasSize) {
        refuse(cursor, "the aliases expand to too much data", line);
    }

    if (cursor.depth + anchor.height > maximumDepth) {
        refuse(cursor, "the nesting is too deep", line);
    }

    cursor.deepest = Math.max(cursor.deepest, cursor.depth + anchor.height);

    return copyValue(anchor.value);
}

/** Copies lists and maps, so no two places of a result share one. */
function copyValue(value: YamlValueType): YamlValueType {
    if (Array.isArray(value)) return value.map(copyValue);
    if (value === null || typeof value !== "object") return value;

    const copy: { [key: string]: YamlValueType } = {};
    for (const key of Object.keys(value)) {
        setOwnKey(copy, key, copyValue(value[key]!));
    }

    return copy;
}

/**
 * Starts a list or a map. The returned function ends it, checks the depth and
 * records the anchor.
 */
export function openCollection<Value extends YamlValueType>(
    cursor: YamlCursorType,
    { anchor, tag }: YamlPropertiesType,
    kind: "map" | "seq",
): (value: Value) => Value {
    if (tag !== undefined && tag.name !== "!" && tag.name !== kind) {
        refuse(
            cursor,
            `the value does not fit the tag !!${tag.name}`,
            tag.line,
        );
    }

    cursor.depth++;
    if (cursor.depth > maximumDepth) refuse(cursor, "the nesting is too deep");

    const { depth, deepest, size } = cursor;
    cursor.deepest = depth;
    cursor.size++;
    if (anchor !== undefined) cursor.anchors.set(anchor, null);

    return (value) => {
        // A value inside may have taken the name, and then keeps it.
        if (anchor !== undefined && cursor.anchors.get(anchor) === null) {
            cursor.anchors.set(anchor, {
                value,
                size: cursor.size - size,
                height: cursor.deepest - depth + 1,
            });
        }

        cursor.deepest = Math.max(cursor.deepest, deepest);
        cursor.depth--;

        return value;
    };
}

/** Creates an empty map. */
export function createMap(): YamlMapType {
    return { value: {}, merged: new Set(), hasMerge: false };
}

/** Turns a scalar that is used as a key into its text. */
export function createKey(
    cursor: YamlCursorType,
    properties: YamlPropertiesType,
    scalar: YamlScalarType,
): string {
    const value = createScalar(cursor, properties, scalar);
    if (typeof value === "string") return value;
    if (value === null || String(value) !== scalar.text) {
        refuse(
            cursor,
            "quote a key that is empty, null or an unusual number",
            scalar.line,
        );
    }

    return scalar.text;
}

/** Turns an alias that is used as a key into its text. */
export function createAliasKey(
    cursor: YamlCursorType,
    name: string,
    line: number,
): string {
    const value = createAlias(cursor, name, line);
    if (typeof value !== "string") refuse(cursor, "a key must be text", line);

    return value;
}

/** A key that was read. */
export type YamlKeyType = {
    /** Its text. */
    key: string;
    /** Whether it is a plain, untagged `<<`. */
    isMerge: boolean;
    /** Its line, from 1. */
    line: number;
};

/** Adds one entry to a map. */
export function addEntry(
    cursor: YamlCursorType,
    map: YamlMapType,
    { key, isMerge, line }: YamlKeyType,
    value: YamlValueType,
): void {
    if (isMerge && cursor.hasMergeKeys) {
        mergeMaps(cursor, map, value, line);
        return;
    }

    if (Object.hasOwn(map.value, key) && !map.merged.delete(key)) {
        refuse(
            cursor,
            `the key ${JSON.stringify(key.slice(0, 40))} is repeated`,
            line,
        );
    }

    setOwnKey(map.value, key, value);
}

/** Adds the keys of a map, or of a list of maps, that are not there yet. */
function mergeMaps(
    cursor: YamlCursorType,
    map: YamlMapType,
    value: YamlValueType,
    line: number,
): void {
    if (map.hasMerge) refuse(cursor, 'the key "<<" is repeated', line);
    map.hasMerge = true;
    for (const source of Array.isArray(value) ? value : [value]) {
        if (
            source === null ||
            typeof source !== "object" ||
            Array.isArray(source)
        ) {
            refuse(cursor, "<< takes a map or a list of maps", line);
        }

        for (const key of Object.keys(source)) {
            if (Object.hasOwn(map.value, key)) continue;
            setOwnKey(map.value, key, source[key]!);
            map.merged.add(key);
        }
    }
}
