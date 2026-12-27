import { describe, expect, it } from "vitest";
import { parsePartialJson } from "./parse-partial-json.js";

describe("parsePartialJson", () => {
    it.each([
        ['{"name": "Ad', { name: "Ad" }, false],
        ["[1, 2, 3", [1, 2], false],
        ['{"a": 1}', { a: 1 }, true],
        ['{"a": 1, "b', { a: 1 }, false],
        ['{"a": {"b": [true, fal', { a: { b: [true] } }, false],
        ['{"a": null', { a: null }, false],
        ['"ab', "ab", false],
        ["12", 12, true],
        [" true ", true, true],
    ])("parses %j", (text, value, complete) => {
        expect(parsePartialJson(text)).toEqual({ value, complete });
    });

    it.each([
        "",
        "  ",
        "tru",
        "nope",
        '{"a" 1',
        '{"a": oops',
        "{} x",
        "}",
        "1{",
        "1[2",
        '{"a": 1, "x}:',
    ])("gives undefined for %j", (text) => {
        expect(parsePartialJson(text)).toBeUndefined();
    });

    it("never lets a __proto__ key set a prototype", () => {
        const texts = ['{"__proto__": {"a": 1}}', '{"__proto__": {"a": 1'];
        for (const text of texts) {
            const value = parsePartialJson(text)?.value;
            expect(Object.getPrototypeOf(value)).toBe(Object.prototype);
        }
    });

    it("never throws on any cut of a value", () => {
        const text = '{"a":[1.5e3,"\\u00e9",{"b":null}],"c":false}';
        for (let end = 1; end <= text.length; end += 1) {
            expect(parsePartialJson(text.slice(0, end))).toBeDefined();
        }
    });
});

it("accepts comments after the value", () => {
    const value = { a: 1 };
    for (const tail of [" // done", "\n/* a */ // b\n", " /* cut"]) {
        expect(parsePartialJson(`{"a": 1}${tail}`)).toEqual({
            value,
            complete: true,
        });
    }

    expect(parsePartialJson('{"a": 1} // done\nx')).toBeUndefined();
    const long = `{} /*${"x".repeat(20_000_000)}*/`;
    expect(parsePartialJson(long)?.complete).toBe(true);
    expect(parsePartialJson(`{} ${"/".repeat(100_000)}\nx`)).toBeUndefined();
});

it("holds back what follows a quote that may not close a string", () => {
    expect(parsePartialJson('{"a": "the " big')?.value).toEqual({ a: "the " });
    expect(parsePartialJson('{"a": "the " big" one"}')?.value).toEqual({
        a: 'the " big" one',
    });
});

it("skips a byte order mark at the start", () => {
    expect(parsePartialJson('\ufeff{"a": "b')).toEqual({
        value: { a: "b" },
        complete: false,
    });
});
