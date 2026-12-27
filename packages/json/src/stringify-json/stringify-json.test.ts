import { afterEach, describe, expect, it, vi } from "vitest";
import { parseJson } from "../parse-json/parse-json.js";
import { stringifyJson } from "./stringify-json.js";

describe("stringifyJson", () => {
    it.each([
        [{ value: { b: 1, a: 2 }, sortKeys: true }, '{"a":2,"b":1}'],
        [{ value: [1], space: 2 }, "[\n  1\n]"],
        [{ value: 1n }, undefined],
        [{ value: undefined }, undefined],
        [{ value: () => 1 }, undefined],
    ])("writes %#", (input, expected) => {
        expect(stringifyJson(input)).toBe(expected);
    });

    it("sorts like JSON.stringify indents", () => {
        const value = { b: [{}, []], a: { "10": 1, "9": "x" } };
        const sorted = { a: { "10": 1, "9": "x" }, b: [{}, []] };
        for (const space of [0, 2, "\t", -1, Number.NaN, 99]) {
            const text = stringifyJson({ value, space, sortKeys: true });
            expect(text?.indexOf('"10"')).toBeLessThan(text!.indexOf('"9"'));
            expect(JSON.parse(text!)).toEqual(sorted);
        }

        expect(
            stringifyJson({ value: { a: [1] }, space: "\t", sortKeys: true }),
        ).toBe(JSON.stringify({ a: [1] }, null, "\t"));
    });

    it("returns undefined for a cycle and leaves frozen input alone", () => {
        const value: Record<string, unknown> = {};
        value["self"] = value;
        expect(stringifyJson({ value })).toBeUndefined();
        expect(
            stringifyJson({ value: Object.freeze({ a: 1 }), sortKeys: true }),
        ).toBe('{"a":1}');
    });
});

describe("stringifyJson with isKeepingLargeIntegers", () => {
    afterEach(() => vi.unstubAllGlobals());

    const value = { id: 12345678901234567890n, at: [-1n, 0n] };

    it("writes a bigint as a number", () => {
        expect(stringifyJson({ value, isKeepingLargeIntegers: true })).toBe(
            '{"id":12345678901234567890,"at":[-1,0]}',
        );
        expect(stringifyJson({ value: 5n, isKeepingLargeIntegers: true })).toBe(
            "5",
        );
        expect(stringifyJson({ value })).toBeUndefined();
    });

    it("keeps every digit when it sorts and indents", () => {
        expect(
            stringifyJson({
                value,
                sortKeys: true,
                space: 1,
                isKeepingLargeIntegers: true,
            }),
        ).toBe('{\n "at": [\n  -1,\n  0\n ],\n "id": 12345678901234567890\n}');
        const numbers = [1e20, 2 ** 60, 1e21, 1.5];
        expect(
            stringifyJson({
                value: numbers,
                sortKeys: true,
                isKeepingLargeIntegers: true,
            }),
        ).toBe(JSON.stringify(numbers));
    });

    it("gives back the text that parseJson read", () => {
        const text = '{"a":1234567890123456789,"b":[1.5,2]}';
        const parsed = parseJson({ text, isKeepingLargeIntegers: true });
        expect(
            stringifyJson({ value: parsed, isKeepingLargeIntegers: true }),
        ).toBe(text);
    });

    it("throws in an engine without JSON.rawJSON", () => {
        vi.stubGlobal("JSON", {
            parse: JSON.parse,
            stringify: JSON.stringify,
        });
        expect(() =>
            stringifyJson({ value: 1, isKeepingLargeIntegers: true }),
        ).toThrow("stringifyJson: isKeepingLargeIntegers needs an engine");
        expect(stringifyJson({ value: 1 })).toBe("1");
    });
});

it("writes empty containers without a line break when sorted", () => {
    const value = { b: [], a: {} };
    expect(stringifyJson({ value, sortKeys: true, space: 2 })).toBe(
        JSON.stringify({ a: {}, b: [] }, undefined, 2),
    );
});
