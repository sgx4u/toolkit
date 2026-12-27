// eslint-disable-next-line no-restricted-imports -- objects of another realm, as a test runner makes them
import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";
import { encodeDynamoDbItem } from "../encode-dynamo-db-item/encode-dynamo-db-item.js";
import type { DynamoDbValueType } from "../types/dynamo-db.type.js";
import { decodeDynamoDbItem } from "./decode-dynamo-db-item.js";

const error = (rest: string): RangeError =>
    new RangeError(`decodeDynamoDbItem: ${rest}`);

/** Decodes one value as the attribute `a`. */
function decode(value: unknown, numbers?: "text"): unknown {
    const item = { a: value as DynamoDbValueType };

    return decodeDynamoDbItem(numbers ? { item, numbers } : { item }).a;
}

describe("decodeDynamoDbItem", () => {
    it("takes an item typed as the AWS SDK types it", () => {
        // The SDK's `AttributeValue` has a member for types added later.
        type SdkValueType =
            | { S: string; $unknown?: never }
            | { $unknown: [string, unknown]; S?: never };
        const item: Record<string, SdkValueType> = { a: { S: "x" } };

        expect(decodeDynamoDbItem({ item })).toEqual({ a: "x" });
    });

    it("takes bytes of another realm", () => {
        const bytes = runInNewContext("new Uint8Array([1])") as Uint8Array;

        expect(decode({ B: bytes })).toBe(bytes);
        expect(decode({ BS: [bytes] })).toEqual(new Set([bytes]));
    });

    it("reads every type", () => {
        expect(
            decodeDynamoDbItem({
                item: {
                    s: { S: "Hello" },
                    n: { N: "123.45" },
                    yes: { BOOL: true },
                    none: { NULL: true },
                    b: { B: "iVA=" },
                    l: { L: [{ S: "Cookies" }, { L: [] }] },
                    m: { M: { Name: { S: "Joe" }, Age: { N: "35" } } },
                    ss: { SS: ["Giraffe", "Hippo"] },
                    ns: { NS: ["42.2", "-19"] },
                    bs: { BS: ["U3Vubnk=", new Uint8Array([1])] },
                },
            }),
        ).toEqual({
            s: "Hello",
            n: 123.45,
            yes: true,
            none: null,
            b: new Uint8Array([137, 80]),
            l: ["Cookies", []],
            m: { Name: "Joe", Age: 35 },
            ss: new Set(["Giraffe", "Hippo"]),
            ns: new Set([42.2, -19]),
            bs: new Set([
                new TextEncoder().encode("Sunny"),
                new Uint8Array([1]),
            ]),
        });
    });

    it("reads back what was encoded", () => {
        const item = {
            a: [1.5, -7, 0, "é👨‍👩‍👧", null, { b: new Set([2n ** 80n]) }],
            c: new Uint8Array([0, 255]),
        };

        expect(decodeDynamoDbItem({ item: encodeDynamoDbItem(item) })).toEqual(
            item,
        );
    });

    it("keeps __proto__ a plain property", () => {
        const item = JSON.parse(
            '{ "__proto__": { "M": { "__proto__": { "S": "a" } } } }',
        ) as Record<string, DynamoDbValueType>;

        const decoded = decodeDynamoDbItem({ item });

        expect(Object.getPrototypeOf(decoded)).toBe(Object.prototype);
        expect(JSON.stringify(decoded)).toBe('{"__proto__":{"__proto__":"a"}}');
    });

    it.each([
        ["0", 0],
        ["-0.0", -0],
        ["12.50", 12.5],
        ["0.1", 0.1],
        [".5", 0.5],
        ["+3", 3],
        ["1E-130", 1e-130],
        ["1.5e3", 1500],
        ["9007199254740991", 9007199254740991],
        ["-9007199254740991", -9007199254740991],
    ])("reads %s as a number", (text, expected) => {
        expect(decode({ N: text })).toBe(expected);
    });

    it.each([
        ["9007199254740992", 9007199254740992n],
        ["9007199254740993", 9007199254740993n],
        ["-12345678901234567890", -12345678901234567890n],
        ["1E+20", 10n ** 20n],
        [
            "9.9999999999999999999999999999999999999E+125",
            BigInt("9".repeat(38) + "0".repeat(88)),
        ],
    ])("reads %s as a bigint", (text, expected) => {
        expect(decode({ N: text })).toBe(expected);
        expect(decode({ NS: [text] })).toEqual(new Set([expected]));
    });

    it.each([
        "0.1000000000000000000001",
        "3.14159265358979323846",
        "9007199254740993.5",
        "1e-400",
        "-1e-400",
        "1e400",
        "1e1000000000",
    ])("refuses %s, which a number would change", (text) => {
        const expected = error(
            'item.a must be a number that JavaScript holds without loss, or be read with numbers: "text", received one with too many digits or out of range',
        );

        expect(() => decode({ N: text })).toThrow(expected);
        expect(() => decode({ NS: [text] })).toThrow(expected);
        expect(decode({ N: text }, "text")).toBe(text);
    });

    it.each(["", " 1", "0x10", "NaN", "Infinity", "1,5", ".", "e5"])(
        "refuses the number text %j",
        (text) => {
            expect(() => decode({ N: text })).toThrow(/received other text$/);
        },
    );

    it.each(["abc", "", "1,5", " 1", "0x10", "Infinity"])(
        "refuses the number text %j also when asked for text",
        (text) => {
            const expected =
                /^decodeDynamoDbItem: item\.a must be a number written as text, received other text$/;

            expect(() => decode({ N: text }, "text")).toThrow(expected);
            expect(() => decode({ NS: [text] }, "text")).toThrow(expected);
        },
    );

    it("gives every number as text when asked", () => {
        expect(
            decodeDynamoDbItem({
                item: {
                    a: { N: "12" },
                    b: { L: [{ M: { c: { NS: ["1.50"] } } }] },
                },
                numbers: "text",
            }),
        ).toEqual({ a: "12", b: [{ c: new Set(["1.50"]) }] });
    });

    it.each([
        {},
        { X: "a" },
        "a",
        12,
        [{ S: "a" }],
        null,
        undefined,
        { S: "a", N: "1" },
        { S: 5 },
        { N: 5 },
        { B: 5 },
        { BOOL: "false" },
        { NULL: "x" },
        { M: null },
        { M: [] },
        { M: { b: null } },
        { L: null },
        { L: "ab" },
        { L: [null] },
        { SS: 5 },
        { SS: "abc" },
        { SS: [1] },
        { NS: "12" },
        { NS: [12] },
        { BS: null },
        { BS: [5] },
    ])("refuses the value %o", (value) => {
        expect(() => decode(value)).toThrow(
            error(
                'item.a must be a DynamoDB value such as { S: "a" }, received something else',
            ),
        );
    });

    it.each([
        [undefined, "undefined"],
        [null, "null"],
        [5, "number"],
        ["a", "a string with other characters"],
        [[], "an object that is not plain"],
        [new Map(), "an object that is not plain"],
    ])("refuses the item %o", (item, received) => {
        expect(() =>
            decodeDynamoDbItem({
                item: item as unknown as Record<string, DynamoDbValueType>,
            }),
        ).toThrow(error(`item must be a plain object, received ${received}`));
    });

    it("reads objects made in another realm", () => {
        const item = runInNewContext(
            '({ a: { M: { b: { S: "c" } } } })',
        ) as Record<string, DynamoDbValueType>;

        expect(decodeDynamoDbItem({ item })).toEqual({ a: { b: "c" } });
    });

    it("refuses bytes that are not Base64", () => {
        expect(() => decode({ B: "@@@" })).toThrow(
            error("item.a must be bytes or Base64 text, received other text"),
        );
    });

    it("holds 32 maps inside each other and no more", () => {
        const nest = (levels: number): unknown => {
            let value: unknown = { S: "a" };
            for (let level = 0; level < levels; level += 1) {
                value = { M: { b: value } };
            }

            return value;
        };

        expect(() => decode(nest(32))).not.toThrow();
        expect(() => decode(nest(33))).toThrow(
            /at most 32 lists and maps inside each other/,
        );
    });
});
