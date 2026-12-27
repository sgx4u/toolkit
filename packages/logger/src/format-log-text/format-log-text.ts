import { formatLogfmt } from "@sgx4u/data-format";
import type { LogLevelType } from "../types/log-entry.type.js";
import type { FormatLogTextArgumentsType } from "./format-log-text.type.js";

/** The ANSI codes of the colors: gray, cyan, green, yellow and red. */
const colorCodes: Record<LogLevelType, number> = {
    trace: 90,
    debug: 36,
    info: 32,
    warn: 33,
    error: 31,
    fatal: 31,
};

/**
 * Writes a log entry as text for a person, such as in a terminal while you
 * develop.
 *
 * The line holds the time of day in UTC, the level, the message and the fields
 * as `name=value`, or as `name` alone for `true`. White space, `=` and `"` in a
 * name become `_`. An object is written as JSON. When a field is an error, its
 * stack and those of its causes follow on lines of their own, set in; the stack
 * of an error deeper in a field stays in the JSON. Other line breaks and control
 * characters are escaped, so a text from a user cannot fake a line.
 *
 * @example
 * formatLogText({
 *     time: new Date("2026-01-31T09:30:00Z"),
 *     level: "info",
 *     message: "Order saved",
 *     fields: { orderId: 7, tags: ["new"] },
 * })
 * // '09:30:00.000 INFO  Order saved orderId=7 tags="[\\"new\\"]"'
 * @see {@link createLogger} Takes it as `format`.
 * @see {@link formatLogJson} Writes a line for a log service.
 */
export function formatLogText({
    time,
    level,
    message,
    fields,
    isColored = false,
}: FormatLogTextArgumentsType): string {
    const stacks: string[] = [];
    const values = Object.entries(fields).map(
        ([key, value]): [string, string | number | boolean | null] => {
            // `formatLogfmt` leaves out a field whose name holds one of these.
            const name = key.replace(/[\s="]+/gu, "_") || "_";
            if (typeof value !== "object" || value === null) {
                return [name, value as string | number | boolean | null];
            }
            if (!isErrorData(value)) return [name, JSON.stringify(value)];

            return [name, JSON.stringify(takeStacks(value, stacks, ""))];
        },
    );
    const name = level.toUpperCase().padEnd(5);
    const line = [
        time.toISOString().slice(11, 23),
        isColored ? `\u001B[${colorCodes[level]}m${name}\u001B[39m` : name,
        escapeControls(message),
        escapeControls(formatLogfmt(Object.fromEntries(values))),
    ];

    return [line.join(" ").trimEnd(), ...stacks].join("\n");
}

/** An error as the plain data of a log entry. */
type ErrorDataType = { stack: string; cause?: unknown };

/** Whether a plain value was made of an error with a stack. */
function isErrorData(value: unknown): value is ErrorDataType {
    return (
        typeof value === "object" &&
        value !== null &&
        "name" in value &&
        "message" in value &&
        "stack" in value &&
        typeof value.stack === "string"
    );
}

/** Moves the stacks of an error and its causes to a list of texts. */
function takeStacks(
    { stack, ...rest }: ErrorDataType,
    stacks: string[],
    label: string,
): object {
    stacks.push(indentStack(label + stack));
    const { cause } = rest;

    return isErrorData(cause)
        ? { ...rest, cause: takeStacks(cause, stacks, "Caused by: ") }
        : rest;
}

/** Writes line breaks and control characters as `\n` or `\u001b`. */
function escapeControls(text: string): string {
    return text.replace(/[\p{Cc}\u2028\u2029]/gu, (character) => {
        const written = JSON.stringify(character).slice(1, -1);

        return written === character
            ? `\\u${character.charCodeAt(0).toString(16).padStart(4, "0")}`
            : written;
    });
}

/** The lines of a stack, set in and without control characters. */
function indentStack(stack: string): string {
    return stack
        .split("\n")
        .map((line) => `    ${escapeControls(line.trim())}`)
        .join("\n");
}
