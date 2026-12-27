import { describe, expect, it } from "vitest";
import { findJsonError } from "../find-json-error/find-json-error.js";
import { findJsonPointerPosition } from "./find-json-pointer-position.js";

/** Returns the text that stands at the found place. */
function found(
    text: string,
    pointer: string,
    target?: "value" | "key",
): string | undefined {
    const position = findJsonPointerPosition(
        target ? { text, pointer, target } : { text, pointer },
    );

    return position && text.slice(position.offset, position.endOffset);
}

describe("findJsonPointerPosition", () => {
    const text = '{\n  "scripts": { "build": "tsc" }\n}';

    it("gives the offsets, line and column of a value and of its key", () => {
        const pointer = "/scripts/build";
        expect(findJsonPointerPosition({ text, pointer })).toEqual({
            offset: 26,
            endOffset: 31,
            line: 2,
            column: 25,
        });
        expect(
            findJsonPointerPosition({ text, pointer, target: "key" }),
        ).toEqual({ offset: 17, endOffset: 24, line: 2, column: 16 });
    });

    it.each([
        ["", '{"a": [1, {"b c": true}], "d/e~": null, "": -1.5e3}'],
        ["/a", '[1, {"b c": true}]'],
        ["/a/0", "1"],
        ["/a/1", '{"b c": true}'],
        ["/a/1/b c", "true"],
        ["/d~1e~0", "null"],
        ["/", "-1.5e3"],
    ])("finds the value of %j", (pointer, expected) => {
        const document = '{"a": [1, {"b c": true}], "d/e~": null, "": -1.5e3}';
        expect(found(document, pointer)).toBe(expected);
    });

    it.each(['"x"', "12", "true", "[]", "{}"])(
        "finds the whole document %s",
        (value) => {
            expect(found(value, "")).toBe(value);
            expect(found(` ${value}\n`, "")).toBe(value);
        },
    );

    it("reads comments, trailing commas and CRLF line ends", () => {
        const jsonc =
            '// top\r\n{\r\n  /* "a": 0, */ "a" /* k */ : // v\r\n  [2, 3,], // end\r\n}\r\n';
        expect(found(jsonc, "/a")).toBe("[2, 3,]");
        expect(found(jsonc, "/a", "key")).toBe('"a"');
        expect(
            findJsonPointerPosition({ text: jsonc, pointer: "/a/1" }),
        ).toMatchObject({ line: 4, column: 7 });
    });

    it("finds the last of a key written twice", () => {
        const document = '{"a": {"b": 1}, "a": {"b": 2}}';
        expect(found(document, "/a/b")).toBe("2");
        expect(
            findJsonPointerPosition({
                text: document,
                pointer: "/a",
                target: "key",
            })?.offset,
        ).toBe(16);
    });

    it("reads a key written with an escape", () => {
        expect(found('{"\\u0061b": 1}', "/ab", "key")).toBe('"\\u0061b"');
    });

    it("counts a byte order mark as findJsonError does", () => {
        expect(
            findJsonPointerPosition({ text: "\ufeff[1]", pointer: "/0" }),
        ).toEqual({ offset: 2, endOffset: 3, line: 1, column: 2 });
        expect(findJsonError("\ufeff[x]")).toMatchObject({
            offset: 2,
            column: 2,
        });
        expect(
            findJsonPointerPosition({ text: "\ufeff[\n1]", pointer: "/0" }),
        ).toMatchObject({ line: 2, column: 1 });
    });

    it("counts columns in UTF-16 code units", () => {
        expect(
            findJsonPointerPosition({ text: '["😀", 1]', pointer: "/1" }),
        ).toMatchObject({ offset: 7, column: 8 });
    });

    it.each([
        ["", ""],
        ["{", ""],
        ['{"a": 1} x', "/a"],
        ['{"a": 1 /* open', "/a"],
        ['{"a": 1}', "a"],
        ['{"a": 1}', "/~2"],
        ['{"a": 1}', "/b"],
        ['{"a": 1}', "/a/b"],
        ["[1]", "/1"],
        ["[1]", "/-"],
        ["[1]", "/00"],
        ['{"__proto__": 1}', "/__proto__"],
    ])("gives undefined for %j at %j", (document, pointer) => {
        expect(found(document, pointer)).toBeUndefined();
    });

    it("has no key for the whole document or an item of an array", () => {
        expect(found('{"a": [1]}', "", "key")).toBeUndefined();
        expect(found('{"a": [1]}', "/a/0", "key")).toBeUndefined();
    });
});
