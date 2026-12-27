import { afterEach, describe, expect, it, vi } from "vitest";
import { parseJson } from "./parse-json.js";

describe("parseJson", () => {
    it.each([
        ['{"a": 1, "__proto__": {}}', { a: 1 }],
        ['{"\\u005f_proto__": 1}', {}],
        ['{"__\\u0070roto__": 1}', {}],
        ['{"\\u005F\\u005F\\u0070\\u0072\\u006F\\u0074\\u006F__": 1}', {}],
        ['{"caf\\u00e9": "\\u0928"}', { café: "न" }],
        ["[null]", [null]],
        ["{a: 1}", undefined],
        ["", undefined],
    ])("parses %j", (text, expected) => {
        expect(parseJson(text)).toStrictEqual(expected);
    });

    it("skips a byte order mark at the start", () => {
        expect(parseJson('\ufeff{"a":1}')).toEqual({ a: 1 });
        expect(parseJson('\ufeff{"__proto__":1}')).toEqual({});
        expect(parseJson("\ufeff\ufeff1")).toBeUndefined();
    });
});

describe("parseJson with isKeepingLargeIntegers", () => {
    afterEach(() => vi.restoreAllMocks());

    /** Parses with the option on. */
    function keep(text: string): unknown {
        return parseJson({ text, isKeepingLargeIntegers: true });
    }

    it("takes the text in an object, and keeps numbers as they are", () => {
        const text = '{"id": 12345678901234567890}';
        expect(parseJson({ text })).toEqual(JSON.parse(text));
        expect(parseJson({ text, isKeepingLargeIntegers: false })).toEqual(
            JSON.parse(text),
        );
    });

    it("reads an integer beyond the safe range as a bigint", () => {
        expect(
            keep(
                '[12345678901234567890, -9007199254740993, 9007199254740992, {"a": 1234567890123456789}]',
            ),
        ).toStrictEqual([
            12345678901234567890n,
            -9007199254740993n,
            9007199254740992n,
            { a: 1234567890123456789n },
        ]);
        expect(keep(" 98765432109876543210 ")).toBe(98765432109876543210n);
        expect(keep(`1${"0".repeat(400)}`)).toBe(10n ** 400n);
    });

    it("leaves safe integers, decimals, exponents and texts alone", () => {
        const text =
            '[9007199254740991, -9007199254740991, -0, 1e30, 12345678901234567890.5, 1E400, "12345678901234567890"]';
        expect(keep(text)).toStrictEqual(JSON.parse(text));
    });

    it("reads the last of a key written twice from its own digits", () => {
        expect(
            keep('{"a": 9007199254740993, "a": 9007199254740992}'),
        ).toStrictEqual({ a: 9007199254740992n });
        expect(keep('{"a": 100000000000000000000, "a": 1e20}')).toStrictEqual({
            a: 1e20,
        });
    });

    it("drops __proto__, skips a byte order mark and gives undefined", () => {
        expect(
            keep('\ufeff{"__proto__": 12345678901234567890, "a": 1}'),
        ).toStrictEqual({ a: 1 });
        expect(keep("{a: 12345678901234567890}")).toBeUndefined();
    });

    it("throws in an engine that gives no source text", () => {
        const parse = JSON.parse;
        vi.spyOn(JSON, "parse").mockImplementation((text, reviver) =>
            parse(
                text,
                reviver &&
                    ((key, value: unknown) =>
                        reviver.call(null, key, value) as unknown),
            ),
        );
        expect(() => keep("1")).toThrow(
            "parseJson: isKeepingLargeIntegers needs an engine",
        );
        expect(parseJson("1")).toBe(1);
    });
});

it("reads no bigint without the option, also when a key is dropped", () => {
    expect(parseJson('{"__proto__": 1, "id": 12345678901234567890}')).toEqual({
        id: 12345678901234567000,
    });
});
