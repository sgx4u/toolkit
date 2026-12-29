import { maximumDepth } from "../constants/depth.constant.js";

/** A value written as it stands: a number, a boolean or a date. */
type BareType = { bare: string };

/** A value ready to write; a string is text and a `Map` is a table. */
type NodeType = string | BareType | NodeType[] | TableType;

/** The entries of a table, in the order they are written. */
type TableType = Map<string, NodeType>;

/** The longest header path; a table below it is written inline. */
const maximumPathLength = 1024;
/** The longest line an array stays on. */
const maximumLineLength = 80;
const bareKeyPattern = /^[A-Za-z0-9_-]+$/;
const surrogatePattern = /\p{Surrogate}/u;
/** Characters a multi-line string holds only as an escape. */
const escapedPattern =
    // eslint-disable-next-line no-control-regex
    /[\x00-\x08\x0B-\x1F\x7F]/g;

/**
 * Writes an object as TOML that TOML 1.0 and 1.1 readers read the same.
 *
 * The value is taken as `JSON.stringify` takes it: own enumerable keys are
 * read, `toJSON` is called, and a property that holds `undefined`, a function
 * or a symbol is left out. A `Date` is written as a TOML date-time in UTC.
 * `NaN` and the infinities are `nan`, `inf` and `-inf`. `-0` is the float
 * `-0.0`. Any other safe whole number is an integer, and every other number a
 * float. Text stays text: a date that `parseToml` read is written as a string,
 * and a date or a time with no offset cannot be written.
 *
 * In each table the plain values come first, then the `[table]` and
 * `[[table]]` sections; otherwise the order of the keys is kept. An array that
 * does not fit a line of 80 characters has one item to a line. A table inside
 * a mixed or nested array, or below a header path of more than 1024
 * characters, is written inline. Text with a line break that is the value of
 * a key is a `"""` block. The text ends with a line break, and `{}` gives `""`.
 *
 * It returns `undefined` when the value is not an object with keys (an array,
 * text, a `Date` or `null`), for `null` anywhere, for `undefined`, a function
 * or a symbol in an array, for a `BigInt`, an invalid `Date` or one outside
 * the years 0000 to 9999, for a lone surrogate, for a cycle, for nesting
 * deeper than 500 levels and when a getter or `toJSON` throws. Nothing throws.
 *
 * @example
 * formatToml({ package: { name: "app" }, debug: true });
 * // 'debug = true\n\n[package]\nname = "app"\n'
 * formatToml({ bin: [{ name: "a" }, { name: "b" }] });
 * // '[[bin]]\nname = "a"\n\n[[bin]]\nname = "b"\n'
 * formatToml({ a: null }); // undefined
 * @see {@link parseToml} Reads TOML.
 */
export function formatToml(value: unknown): string | undefined {
    try {
        const root = toNode(takeJson(value, ""), new Set());
        if (!(root instanceof Map)) return undefined;

        const lines: string[] = [];
        writeTable(lines, root, "", "");
        return lines.length === 0 ? "" : `${lines.join("\n")}\n`;
    } catch {
        return undefined;
    }
}

/** Calls `toJSON` as `JSON.stringify` does, except on a `Date`. */
function takeJson(value: unknown, key: string): unknown {
    if (value instanceof Date) return value;

    const toJSON = (value as { toJSON?: unknown } | null | undefined)?.toJSON;

    return typeof toJSON === "function" ? toJSON.call(value, key) : value;
}

/**
 * Copies a value into what is written. Throws for a value TOML cannot hold.
 * `ancestors` holds the objects the value is inside, to find a cycle.
 */
function toNode(value: unknown, ancestors: Set<object>): NodeType {
    if (typeof value === "string") return checkText(value);
    if (typeof value === "boolean") return { bare: String(value) };
    if (typeof value === "number") return { bare: writeNumber(value) };
    if (value instanceof Date) {
        const text = value.toISOString();
        // A year outside 0000 to 9999 is written with a sign and six digits.
        if (text.length !== 24) throw new RangeError("year out of range");
        return { bare: text };
    }
    if (
        typeof value !== "object" ||
        value === null ||
        ancestors.has(value) ||
        ancestors.size >= maximumDepth
    ) {
        throw new TypeError("not a TOML value");
    }

    ancestors.add(value);
    let node: NodeType;
    if (Array.isArray(value)) {
        node = Array.from(value as unknown[], (item, index) =>
            toNode(takeJson(item, String(index)), ancestors),
        );
    } else {
        node = new Map();
        for (const [key, item] of Object.entries(value)) {
            const taken = takeJson(item, key);
            if (
                taken !== undefined &&
                typeof taken !== "function" &&
                typeof taken !== "symbol"
            ) {
                node.set(checkText(key), toNode(taken, ancestors));
            }
        }
    }

    ancestors.delete(value);

    return node;
}

/** Returns text as it is, or throws for a lone surrogate. */
function checkText(text: string): string {
    if (surrogatePattern.test(text)) throw new TypeError("a lone surrogate");

    return text;
}

/** Writes a number so that it is read as the same number. */
function writeNumber(value: number): string {
    if (Number.isNaN(value)) return "nan";
    if (!Number.isFinite(value)) return value > 0 ? "inf" : "-inf";
    if (Object.is(value, -0)) return "-0.0";

    const text = String(value);

    // A large whole number with only digits would be an integer.
    return Number.isSafeInteger(value) || !/^-?\d+$/.test(text)
        ? text
        : `${text}.0`;
}

/**
 * Adds the lines of a table: its header, its values, then the sections of its
 * tables. `path` is its header name, empty for the root.
 */
function writeTable(
    lines: string[],
    table: TableType,
    path: string,
    brackets: "" | "[" | "[[",
): void {
    const entries: [name: string, node: NodeType][] = [];
    const sections: [path: string, node: TableType | TableType[]][] = [];
    for (const [key, node] of table) {
        const name = writeKey(key);
        const section = path === "" ? name : `${path}.${name}`;
        if (isSection(node) && section.length <= maximumPathLength) {
            sections.push([section, node]);
        } else {
            entries.push([name, node]);
        }
    }

    // A table that holds only sections is named by their headers.
    const isNamed =
        brackets === "[[" ||
        (brackets === "[" && (entries.length > 0 || table.size === 0));
    if (isNamed) {
        // A blank line stands before every header but one that starts the text.
        if (lines.length > 0) lines.push("");
        lines.push(`${brackets}${path}${brackets === "[" ? "]" : "]]"}`);
    }

    for (const [name, node] of entries) writeEntry(lines, name, node);

    for (const [section, node] of sections) {
        if (node instanceof Map) {
            writeTable(lines, node, section, "[");
        } else {
            for (const element of node) {
                writeTable(lines, element, section, "[[");
            }
        }
    }
}

/** Writes a key, quoted unless it may stand bare. */
function writeKey(key: string): string {
    return bareKeyPattern.test(key) ? key : writeString(key);
}

/** Reports whether a value is written under a header of its own. */
function isSection(node: NodeType): node is TableType | TableType[] {
    return (
        node instanceof Map ||
        (Array.isArray(node) &&
            node.length > 0 &&
            node.every((item) => item instanceof Map))
    );
}

/** Adds the lines of one `key = value`. */
function writeEntry(lines: string[], name: string, node: NodeType): void {
    if (typeof node === "string" && node.includes("\n")) {
        lines.push(`${name} = ${writeBlock(node)}`);
        return;
    }

    const line = `${name} = ${writeInline(node)}`;
    if (
        !Array.isArray(node) ||
        node.length === 0 ||
        line.length <= maximumLineLength
    ) {
        lines.push(line);
        return;
    }

    lines.push(`${name} = [`);
    for (const item of node) lines.push(`  ${writeInline(item)},`);
    lines.push("]");
}

/** Writes text that has line breaks as a `"""` string. */
function writeBlock(text: string): string {
    const escaped = text
        .replaceAll("\\", "\\\\")
        .replace(escapedPattern, (character) =>
            character === "\x7F"
                ? "\\u007f"
                : JSON.stringify(character).slice(1, -1),
        )
        // A quote at the end would join the closing mark.
        .replace(/"$/, '\\"')
        // Three quotes in a row would close the string.
        .replaceAll('"""', '""\\"');

    return `"""\n${escaped}"""`;
}

/** Writes a value on one line. */
function writeInline(node: NodeType): string {
    if (typeof node === "string") return writeString(node);
    if (Array.isArray(node)) return `[${node.map(writeInline).join(", ")}]`;
    if (!(node instanceof Map)) return node.bare;
    if (node.size === 0) return "{}";

    const entries = Array.from(
        node,
        ([key, item]) => `${writeKey(key)} = ${writeInline(item)}`,
    );

    return `{ ${entries.join(", ")} }`;
}

/** Writes a basic string on one line. */
function writeString(text: string): string {
    // `JSON.stringify` leaves U+007F as it is, which TOML does not allow.
    return JSON.stringify(text).replaceAll("\x7F", "\\u007f");
}
