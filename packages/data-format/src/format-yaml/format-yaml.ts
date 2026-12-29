import { maximumDepth } from "../constants/depth.constant.js";
import { maximumKeyLength } from "../constants/yaml-limit.constant.js";

/** Plain text that no YAML reader takes for a number, a date or a mark. */
const plainStartPattern = /^[\p{L}_/$(]/u;
/** Words that some reader takes for `null`, a boolean or a number. */
const reservedPattern =
    /^(?:null|true|false|yes|no|on|off|y|n|e[-+]?[0-9_]+)$/i;
/** What ends or breaks plain text on one line. */
const plainBreakPattern = /: |:$| #| $/;
/** Characters that must be written as an escape. */
const unprintablePattern =
    /[^\x20-\x7E\xA0-\u2027\u202A-\uD7FF\uE000-\uFEFE\uFF00-\uFFFD\u{10000}-\u{10FFFF}]/u;
/** Characters `JSON.stringify` leaves as they are and YAML cannot hold. */
const rawUnprintablePattern = /[\x7F-\x9F\u2028\u2029\uFEFF\uFFFE\uFFFF]/g;

/**
 * Writes a value as YAML that YAML 1.1 and 1.2 readers read back the same.
 *
 * The value is taken as `JSON.stringify` takes it: `toJSON` is called, an
 * `undefined` property is left out, and `NaN` and `Infinity` become `null`.
 * Lists and maps are written one entry to a line with two spaces of
 * indentation, and the text ends with a line break. Text that any reader could
 * take for something else, such as `no`, `3.10` or `2024-01-01`, is quoted.
 * Text with line breaks is a `|` block when the block holds it exactly, and
 * quoted with `\n` when it does not.
 *
 * It returns `undefined` for a value with no JSON form, such as a function or
 * a `BigInt`, for a cycle, for nesting deeper than 500 levels and for a key
 * that would be written longer than 1024 characters. Nothing throws.
 *
 * @example
 * formatYaml({ name: "app", on: ["push"], version: "3.10" });
 * // 'name: app\n"on":\n  - push\nversion: "3.10"\n'
 * formatYaml({ run: "npm ci\nnpm test\n" });
 * // "run: |\n  npm ci\n  npm test\n"
 * formatYaml(undefined); // undefined
 * @see {@link parseYaml} Reads YAML.
 */
export function formatYaml(value: unknown): string | undefined {
    try {
        const json = JSON.stringify(value) as string | undefined;
        if (json === undefined) return undefined;

        const lines: string[] = [];
        const isWritten = writeValue(lines, JSON.parse(json), "", "", 0);
        return isWritten ? `${lines.join("\n")}\n` : undefined;
    } catch {
        return undefined;
    }
}

/**
 * Adds the lines of a value. `lead` starts its first line, and `indent` starts
 * the others. Returns whether the value could be written.
 */
function writeValue(
    lines: string[],
    value: unknown,
    lead: string,
    indent: string,
    depth: number,
): boolean {
    if (value === null || typeof value !== "object") {
        lines.push(lead + writeScalar(value, indent));
        return true;
    }

    if (depth >= maximumDepth) return false;

    const entries = Array.isArray(value)
        ? (value as unknown[]).map((item): [undefined, unknown] => [
              undefined,
              item,
          ])
        : Object.entries(value);
    if (entries.length === 0) {
        lines.push(lead + (Array.isArray(value) ? "[]" : "{}"));
        return true;
    }

    let start = lead;
    for (const [key, item] of entries) {
        if (!writeEntry(lines, key, item, start, indent, depth)) return false;
        start = indent;
    }

    return true;
}

/** Writes `null`, a boolean, a number or text; a text block has more lines. */
function writeScalar(value: unknown, indent: string): string {
    if (typeof value === "number") return writeNumber(value);
    if (typeof value !== "string") return String(value);
    if (!isExactBlock(value)) return writeText(value);

    // A loop, because a pattern for the breaks at the end is quadratic.
    let end = value.length;
    while (value[end - 1] === "\n") end--;
    const content = value.slice(0, end);
    const breaks = value.length - content.length;
    const mark = breaks === 0 ? "|-" : breaks === 1 ? "|" : "|+";
    // An empty line carries no indentation.
    const block = content
        .split("\n")
        .map((line) => (line === "" ? "" : (indent || "  ") + line))
        .join("\n");

    return `${mark}\n${block}${"\n".repeat(Math.max(0, breaks - 1))}`;
}

/** Adds the lines of one list item or one map entry. */
function writeEntry(
    lines: string[],
    key: string | undefined,
    value: unknown,
    lead: string,
    indent: string,
    depth: number,
): boolean {
    const inner = `${indent}  `;
    if (key === undefined) {
        return writeValue(lines, value, `${lead}- `, inner, depth + 1);
    }

    const name = writeText(key);
    if (name.length > maximumKeyLength) return false;

    const isBlock =
        value !== null &&
        typeof value === "object" &&
        Object.keys(value).length > 0;
    if (!isBlock) {
        return writeValue(lines, value, `${lead}${name}: `, inner, depth + 1);
    }

    lines.push(`${lead}${name}:`);

    return writeValue(lines, value, inner, inner, depth + 1);
}

/** Writes a number in a form both YAML versions read as a number. */
function writeNumber(value: number): string {
    const text = String(value);
    if (Number.isSafeInteger(value) || text.includes(".")) return text;

    // YAML 1.1 needs a dot in a float, and a large whole number is one.
    const exponent = text.indexOf("e");

    return exponent === -1
        ? `${text}.0`
        : `${text.slice(0, exponent)}.0${text.slice(exponent)}`;
}

/** Reports whether a `|` block holds a text exactly, in every reader. */
function isExactBlock(value: string): boolean {
    if (!value.includes("\n")) return false;

    const lines = value.split("\n");
    const first = lines.find((line) => line !== "");

    return (
        first !== undefined &&
        !first.startsWith(" ") &&
        lines.every(
            (line) => !line.endsWith(" ") && !unprintablePattern.test(line),
        )
    );
}

/** Writes text on one line, plain when that is safe and else quoted. */
function writeText(value: string): string {
    const isPlain =
        plainStartPattern.test(value) &&
        !reservedPattern.test(value) &&
        !plainBreakPattern.test(value) &&
        !unprintablePattern.test(value);
    if (isPlain) return value;

    return JSON.stringify(value).replace(
        rawUnprintablePattern,
        (character) =>
            `\\u${character.charCodeAt(0).toString(16).padStart(4, "0")}`,
    );
}
