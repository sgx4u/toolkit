import { serializeError } from "../serialize-error/serialize-error.js";
import { describeValue } from "../utils/describe.util.js";
import { readProperty } from "../utils/value.util.js";
import type { FormatErrorOptionsType } from "./format-error.type.js";

/**
 * Writes an error with its causes as lines of text, for a log or a terminal.
 *
 * Each error is a line `name: message`, with `[code]` when it has one. A cause
 * follows as `Caused by:`. The items of a list of `errors`, as an
 * `AggregateError` or a validation error has, follow indented, and so do the
 * `error` and then the `suppressed` of a `SuppressedError`. A cause or an
 * item with a text `name` and `message` is written as an error, and another
 * object as JSON without its secret-looking keys, cut after 1000 characters with
 * `…`. A cause whose text is the message above it is left out. Other properties
 * are not written. A cycle and a chain deeper than 10 end with `[Circular]` or
 * `[Truncated]`. Messages are not scanned for secrets.
 *
 * @decision A cause that only repeats the message is left out, because a thrown
 * object such as `{ status: 500 }` is both the message and the cause.
 * @decision Both errors of a `SuppressedError` are written, because its own
 * message says nothing about what failed.
 * @decision With `includeStack`, a value that is not an error is written with
 * the stack of this call, because that shows where the value was caught.
 *
 * @example
 * const cause = Object.assign(new Error("reset"), { code: "ECONNRESET" });
 * formatError(new Error("Could not save", { cause }))
 * // "Error: Could not save\nCaused by: Error: reset [ECONNRESET]"
 *
 * @see {@link serializeError}
 * @see {@link getErrorCauses}
 */
export function formatError(
    error: unknown,
    { includeStack = false }: FormatErrorOptionsType = {},
): string {
    const lines: string[] = [];
    writeLines(serializeError(error, { includeStack }), "", "", lines);

    return lines.join("\n");
}

/** Adds the lines of one serialized error, its errors and its cause. */
function writeLines(
    data: unknown,
    indent: string,
    label: string,
    lines: string[],
): void {
    const name = readProperty(data, "name");
    const message = readProperty(data, "message");
    if (typeof name !== "string" || typeof message !== "string") {
        lines.push(`${indent}${label}${indentLines(writeText(data), indent)}`);
        return;
    }

    const code = readProperty(data, "code");
    // Data that is no `Error` may have any `code`, such as `null`.
    const suffix =
        typeof code === "string" || typeof code === "number"
            ? ` [${code}]`
            : "";
    const head = message === "" ? name : `${name}: ${message}`;
    lines.push(`${indent}${label}${indentLines(head, indent)}${suffix}`);
    writeStack(readProperty(data, "stack"), message, indent, lines);

    const errors = listErrors(data, name);
    for (const [index, item] of errors.entries()) {
        const position = `Error ${index + 1} of ${errors.length}: `;
        writeLines(item, `${indent}    `, position, lines);
    }

    const cause = readProperty(data, "cause");
    if (cause !== undefined && cause !== null && writeText(cause) !== message) {
        writeLines(cause, indent, "Caused by: ", lines);
    }
}

/** Writes data that is no error: a text whole, anything else as short JSON. */
function writeText(data: unknown): string {
    return typeof data === "string" ? data : describeValue(data);
}

/** Indents every line of a text after its first one. */
function indentLines(text: string, indent: string): string {
    return text.replaceAll("\n", `\n${indent}`);
}

/** Adds the frames of a stack, without the message some engines put first. */
function writeStack(
    stack: unknown,
    message: string,
    indent: string,
    lines: string[],
): void {
    if (typeof stack !== "string") return;
    // A line of the message may look like a frame.
    const frames = stack.replace(`: ${message}`, "");
    // V8 indents "at …" under a first line, which may hold an `@`. Firefox and
    // Safari write only frames, as "name@file". `\s+` here would also cross line
    // breaks, and take seconds on a text with very many blank lines.
    const pattern = /^[ \t]+at /m.test(frames) ? /^\s+at / : /@/;
    for (const frame of frames.split("\n")) {
        if (pattern.test(frame)) lines.push(`${indent}    ${frame.trim()}`);
    }
}

/** The errors inside one serialized error, or none. */
function listErrors(data: unknown, name: string): unknown[] {
    // By name, because `error` is often the body of an answer on other errors.
    if (name === "SuppressedError") {
        return [
            readProperty(data, "error"),
            readProperty(data, "suppressed"),
        ].filter((item) => item !== undefined);
    }

    const errors = readProperty(data, "errors");

    return Array.isArray(errors) ? errors : [];
}
