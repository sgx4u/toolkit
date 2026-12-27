import { describe, expect, it } from "vitest";
import { createJsonStream } from "../create-json-stream/create-json-stream.js";
import { extractJson } from "../extract-json/extract-json.js";
import { parseLlmJson } from "../parse-llm-json/parse-llm-json.js";
import { readAside } from "./aside.util.js";
import { createReader, readText } from "./json-reader.util.js";

describe("readAside", () => {
    it.each([
        ["[1]", " ", "citation"],
        ["[ ]", " ", "other"],
        ['["name"]', "a", "other"],
        ['["name"]', "]", "other"],
        ['["name"]', " ", undefined],
        ["[1, 2]", ":", "numbers"],
        ["[1, 2, 3, 4, 5, 6]", " ", undefined],
        ["[1, -2]", " ", undefined],
        ["{}", "a", "other"],
        ['{"a":1}', " ", undefined],
        ["[1", " ", undefined],
    ])("reads %j after %j", (text, before, expected) => {
        const reader = createReader();
        readText(reader, text);
        expect(readAside(reader, before)).toBe(expected);
    });
});

it.each([
    'Sort is ["asc" | "desc"].',
    'Sort is ["asc" or "desc"].',
    'Use ["a"|"b"|"c"] here.',
])("takes the object after the quoted words of %j", async (prose) => {
    const text = `${prose} {"ok":true}`;
    expect(extractJson(text)).toBe('{"ok":true}');
    expect(await parseLlmJson(text)).toEqual({
        success: true,
        value: { ok: true },
        complete: true,
    });
    const stream = createJsonStream();
    for (const character of text) stream.push(character);
    expect(stream.read()).toEqual({ value: { ok: true }, complete: true });
});

it("keeps a list of texts with a quote that is not escaped", () => {
    const list = '["say "hi" now", "b"]';
    expect(extractJson(`${list} {"ok":true}`)).toBe(list);
    expect(extractJson('["say "hi" now"] is all')).toBe('["say "hi" now"]');
});
