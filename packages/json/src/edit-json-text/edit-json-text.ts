import { parseJsonPointer } from "../parse-json-pointer/parse-json-pointer.js";
import type { JsonValueType } from "../types/json-value.type.js";
import {
    endOfMatch,
    findItem,
    readDocument,
} from "../utils/json-document.util.js";
import type { ItemType, NodeType } from "../utils/json-document.util.js";
import type { EditJsonTextArgumentsType } from "./edit-json-text.type.js";

/** How the text is laid out, so that what is written looks the same. */
type StyleType = {
    newline: string;
    indent: string;
    isOneLine: boolean;
    isSpaced: boolean;
};

/**
 * Edits values in the text of a JSON file and leaves the rest of it as it is.
 *
 * Comments, the order of the keys, blank lines, the indentation and the kind of
 * line ending all stay, which a parse followed by a stringify would lose. Use
 * it to change a `package.json`, a `tsconfig.json` or a settings file that a
 * person also edits. Comments and trailing commas are read, as in JSONC.
 *
 * An edit without a `value` removes the place, and one that is not there is
 * left alone. An edit with a `value` replaces what is there, or adds it at the
 * end of its object. What is missing on the way is added too: an array for a
 * `0` or `-`, and an object for any other key. In an array, the index after the
 * last item, or `-`, adds an item. The edits run in order, each on the result
 * of the one before.
 *
 * A removal also takes a comment at the end of a removed line, and one inside
 * what is removed: within the value, between a key and its value, or between a
 * value and its comma. A comment on a line of its own before or after all of
 * that stays. When a key is written twice, an edit with a `value`
 * changes the last one, which is the one that a parser keeps, and a removal of
 * the key removes every one.
 *
 * @returns The edited text, or `undefined` when the text is not JSON or an edit
 * cannot apply: a pointer that is not valid or goes through a string or a
 * number, a value set at an array index past the end, the removal of the whole
 * document, a `__proto__` key in a pointer, or a `value` that is `NaN`, an
 * infinity, contains itself or nests too deep for the engine. Inside an object or array, `NaN` and an infinity are written
 * as `null`, as `JSON.stringify` writes them.
 * @example
 * const text = '{\n  // Keep this strict.\n  "strict": true,\n  "target": "ES2020"\n}\n';
 * editJsonText({ text, edits: [{ pointer: "/target", value: "ES2022" }] });
 * // '{\n  // Keep this strict.\n  "strict": true,\n  "target": "ES2022"\n}\n'
 * editJsonText({ text: '{"a": 1, "b": 2}', edits: [{ pointer: "/a" }] }); // '{"b": 2}'
 * @see {@link applyJsonPatch} Edits a parsed value.
 * @see {@link parseJsonc} Reads the value of such a file.
 * @see {@link formatJsonPointer} Writes a pointer for a key with a `/` in it.
 * @see {@link findJsonPointerPosition} Finds where a pointer stands in text.
 */
export function editJsonText({
    text,
    edits,
}: EditJsonTextArgumentsType): string | undefined {
    let result = text;
    for (const { pointer, value } of edits) {
        const path = parseJsonPointer(pointer);
        const root = readDocument(result);
        if (!path || !root || path.includes("__proto__")) return undefined;
        // JSON writes `NaN` and an infinity as `null`.
        if (typeof value === "number" && !Number.isFinite(value)) {
            return undefined;
        }

        let edited: string | undefined;
        try {
            edited =
                value === undefined
                    ? removeValue(result, root, path)
                    : setValue(result, root, path, value);
        } catch {
            // The value contains itself, or nests too deep to write.
            return undefined;
        }

        if (edited === undefined) return undefined;

        result = edited;
    }

    return edits.length > 0 || readDocument(text) ? result : undefined;
}

/** Removes the value at `path`, or returns the text when it has none there. */
function removeValue(
    text: string,
    root: NodeType,
    path: readonly string[],
): string | undefined {
    let parent = root;
    let item: ItemType | undefined;
    for (const token of path) {
        if (item) parent = item.value;
        if (!parent.items) return undefined;

        item = findItem(parent, token);
        if (!item) return text;
    }

    if (!item) return undefined;

    // An earlier copy of a key would be read again once the last one is gone.
    const { key } = item;
    const copies = parent.isArray
        ? [item]
        : parent.items!.filter((other) => other.key === key);

    return cutItems(text, parent, copies);
}

/** Replaces or adds the value at `path`. */
function setValue(
    text: string,
    root: NodeType,
    path: readonly string[],
    value: JsonValueType,
): string | undefined {
    let node = root;
    for (const [index, token] of path.entries()) {
        if (!node.items) return undefined;

        const item = findItem(node, token);
        if (item) {
            node = item.value;
            continue;
        }

        const isNext = token === "-" || token === String(node.items.length);
        if (node.isArray && !isNext) return undefined;

        return addItem(text, node, token, wrap(value, path.slice(index + 1)));
    }

    const written = writeReplacement(text, node, value);

    return text.slice(0, node.start) + written + text.slice(node.end);
}

/**
 * Removes items of one object or array, the last one first, so the places
 * before each cut stay true and the text is not read again.
 */
function cutItems(text: string, parent: NodeType, copies: ItemType[]): string {
    const items = parent.items!;
    let result = text;
    for (const item of copies.reverse()) {
        const next = cutItem(result, parent, item);
        const index = items.indexOf(item);
        const previous = items[index - 1];
        // The comma before the last item goes with it.
        if (item.comma === undefined && previous) previous.comma = undefined;
        items.splice(index, 1);
        parent.end -= result.length - next.length;
        result = next;
    }

    return result;
}

/** Adds an item at the end of an object or array. */
function addItem(
    text: string,
    node: NodeType,
    key: string,
    value: JsonValueType,
): string {
    const style = readStyle(text);
    const name = node.isArray
        ? ""
        : `${JSON.stringify(key)}:${style.isSpaced ? " " : ""}`;
    const last = node.items!.at(-1);
    const outer = indentAt(text, node.start);
    if (!last) {
        const inner = text.slice(node.start + 1, node.end - 1).trimEnd();
        const isBroken = !style.isOneLine || inner !== "";
        const line = `${style.newline}${outer}${style.indent}`;
        const written = isBroken
            ? line +
              name +
              writeBlock(value, outer + style.indent, style) +
              style.newline +
              outer
            : name + writeInline(value, style);
        return (
            text.slice(0, node.start + 1) +
            inner +
            written +
            text.slice(node.end - 1)
        );
    }

    const end = last.value.end;
    if (!isFirstOnLine(text, last.start)) {
        const comma = style.isSpaced ? ", " : ",";
        return (
            text.slice(0, end) +
            comma +
            name +
            writeInline(value, style) +
            text.slice(end)
        );
    }

    const indent = indentAt(text, last.start);
    const after = last.comma === undefined ? end : last.comma + 1;
    const lineEnd = endOfLine(text, after) ?? after;

    return (
        text.slice(0, end) +
        (last.comma === undefined ? "," : "") +
        text.slice(end, lineEnd) +
        style.newline +
        indent +
        name +
        writeBlock(value, indent, style) +
        (last.comma === undefined ? "" : ",") +
        text.slice(lineEnd)
    );
}

/** Puts a value inside the objects and arrays that are missing around it. */
function wrap(value: JsonValueType, path: readonly string[]): JsonValueType {
    let result = value;
    for (const token of [...path].reverse()) {
        result =
            token === "-" || token === "0" ? [result] : { [token]: result };
    }

    return result;
}

/** Writes a value in the place of another, on one line when that one was. */
function writeReplacement(
    text: string,
    node: NodeType,
    value: JsonValueType,
): string {
    const style = readStyle(text);
    const isShort =
        node.items !== undefined &&
        node.items.length > 0 &&
        !/\n/.test(text.slice(node.start, node.end));

    return isShort
        ? writeInline(value, style)
        : writeBlock(value, indentAt(text, node.start), style);
}

/** Removes an item with the comma that separated it. */
function cutItem(text: string, parent: NodeType, item: ItemType): string {
    const items = parent.items!;
    const previous = items[items.indexOf(item) - 1];
    const end = item.comma === undefined ? item.value.end : item.comma + 1;
    const around =
        text.slice(parent.start + 1, item.start) +
        text.slice(end, parent.end - 1);
    if (around.trim() === "") {
        return text.slice(0, parent.start + 1) + text.slice(parent.end - 1);
    }

    const comma = item.comma === undefined ? previous?.comma : undefined;
    const lineEnd = isFirstOnLine(text, item.start)
        ? endOfLine(text, end)
        : undefined;
    if (lineEnd === undefined) {
        const next = endOfMatch(/[ \t]*/y, text, end)!;
        if (comma === undefined) {
            const before = text.slice(0, item.start);
            // At the end of a line, the space before the item would be left over.
            const isAtLineEnd = /[\r\n]/.test(text.charAt(next));

            return (isAtLineEnd ? before.trimEnd() : before) + text.slice(next);
        }

        // Comments before the item stay, with the line break that ends one.
        const between = text.slice(comma + 1, item.start);

        return between.trim() === ""
            ? text.slice(0, comma) + text.slice(end)
            : text.slice(0, comma) + between + text.slice(next);
    }

    const before = text.slice(0, item.start).replace(/\r?\n[ \t]*$/, "");

    return (
        (comma === undefined
            ? before
            : before.slice(0, comma) + before.slice(comma + 1)) +
        text.slice(lineEnd)
    );
}

/** Reads the layout from the first indented line. */
function readStyle(text: string): StyleType {
    const isOneLine = !text.trim().includes("\n");

    return {
        newline: text.includes("\r\n") ? "\r\n" : "\n",
        indent: /\n([ \t]+)[^\s/*]/.exec(text)?.[1] ?? "  ",
        isOneLine,
        isSpaced: !isOneLine || /":\s/.test(text),
    };
}

/** Returns the spaces that the line of `index` starts with. */
function indentAt(text: string, index: number): string {
    const lineStart = text.lastIndexOf("\n", index - 1) + 1;

    return /^[ \t]*/.exec(text.slice(lineStart, index))![0];
}

/** Writes a value over several lines, the first of which has begun. */
function writeBlock(
    value: JsonValueType,
    indent: string,
    style: StyleType,
): string {
    if (style.isOneLine) return writeInline(value, style);

    // A line break inside a string is written as `\n`, so each one here is
    // between two items.
    return JSON.stringify(value, null, style.indent).replaceAll(
        "\n",
        style.newline + indent,
    );
}

/** Writes a value on one line. */
function writeInline(value: JsonValueType, style: StyleType): string {
    if (!style.isSpaced) return JSON.stringify(value);

    return JSON.stringify(value, null, 1)
        .replaceAll(/\[\n */g, "[")
        .replaceAll(/\n *\]/g, "]")
        .replaceAll(/\n */g, " ");
}

/** Reports whether only spaces come before the item at `index` on its line. */
function isFirstOnLine(text: string, index: number): boolean {
    const lineStart = text.lastIndexOf("\n", index - 1) + 1;

    return text.slice(lineStart, index).trim() === "";
}

/**
 * Returns where the line ends when only comments follow `start` on it, and
 * `undefined` when something else does. A block comment may span lines.
 */
function endOfLine(text: string, start: number): number | undefined {
    let end = start;
    // One comment at a time, so a failed match never backtracks over several.
    for (let next: number | undefined = start; next !== undefined;) {
        end = next;
        next = endOfMatch(/[ \t]*\/\*[\s\S]*?\*\//y, text, end);
    }

    return endOfMatch(/[ \t]*(?:\/\/[^\r\n]*)?(?=\r?\n)/y, text, end);
}
