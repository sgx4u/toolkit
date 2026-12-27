import { describe, expect, it } from "vitest";
import { findJsonError } from "./find-json-error.js";

describe("findJsonError", () => {
    it.each([
        ['{"a": 1,}', "A trailing comma is not allowed", 8, 1, 9],
        ["[1,]", "A trailing comma is not allowed", 3, 1, 4],
        ["[1,\n 2 3]", "Expected ',' or ']'", 7, 2, 4],
        ['{"a": 1 "b": 2}', "Expected ',' or '}'", 8, 1, 9],
        ["{a: 1}", "Expected a property name in double quotes", 1, 1, 2],
        ['{"a" 1}', "Expected ':'", 5, 1, 6],
        ["{'a': 1}", "Expected a property name in double quotes", 1, 1, 2],
        ["// no\n{}", "Expected a value", 0, 1, 1],
        ["{} {}", "Unexpected text after the value", 3, 1, 4],
        ['"a\nb"', "Control character in a string", 2, 1, 3],
        ['"\\q"', "Bad escape in a string", 2, 1, 3],
        ["[-x]", "Bad number", 2, 1, 3],
        ["[tru]", "Expected 'true'", 4, 1, 5],
        ['"abc', "Unterminated string", 4, 1, 5],
        ['{"a": [1', "Expected ',' or ']', but the text ends", 8, 1, 9],
        ["", "Expected a value, but the text ends", 0, 1, 1],
        ["[\r\n1,\r\n]", "A trailing comma is not allowed", 7, 3, 1],
        ["\ufeff[1,]", "A trailing comma is not allowed", 4, 1, 4],
    ])("reports %j", (text, message, offset, line, column) => {
        expect(findJsonError(text)).toEqual({ message, offset, line, column });
    });

    it("accepts JSON, also with a byte order mark or deep nesting", () => {
        expect(findJsonError('{"a": [1, "x", null]}')).toBeUndefined();
        expect(findJsonError("\ufeff{}")).toBeUndefined();
        expect(
            findJsonError("[".repeat(10_000) + "]".repeat(10_000)),
        ).toBeUndefined();
    });
});

it.each(["0", "-0", "-10", "1e-5", "1E+5", "0.5e0", "-0.0"])(
    "accepts the number %s",
    (text) => {
        expect(findJsonError(text)).toBeUndefined();
        expect(findJsonError(`[${text}]`)).toBeUndefined();
    },
);

it.each([
    ["-", "Expected a value, but the text ends", 1],
    ["1.", "Expected a value, but the text ends", 2],
    ["1e-", "Expected a value, but the text ends", 3],
    ["tru", "Expected a value, but the text ends", 3],
    ["[-01]", "Expected ',' or ']'", 3],
    ["[1.]", "Bad number", 3],
    ["[1-2]", "Expected ',' or ']'", 2],
    ["[1e5-2]", "Expected ',' or ']'", 4],
    ["[1e+-2]", "Bad number", 4],
    ['{"a"}', "Expected ':'", 4],
    ['{"a":}', "Expected a value", 5],
    ["[1}", "Expected ',' or ']'", 2],
])("reports the token of %j", (text, message, offset) => {
    expect(findJsonError(text)).toEqual({
        message,
        offset,
        line: 1,
        column: offset + 1,
    });
});
