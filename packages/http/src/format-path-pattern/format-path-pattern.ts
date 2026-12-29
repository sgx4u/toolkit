import { encodePercent } from "../utils/percent.util.js";
import { readPathPattern } from "../utils/path-pattern.util.js";
import type { FormatPathPatternArgumentsType } from "./format-path-pattern.type.js";

/**
 * Fills a path pattern such as `/users/:id` with encoded parameters.
 *
 * Each value is encoded, so a `/` or a `?` in it cannot add a segment or a
 * query. The value of `*` is split at `/` and each part is encoded; its empty
 * parts are left out, so an empty value leaves the segment out. Text of
 * the pattern stays as written, and so do its leading and trailing slash.
 * Parameters the pattern does not name are ignored.
 *
 * @throws {RangeError} When `pattern` is not valid, a required parameter is
 * missing, the value of a `:name` is empty, `.`, `..` or a number that is not
 * finite, or a part of the value of `*` is `.` or `..`.
 * @example
 * formatPathPattern({ pattern: "/users/:id/:tab?", parameters: { id: "a b" } }) // "/users/a%20b"
 * formatPathPattern({ pattern: "/files/*", parameters: { "*": "a/b c.txt" } }) // "/files/a/b%20c.txt"
 * @see {@link matchPathPattern} Reads the parameters back.
 * @see {@link buildUrl} Adds a base and a query.
 */
export function formatPathPattern(
    formatPathPatternArguments: FormatPathPatternArgumentsType,
): string {
    const { pattern, parameters = {} } = formatPathPatternArguments;
    const segments = readPathPattern({
        pattern,
        functionName: "formatPathPattern",
    });
    const parts: string[] = [];

    for (const segment of segments) {
        if (segment.kind === "static") {
            parts.push(segment.value);
            continue;
        }

        const name = segment.kind === "wildcard" ? "*" : segment.name;
        const value = Object.hasOwn(parameters, name)
            ? parameters[name]
            : undefined;
        if (value === null || value === undefined) {
            if (segment.kind === "wildcard" || segment.isOptional) continue;
            throw new RangeError(
                `formatPathPattern: ${name} must be given, received ${value}`,
            );
        }
        if (segment.kind === "parameter") {
            parts.push(writePart(name, value));
            continue;
        }

        for (const part of String(value).split("/")) {
            if (part !== "") parts.push(writePart(name, part));
        }
    }

    const start = pattern.startsWith("/") ? "/" : "";
    const end = parts.length > 0 && pattern.endsWith("/") ? "/" : "";

    return `${start}${parts.join("/")}${end}`;
}

/** Encodes one value, and refuses one that would change the path. */
function writePart(name: string, value: string | number): string {
    const text = String(value);
    if (
        ["", ".", ".."].includes(text) ||
        (typeof value === "number" && !Number.isFinite(value))
    ) {
        throw new RangeError(
            `formatPathPattern: ${name} must be a value of one segment, received ${text === "" ? '""' : text}`,
        );
    }

    return encodePercent(text);
}
